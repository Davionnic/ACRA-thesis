import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const storage = vi.hoisted(() => ({ listResults: vi.fn(), saveResult: vi.fn(), deleteResult: vi.fn() }))
const engine = vi.hoisted(() => ({ engineReady: vi.fn(), getManifest: vi.fn() }))
vi.mock('./storage', () => storage)
vi.mock('./engine', () => engine)

const record = {
  id: 'saved-id', createdAt: 1000, expiresAt: 86401000, name: 'poster.png', severity: 0.8,
  images: { original: new Blob(['original']), corrected: new Blob(['corrected']) },
  boxes: [{ class: 'roi-text', conf: 0.7 }], metrics: { boxes_detected: 1 },
}
let workers
beforeEach(() => {
  vi.resetModules()
  vi.clearAllMocks()
  engine.engineReady.mockResolvedValue(true)
  engine.getManifest.mockResolvedValue({ version: 'test' })
  storage.listResults.mockResolvedValue([record])
  storage.saveResult.mockImplementation(async value => ({ ...record, ...value, id: record.id }))
  workers = []
  vi.stubGlobal('Worker', class {
    constructor() { workers.push(this) }
    postMessage = vi.fn()
    terminate = vi.fn()
  })
  vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:test')
  vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
})
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks() })

const args = () => ({ file: new File(['image'], 'poster.png'), cvd_type: 'deutan',
  severity: 0.8, conf_threshold: 0.51, seg_soft: 6 })

describe('device jobs through the shared interface', () => {
  it('returns persistent results in the existing job format and cleans expired URLs', async () => {
    const jobs = await import('./jobs')
    expect(await jobs.getDeviceJob('device-saved-id')).toMatchObject({ job_id: 'device-saved-id',
      storage: 'device', original_url: 'blob:test', boxes: record.boxes })
    storage.listResults.mockResolvedValue([])
    expect(await jobs.getDeviceJobs()).toEqual([])
    expect(URL.revokeObjectURL).toHaveBeenCalledTimes(2)
    await expect(jobs.getDeviceJob('device-saved-id')).rejects.toMatchObject({ response: { status: 404 } })
  })

  it('passes the current controls to the worker and saves the result', async () => {
    const jobs = await import('./jobs')
    const onDeviceProgress = vi.fn()
    const result = jobs.processDeviceImage(args(), { onDeviceProgress })
    await vi.waitFor(() => expect(workers).toHaveLength(1))
    expect(workers[0].postMessage.mock.calls[0][0]).toMatchObject({ severity: 0.8, conf_threshold: 0.51, seg_soft: 6 })
    workers[0].onmessage({ data: { type: 'result', record } })
    expect(await result).toMatchObject({ job_id: 'device-saved-id', conf_threshold: 0.51, seg_soft: 6 })
    expect(storage.saveResult).toHaveBeenCalledWith(expect.objectContaining({ name: 'poster.png', model: 'v124' }))
    expect(onDeviceProgress).toHaveBeenCalled()
  })

  it('cancels running work without saving and allows a later retry', async () => {
    const jobs = await import('./jobs')
    const controller = new AbortController()
    const result = jobs.processDeviceImage(args(), { signal: controller.signal })
    const rejected = expect(result).rejects.toMatchObject({ code: 'ERR_CANCELED' })
    await vi.waitFor(() => expect(workers).toHaveLength(1))
    controller.abort()
    await rejected
    expect(workers[0].terminate).toHaveBeenCalled()
    expect(storage.saveResult).not.toHaveBeenCalled()
    const retry = jobs.processDeviceImage(args())
    await vi.waitFor(() => expect(workers).toHaveLength(2))
    workers[1].onmessage({ data: { type: 'result', record } })
    await retry
  })

  it('removes a result cancelled while storage is committing and allows retry', async () => {
    const jobs = await import('./jobs')
    const controller = new AbortController()
    let finishSave
    storage.saveResult.mockImplementationOnce(() => new Promise(resolve => { finishSave = resolve }))
    const result = jobs.processDeviceImage(args(), { signal: controller.signal })
    const rejected = expect(result).rejects.toMatchObject({ code: 'ERR_CANCELED' })
    await vi.waitFor(() => expect(workers).toHaveLength(1))
    workers[0].onmessage({ data: { type: 'result', record } })
    await vi.waitFor(() => expect(storage.saveResult).toHaveBeenCalledOnce())
    controller.abort()
    finishSave(record)
    await rejected

    expect(storage.deleteResult).toHaveBeenCalledTimes(1)
    expect(storage.deleteResult).toHaveBeenCalledWith(record.id)
    expect(URL.createObjectURL).not.toHaveBeenCalled()
    expect(workers[0].terminate).not.toHaveBeenCalled()

    const retry = jobs.processDeviceImage(args())
    await vi.waitFor(() => expect(workers[0].postMessage).toHaveBeenCalledTimes(2))
    workers[0].onmessage({ data: { type: 'result', record } })
    await expect(retry).resolves.toMatchObject({ job_id: 'device-saved-id' })
  })

  it('reports failure to remove a cancelled saved result instead of silently succeeding', async () => {
    const jobs = await import('./jobs')
    const controller = new AbortController()
    let finishSave
    storage.saveResult.mockImplementationOnce(() => new Promise(resolve => { finishSave = resolve }))
    storage.deleteResult.mockRejectedValueOnce(new Error('disk access failed'))
    const result = jobs.processDeviceImage(args(), { signal: controller.signal })
    const rejected = expect(result).rejects.toMatchObject({
      code: 'ERR_DEVICE', message: expect.stringContaining('Delete it from History'),
    })
    await vi.waitFor(() => expect(workers).toHaveLength(1))
    workers[0].onmessage({ data: { type: 'result', record } })
    await vi.waitFor(() => expect(storage.saveResult).toHaveBeenCalledOnce())
    controller.abort()
    finishSave(record)
    await rejected
    expect(storage.deleteResult).toHaveBeenCalledTimes(1)
    expect(storage.deleteResult).toHaveBeenCalledWith(record.id)
    expect(URL.createObjectURL).not.toHaveBeenCalled()
  })

  it('rejects overlapping runs and engine removal while processing', async () => {
    const jobs = await import('./jobs')
    const result = jobs.processDeviceImage(args())
    await expect(jobs.processDeviceImage(args())).rejects.toMatchObject({ response: { status: 409 } })
    expect(() => jobs.stopDeviceEngine()).toThrow('Wait for processing')
    await vi.waitFor(() => expect(workers).toHaveLength(1))
    workers[0].onmessage({ data: { type: 'result', record } })
    await result
    jobs.stopDeviceEngine()
    expect(workers[0].terminate).toHaveBeenCalled()
  })

  it('reports missing preparation without starting a worker', async () => {
    const jobs = await import('./jobs')
    engine.engineReady.mockResolvedValue(false)
    await expect(jobs.processDeviceImage(args())).rejects.toThrow('prepare Offline mode')
    expect(workers).toHaveLength(0)
  })

  it('surfaces storage failures instead of claiming a saved result', async () => {
    const jobs = await import('./jobs')
    storage.saveResult.mockRejectedValue(new Error('Free some storage'))
    const result = jobs.processDeviceImage(args())
    const rejected = expect(result).rejects.toMatchObject({ code: 'ERR_DEVICE', message: 'Free some storage' })
    await vi.waitFor(() => expect(workers).toHaveLength(1))
    workers[0].onmessage({ data: { type: 'result', record } })
    await rejected
  })

  it('deletes the browser record using its original storage ID', async () => {
    const jobs = await import('./jobs')
    await jobs.getDeviceJobs()
    await jobs.deleteDeviceJob('device-saved-id')
    expect(storage.deleteResult).toHaveBeenCalledWith('saved-id')
    expect(URL.revokeObjectURL).toHaveBeenCalledTimes(2)
  })
})
