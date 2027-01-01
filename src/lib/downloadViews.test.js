import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { downloadFile } from './downloadFile'
import { saveHistoryView, viewByKey } from './downloadViews'
import { getCvdMatrix, renderSimulatedBlob } from './cvdSimulation'
import { fetchImage } from './imageAccess'

vi.mock('./imageAccess', () => ({ fetchImage: vi.fn() }))
vi.mock('./cvdSimulation', async importOriginal => ({
  ...await importOriginal(),
  renderSimulatedBlob: vi.fn(),
}))

let downloads
let elements
beforeEach(() => {
  vi.clearAllMocks()
  vi.useFakeTimers()
  downloads = []
  elements = []
  vi.stubGlobal('document', {
    body: { appendChild: vi.fn() },
    createElement: vi.fn(() => {
      const anchor = { click: vi.fn(() => downloads.push(anchor.download)), remove: vi.fn() }
      elements.push(anchor)
      return anchor
    }),
  })
  vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:download')
  vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
})

afterEach(() => {
  vi.runAllTimers()
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const PNG = new Blob([new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10])], { type: 'image/png' })
const JPEG = new Blob([new Uint8Array([255, 216, 255, 217])], { type: 'image/jpeg' })
function response(blob) {
  return { ok: true, blob: vi.fn(async () => blob) }
}

describe('image downloads preserve result fidelity', () => {
  it('saves actual device PNG bytes with a png extension and server JPEG as jpg', async () => {
    fetchImage.mockResolvedValueOnce(response(PNG)).mockResolvedValueOnce(response(JPEG))
    await downloadFile('blob:local-result', 'acra-corrected.jpg')
    await downloadFile('/images/jobs/online/corrected.jpg', 'acra-corrected.jpg')

    expect(downloads).toEqual(['acra-corrected.png', 'acra-corrected.jpg'])
    expect(URL.createObjectURL).toHaveBeenNthCalledWith(1, PNG)
    expect(URL.createObjectURL).toHaveBeenNthCalledWith(2, JPEG)
    expect(fetchImage).toHaveBeenNthCalledWith(1, 'blob:local-result')
    expect(fetchImage).toHaveBeenNthCalledWith(2, '/images/jobs/online/corrected.jpg')
    expect(elements.every(anchor => anchor.remove.mock.calls.length === 1)).toBe(true)
    vi.runAllTimers()
    expect(URL.revokeObjectURL).toHaveBeenCalledTimes(2)
  })

  it('does not create a download for a rejected image response', async () => {
    fetchImage.mockResolvedValueOnce({ ok: false, status: 403 })
    await expect(downloadFile('/images/jobs/online/corrected.jpg', 'acra-corrected.jpg'))
      .rejects.toThrow('HTTP 403')
    expect(downloads).toEqual([])
    expect(URL.createObjectURL).not.toHaveBeenCalled()
  })

  it('renders each stored CVD view using its own severity and source image', async () => {
    renderSimulatedBlob.mockResolvedValue(PNG)
    const job = {
      job_id: 'abcdef12-3456', original_url: '/original', corrected_url: '/corrected',
      cvd_type: 'deutan', severity: 0.4,
    }
    await saveHistoryView(viewByKey('original-sim'), job)
    await saveHistoryView(viewByKey('corrected-sim'), { ...job, severity: 0, cvd_type: 'protan' })
    expect(renderSimulatedBlob).toHaveBeenNthCalledWith(1, '/original', getCvdMatrix(0.4, 'deutan'))
    expect(renderSimulatedBlob).toHaveBeenNthCalledWith(2, '/corrected', getCvdMatrix(0, 'protan'))
    expect(downloads).toEqual([
      'acra-deutan-abcdef12-original-deutan-sev40.png',
      'acra-protan-abcdef12-corrected-protan-sev0.png',
    ])
  })

  it('keeps offline batch filenames distinct beyond the device- prefix', async () => {
    fetchImage.mockResolvedValue(response(PNG))
    const job = { corrected_url: 'blob:local-result', cvd_type: 'deutan', severity: 0.8 }
    await saveHistoryView(viewByKey('corrected'), { ...job, job_id: 'device-12345678-a' })
    await saveHistoryView(viewByKey('corrected'), { ...job, job_id: 'device-19abcdef-b' })
    expect(downloads).toEqual([
      'acra-deutan-device-12345678-corrected.png',
      'acra-deutan-device-19abcdef-corrected.png',
    ])
  })
})