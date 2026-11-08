import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'

const root = new URL('../', import.meta.url)
const destination = new URL('public/device-runtime/', root)
await mkdir(destination, { recursive: true })
const digest = (bytes) => createHash('sha256').update(bytes).digest('hex')
const index = JSON.parse(await readFile(new URL('node_modules/pyodide/pyodide-lock.json', root)))
const core = ['pyodide.mjs', 'pyodide.asm.js', 'pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide-lock.json']
const files = []
async function save(name, bytes, expected) {
  const sha256 = digest(bytes)
  if (expected && sha256 !== expected) throw new Error(`Runtime integrity failed for ${name}`)
  await writeFile(new URL(name, destination), bytes)
  files.push({ path: `/device-runtime/${name}`, bytes: bytes.length, sha256 })
}
for (const name of core) await save(name, await readFile(new URL(`node_modules/pyodide/${name}`, root)))
const packages = new Set()
function include(name) {
  if (packages.has(name)) return
  const item = index.packages[name]
  if (!item) throw new Error(`Missing Pyodide package ${name}`)
  for (const dep of item.depends) include(dep)
  packages.add(name)
}
for (const name of ['numpy', 'scipy', 'pillow']) include(name)
for (const name of packages) {
  const item = index.packages[name]
  let bytes
  try { bytes = await readFile(new URL(item.file_name, destination)) } catch { /* First preparation. */ }
  if (!bytes || digest(bytes) !== item.sha256) {
    const response = await fetch(`https://cdn.jsdelivr.net/pyodide/v0.27.7/full/${item.file_name}`)
    if (!response.ok) throw new Error(`Package download failed for ${name}`)
    bytes = Buffer.from(await response.arrayBuffer())
  }
  await save(item.file_name, bytes, item.sha256)
}
for (const name of ['ort.wasm.min.mjs', 'ort.webgpu.min.mjs', 'ort-wasm-simd-threaded.mjs', 'ort-wasm-simd-threaded.wasm', 'ort-wasm-simd-threaded.asyncify.mjs', 'ort-wasm-simd-threaded.asyncify.wasm']) {
  await save(name, await readFile(new URL(`node_modules/onnxruntime-web/dist/${name}`, root)))
}
// Pull only the numerical processing modules from the recorded deployed build.
const backendRevision = 'f6b7fb8d505da26040bc46a1506e2ddb0cd13a01'
await save('pipeline.json', await readFile(new URL('src/device/deployed-pipeline.json', root)), 'dd88cc403eef8587a16d722575e24e32f582a8ee0beadd02d30b5bf75954f8ba')
const bridge = await readFile(new URL('public/device/bridge.py', root))
files.push({ path: '/device/bridge.py', bytes: bridge.length, sha256: digest(bridge) })
const licenses = await readFile(new URL('public/device/licenses.txt', root))
files.push({ path: '/device/licenses.txt', bytes: licenses.length, sha256: digest(licenses) })
const version = digest(Buffer.from(JSON.stringify(files))).slice(0, 16)
const manifest = { version, backendRevision, packages: ['numpy', 'scipy', 'pillow'], files,
  model: { bytes: 104103596, sha256: 'c490ef3fa87ce41d77aa36e17ae2ad7e0a4e47f3c5420cb4add22f42a4b1ae59' } }
await writeFile(new URL('public/device/manifest.json', root), JSON.stringify(manifest, null, 2))
console.log(`Prepared device engine ${version}, ${files.length} runtime files.`)
