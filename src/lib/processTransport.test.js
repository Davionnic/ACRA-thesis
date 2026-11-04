import { afterEach, describe, it, expect, vi } from 'vitest'

vi.mock('./supabase', () => ({ supabase: null, SUPABASE_CONFIGURED: false }))
vi.mock('../device/jobs', () => ({
  processDeviceImage: vi.fn(async () => ({ job_id: 'device-local' })),
  getDeviceJobs: vi.fn(async () => [{ job_id: 'device-local' }]),
  getDeviceJob: vi.fn(async () => ({ job_id: 'device-local' })),
  deleteDeviceJob: vi.fn(async () => {}),
}))
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.resetModules() })

async function processingApi(online = true) {
  vi.stubEnv('VITE_API_URL', 'https://acra-thesis-acra-backend.hf.space')
  vi.stubGlobal('navigator', { onLine: online })
  vi.stubGlobal('window', { location: { href: 'https://acra-sandy.vercel.app/', search: '' } })
  vi.stubGlobal('localStorage', { getItem: () => null })
  const axios = (await import('axios')).default
  const observed = []
  axios.defaults.adapter = async (config) => {
    observed.push(config)
    config.onUploadProgress?.({ loaded: 3, total: 6 })
    if (config.signal?.aborted) throw Object.assign(new Error('Cancelled'), { code: 'ERR_CANCELED' })
    return { status: 200, statusText: 'OK', headers: {}, data: { job_id: 'real-result-shape' }, config }
  }
  return { ...(await import('./api')), observed }
}

describe('process upload transport', () => {
  it('routes offline mode through the device engine and local Storage without an upload', async () => {
    const api = await processingApi(false)
    vi.stubGlobal('localStorage', { getItem: key => key === 'acra-processing-mode' ? 'device' : null })
    expect(await api.processImage({})).toEqual({ job_id: 'device-local' })
    expect(await api.getJobs()).toEqual([{ job_id: 'device-local' }])
    expect(await api.getJob('device-local')).toEqual({ job_id: 'device-local' })
    await api.deleteJob('device-local')
    expect(api.observed).toHaveLength(0)
  })
  it('sends the exact file once with actual progress and the bounded timeout', async () => {
    const { processImage, observed } = await processingApi()
    const file = new File(['abcdef'], 'poster.jpg', { type: 'image/jpeg' })
    const progress = vi.fn()
    const result = await processImage({ file, cvd_type: 'deutan', severity: 0.8, conf_threshold: 0.45 }, { onUploadProgress: progress })
    expect(result.job_id).toBe('real-result-shape')
    expect(observed).toHaveLength(1)
    expect(await observed[0].data.get('image').text()).toBe('abcdef')
    expect(observed[0].timeout).toBe(1200000)
    expect(progress).toHaveBeenCalledWith({ loaded: 3, total: 6, percent: 50 })
  })
  it('does not send or fake success when the browser is offline', async () => {
    const { processImage, observed } = await processingApi(false)
    await expect(processImage({})).rejects.toMatchObject({ code: 'ERR_OFFLINE' })
    expect(observed).toHaveLength(0)
  })
  it('passes cancellation through without replaying the POST', async () => {
    const { processImage, observed } = await processingApi()
    const controller = new AbortController()
    controller.abort()
    await expect(processImage({ file: new File(['x'], 'x.jpg') }, { signal: controller.signal })).rejects.toMatchObject({ code: 'ERR_CANCELED' })
    expect(observed).toHaveLength(0)
  })
})
