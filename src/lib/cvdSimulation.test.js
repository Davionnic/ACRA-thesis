import { describe, it, expect } from 'vitest'
import {
  CVD_FILTERS,
  getCvdMatrix,
  parseMatrix,
  applyMatrixToImageData,
  applyBrettelToImageData,
} from './cvdSimulation'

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

  it('severity 0.0 produces the identity transform', () => {
    for (const type of ['deutan', 'protan']) {
      const m = parseMatrix(getCvdMatrix(0.0, type))
      // Identity 4x5
      expect(m[0]).toBeCloseTo(1.0, 4)
      expect(m[1]).toBeCloseTo(0.0, 4)
      expect(m[6]).toBeCloseTo(1.0, 4)
      expect(m[12]).toBeCloseTo(1.0, 4)
      expect(m[18]).toBeCloseTo(1.0, 4)
    }
  })

  it('under full deuteranopia (severity 1.0), matrix matches DaltonLens Brettel 1997 model', () => {
    const m = parseMatrix(getCvdMatrix(1.0, 'deutan'))
    // Check specific DaltonLens Brettel 1997 coefficients
    expect(m[0]).toBeCloseTo(0.36604, 4)
    expect(m[1]).toBeCloseTo(0.87647, 4)
    expect(m[2]).toBeCloseTo(-0.24251, 4)
    expect(m[5]).toBeCloseTo(0.25933, 4)
    expect(m[6]).toBeCloseTo(0.64147, 4)
    expect(m[7]).toBeCloseTo(0.09920, 4)
    expect(m[10]).toBeCloseTo(-0.01963, 4)
    expect(m[11]).toBeCloseTo(0.02714, 4)
    expect(m[12]).toBeCloseTo(0.99249, 4)
    // Row sums preserve neutral white
    expect(m[0] + m[1] + m[2]).toBeCloseTo(1.0, 4)
    expect(m[5] + m[6] + m[7]).toBeCloseTo(1.0, 4)
    expect(m[10] + m[11] + m[12]).toBeCloseTo(1.0, 4)
  })

  it('under full protanopia (severity 1.0), matrix matches DaltonLens Brettel 1997 model', () => {
    const m = parseMatrix(getCvdMatrix(1.0, 'protan'))
    // Check specific DaltonLens Brettel 1997 coefficients
    expect(m[0]).toBeCloseTo(0.14312, 4)
    expect(m[1]).toBeCloseTo(1.18474, 4)
    expect(m[2]).toBeCloseTo(-0.32786, 4)
    expect(m[5]).toBeCloseTo(0.10471, 4)
    expect(m[6]).toBeCloseTo(0.85523, 4)
    expect(m[7]).toBeCloseTo(0.04006, 4)
    expect(m[10]).toBeCloseTo(0.00430, 4)
    expect(m[11]).toBeCloseTo(-0.00594, 4)
    expect(m[12]).toBeCloseTo(1.00164, 4)
    // Row sums preserve neutral white
    expect(m[0] + m[1] + m[2]).toBeCloseTo(1.0, 4)
    expect(m[5] + m[6] + m[7]).toBeCloseTo(1.0, 4)
    expect(m[10] + m[11] + m[12]).toBeCloseTo(1.0, 4)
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

  it('Brettel 1997 projection collapses red and green for deutan', () => {
    const px = new Uint8ClampedArray([255, 0, 0, 255, 0, 255, 0, 255])
    applyBrettelToImageData(px, 1.0, 'deutan')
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

  it('keeps grey grey - a neutral pixel must not gain colour', () => {
    const m = parseMatrix(CVD_FILTERS.deutan)
    const px = new Uint8ClampedArray([128, 128, 128, 255])
    applyMatrixToImageData(px, m)
    expect(Math.abs(px[0] - 128)).toBeLessThanOrEqual(2)
    expect(Math.abs(px[1] - 128)).toBeLessThanOrEqual(2)
    expect(Math.abs(px[2] - 128)).toBeLessThanOrEqual(2)
  })

  it('preserves pure white [255, 255, 255]', () => {
    for (const sev of [0.0, 0.5, 1.0]) {
      const m = parseMatrix(getCvdMatrix(sev, 'deutan'))
      const px = new Uint8ClampedArray([255, 255, 255, 255])
      applyMatrixToImageData(px, m)
      expect(px[0]).toBe(255)
      expect(px[1]).toBe(255)
      expect(px[2]).toBe(255)

      const pxBrettel = new Uint8ClampedArray([255, 255, 255, 255])
      applyBrettelToImageData(pxBrettel, sev, 'deutan')
      expect(pxBrettel[0]).toBe(255)
      expect(pxBrettel[1]).toBe(255)
      expect(pxBrettel[2]).toBe(255)
    }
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
