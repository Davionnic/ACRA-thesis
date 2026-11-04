let pyodide
let session
let ort
let manifest
let runtimeRoot
let runtimeCache
let active = false
let usingGPU = false

function progress(percent, title) {
  self.postMessage({ type: 'progress', percent, title })
}

async function initialize(preparedManifest) {
  manifest = preparedManifest
  if (!manifest) {
    const response = await fetch('/device/manifest.json')
    if (!response.ok) throw new Error('Open ACRA online and prepare the offline engine again.')
    manifest = await response.json()
  }
  runtimeRoot = `/device-runtime/${manifest.version}/`
  runtimeCache = await caches.open(`acra-engine-${manifest.version}`)
  const ready = await runtimeCache.match('/__device_ready__')
  if (!ready) throw new Error('Prepare offline mode before processing on this device.')
  progress(2, 'Loading the device engine')
  const { loadPyodide } = await import(runtimeRoot + 'pyodide.mjs')
  pyodide = await loadPyodide({ indexURL: runtimeRoot })
  await pyodide.loadPackage(manifest.packages)
  pyodide.FS.mkdirTree('/work')
  pyodide.FS.mkdirTree('/home/pyodide/pipeline')
  const sources = await (await fetch(runtimeRoot + 'pipeline.json')).json()
  for (const [name, source] of Object.entries(sources)) {
    pyodide.FS.writeFile(`/home/pyodide/${name}`, source)
  }
  const bridge = await (await fetch(runtimeRoot + 'bridge.py')).text()
  pyodide.runPython(bridge)
  const model = await runtimeCache.match('/__device_model__')
  if (!model) throw new Error('The offline model is missing. Prepare offline mode again.')
  const bytes = await model.arrayBuffer()
  const digest = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), x => x.toString(16).padStart(2, '0')).join('')
  if (digest !== manifest.model.sha256) throw new Error('The offline model check failed. Remove and prepare the engine again.')
  // Browser GPU support varies. Keep a CPU path for the same FP32 model.
  try {
    if (!self.navigator.gpu || self.location.search.includes('cpu')) throw new Error('GPU unavailable')
    ort = await import(runtimeRoot + 'ort.webgpu.min.mjs')
    ort.env.wasm.wasmPaths = runtimeRoot
    ort.env.wasm.numThreads = 1
    session = await ort.InferenceSession.create(bytes, { executionProviders: ['webgpu'], graphOptimizationLevel: 'all' })
    usingGPU = true
    self.postMessage({ type: 'processor', value: 'GPU' })
  } catch {
    ort = await import(runtimeRoot + 'ort.wasm.min.mjs')
    ort.env.wasm.wasmPaths = runtimeRoot
    ort.env.wasm.numThreads = 1
    session = await ort.InferenceSession.create(bytes, { executionProviders: ['wasm'], graphOptimizationLevel: 'all' })
    self.postMessage({ type: 'processor', value: 'CPU' })
  }
}

self.onmessage = async ({ data }) => {
  if (active) return
  active = true
  try {
    if (!session) await initialize(data.manifest)
    const start = performance.now()
    pyodide.FS.writeFile('/work/input', new Uint8Array(data.image))
    const dimensions = JSON.parse(pyodide.runPython('prepare_input()'))
    progress(15, 'Detecting regions on this device')
    const rawInput = pyodide.FS.readFile('/work/tensor.bin')
    const input = new Float32Array(rawInput.buffer, rawInput.byteOffset, rawInput.byteLength / 4)
    const inputTensor = new ort.Tensor('float32', input, [1, 3, 1280, 1280])
    let results
    try {
      results = await session.run({ [session.inputNames[0]]: inputTensor })
    } catch (error) {
      if (!usingGPU) throw error
      await session.release()
      ort = await import(runtimeRoot + 'ort.wasm.min.mjs')
      ort.env.wasm.wasmPaths = runtimeRoot
      ort.env.wasm.numThreads = 1
      const model = await runtimeCache.match('/__device_model__')
      session = await ort.InferenceSession.create(await model.arrayBuffer(), { executionProviders: ['wasm'], graphOptimizationLevel: 'all' })
      usingGPU = false
      self.postMessage({ type: 'processor', value: 'CPU' })
      results = await session.run({ [session.inputNames[0]]: inputTensor })
    }
    inputTensor.dispose()
    const output = results[session.outputNames[0]]
    pyodide.globals.set('browser_output', output.data)
    pyodide.globals.set('browser_shape', output.dims)
    pyodide.globals.set('browser_severity', data.severity)
    pyodide.globals.set('browser_confidence', data.conf_threshold ?? 0.45)
    pyodide.globals.set('browser_soft_edge', data.seg_soft ?? 8)
    pyodide.globals.set('browser_progress', (percent, title) => progress(30 + percent * 0.65, title))
    const record = JSON.parse(pyodide.runPython('finish_input(browser_output, browser_shape, browser_severity, browser_progress, browser_confidence, browser_soft_edge)'))
    record.metrics.inference_ms = performance.now() - start
    record.width = dimensions.width
    record.height = dimensions.height
    record.images = {}
    for (const name of ['original', 'corrected', 'simulated-original', 'simulated-corrected']) {
      record.images[name] = new Blob([pyodide.FS.readFile(`/work/${name}.png`)], { type: 'image/png' })
      pyodide.FS.unlink(`/work/${name}.png`)
    }
    pyodide.FS.unlink('/work/input')
    pyodide.FS.unlink('/work/tensor.bin')
    output.dispose()
    pyodide.globals.delete('browser_output')
    pyodide.runPython('original = prepared_blob = raw_output = None; import gc; gc.collect()')
    self.postMessage({ type: 'result', record })
  } catch (error) {
    const detail = String(error.message).trim().split('\n').filter(Boolean).pop()
    self.postMessage({ type: 'error', message: `Device processing failed. ${detail}` })
  } finally {
    active = false
  }
}
