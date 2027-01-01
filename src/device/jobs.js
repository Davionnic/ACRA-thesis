import { engineReady, getManifest } from './engine'
import { deleteResult, listResults, saveResult } from './storage'

let worker
let workerVersion
let busy = false
const urls = new Map()
const deviceError = (message, status = 400) => Object.assign(new Error(message), {
  code: 'ERR_DEVICE', response: { status, data: { detail: message } },
})
const cancelled = () => Object.assign(new Error('Device processing cancelled.'), { code: 'ERR_CANCELED', device: true })

function releaseUrls(id) {
  for (const url of Object.values(urls.get(id) || {})) URL.revokeObjectURL(url)
  urls.delete(id)
}

function asJob(record) {
  if (!urls.has(record.id)) {
    urls.set(record.id, {
      original: URL.createObjectURL(record.images.original),
      corrected: URL.createObjectURL(record.images.corrected),
    })
  }
  const images = urls.get(record.id)
  return {
    job_id: `device-${record.id}`, storage: 'device', filename: record.name,
    cvd_type: record.cvd_type || 'deutan', severity: record.severity,
    conf_threshold: record.conf_threshold ?? 0.45, seg_soft: record.seg_soft ?? 8,
    created_at: new Date(record.createdAt).toISOString(),
    expires_at: new Date(record.expiresAt).toISOString(),
    original_url: images.original, corrected_url: images.corrected, thumb_url: images.corrected,
    metrics: record.metrics, boxes: record.boxes,
  }
}

export async function getDeviceJobs() {
  const rows = await listResults()
  const retained = new Set(rows.map(row => row.id))
  for (const id of urls.keys()) if (!retained.has(id)) releaseUrls(id)
  return rows.map(asJob)
}

export async function getDeviceJob(jobId) {
  const job = (await getDeviceJobs()).find(row => row.job_id === jobId)
  if (!job) throw deviceError('This device result has expired or was deleted.', 404)
  return job
}

export async function deleteDeviceJob(jobId) {
  const id = jobId.slice('device-'.length)
  await deleteResult(id)
  releaseUrls(id)
}

export function stopDeviceEngine() {
  if (busy) throw deviceError('Wait for processing to finish or cancel it first.', 409)
  worker?.terminate()
  worker = undefined
}

export async function processDeviceImage(args, { signal, onDeviceProgress } = {}) {
  if (signal?.aborted) throw cancelled()
  if (busy) throw deviceError('Another image is processing on this device. Wait for it to finish.', 409)
  busy = true
  try {
    onDeviceProgress?.({ percent: 0, title: 'Starting device processing' })
    if (!args.file || args.file.size > 10 * 1024 * 1024) throw deviceError('Choose an image under 10 MB.')
    if (args.cvd_type !== 'deutan') throw deviceError('On-device processing supports Deutan images.')
    const manifest = await getManifest()
    if (!await engineReady(manifest)) throw deviceError('Offline mode needs an update. Connect to the internet and prepare Offline mode in Account settings.')
    const image = await args.file.arrayBuffer()
    if (signal?.aborted) throw cancelled()
    if (worker && workerVersion !== manifest.version) { worker.terminate(); worker = undefined }
    worker ||= new Worker('/device/worker.js', { type: 'module' })
    workerVersion = manifest.version
    const engine = worker
    const record = await new Promise((resolve, reject) => {
      function cleanup() {
        signal?.removeEventListener('abort', abort)
        engine.onmessage = null
        engine.onerror = null
      }
      function fail(error) {
        cleanup()
        engine.terminate()
        worker = undefined
        reject(error)
      }
      function abort() { fail(cancelled()) }
      signal?.addEventListener('abort', abort, { once: true })
      engine.onerror = () => fail(deviceError('The device engine stopped. Close other heavy tabs and try again.'))
      engine.onmessage = ({ data }) => {
        if (data.type === 'progress') onDeviceProgress?.(data)
        if (data.type === 'error') fail(deviceError(data.message))
        if (data.type === 'result') { cleanup(); resolve(data.record) }
      }
      engine.postMessage({ image, manifest, severity: args.severity, conf_threshold: args.conf_threshold ?? 0.45,
        seg_soft: args.seg_soft ?? 8 }, [image])
    })
    if (signal?.aborted) throw cancelled()
    try {
      const saved = await saveResult({ ...record, name: args.file.name, model: 'v124',
        cvd_type: args.cvd_type, severity: args.severity,
        conf_threshold: args.conf_threshold, seg_soft: args.seg_soft })
      // The worker has finished, but IndexedDB can still be committing.
      // A pause/cancel during that window must not leave a completed job behind.
      if (signal?.aborted) {
        try {
          await deleteResult(saved.id)
          releaseUrls(saved.id)
        } catch {
          throw deviceError('Could not remove the cancelled result from device storage. Delete it from History before retrying.')
        }
        throw cancelled()
      }
      return asJob(saved)
    } catch (error) {
      if (error.code) throw error
      throw deviceError(error.message)
    }
  } catch (error) {
    if (error.code) throw error
    throw deviceError(error.message || 'Device processing failed. Try again.')
  } finally { busy = false }
}
