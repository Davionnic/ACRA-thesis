import { describe, it, expect } from 'vitest'
import { prepareImage } from './prepareImage'

describe('prepareImage', () => {
  it('sends a file under 10 MB unchanged, so every device uploads the same pixels', async () => {
    const f = new File([new Uint8Array(5 * 1024 * 1024)], 'photo.jpg', { type: 'image/jpeg' })
    expect(await prepareImage(f)).toBe(f)
  })
  it('preserves oversized input for consistent validation without browser re-encoding', async () => {
    const f = new File([new Uint8Array(11 * 1024 * 1024)], 'large.png', { type: 'image/png' })
    expect(await prepareImage(f)).toBe(f)
  })
})
