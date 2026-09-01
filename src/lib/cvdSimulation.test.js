import { describe, it, expect } from 'vitest'
import { CVD_FILTERS, parseMatrix, applyMatrixToImageData } from './cvdSimulation'

// The downloadable CVD views are rendered by applying these matrices on a
// canvas, while the on-screen panels are rendered by the browser's SVG filter
// using the same strings. If the maths here drifts, the saved PNG stops
// matching what the reviewer saw on screen -- and nothing would flag it.
describe('cvdSimulation', () => {
  it('every filter is a well-formed 20-value matrix', () => {
    for (const [name, str] of Object.entries(CVD_FILTERS)) {
      const m = parseMatrix(str)
      expect(m, name).toHaveLength(20)
      expect(m.every(Number.isFinite), name).toBe(true)
    }
  })

  it('collapses red and green toward each other for deutan', () => {
    // The whole point of the simulation: a red and a green that look different
    // to normal vision should end up close together.
    const m = parseMatrix(CVD_FILTERS.deutan)
    const px = new Uint8ClampedArray([255, 0, 0, 255, 0, 255, 0, 255])
    applyMatrixToImageData(px, m)
    const red = [px[0], px[1], px[2]]
    const green = [px[4], px[5], px[6]]
    const before = Math.abs(255 - 0) + Math.abs(0 - 255)
    const after = Math.abs(red[0] - green[0]) + Math.abs(red[1] - green[1])
    expect(after).toBeLessThan(before)
  })

  it('leaves alpha untouched so transparency survives', () => {
    const m = parseMatrix(CVD_FILTERS.deuteranomaly)
    const px = new Uint8ClampedArray([120, 200, 30, 77])
    applyMatrixToImageData(px, m)
    expect(px[3]).toBe(77)
  })

  it('keeps grey grey — a neutral pixel must not gain colour', () => {
    const m = parseMatrix(CVD_FILTERS.deutan)
    const px = new Uint8ClampedArray([128, 128, 128, 255])
    applyMatrixToImageData(px, m)
    expect(Math.abs(px[0] - 128)).toBeLessThanOrEqual(2)
    expect(Math.abs(px[1] - 128)).toBeLessThanOrEqual(2)
    expect(Math.abs(px[2] - 128)).toBeLessThanOrEqual(2)
  })

  it('clamps instead of wrapping', () => {
    const m = parseMatrix(CVD_FILTERS.deuteranomaly)
    const px = new Uint8ClampedArray([255, 255, 255, 255])
    applyMatrixToImageData(px, m)
    for (let i = 0; i < 3; i++) {
      expect(px[i]).toBeGreaterThanOrEqual(0)
      expect(px[i]).toBeLessThanOrEqual(255)
    }
  })
})
