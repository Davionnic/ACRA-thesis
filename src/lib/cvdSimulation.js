// DaltonLens CVD simulation matrices, shared by the on-screen SVG
// filters and the downloadable renders so the two can never disagree.
// Based on Viénot, Brettel & Mollon (1999) adapted to sRGB using Smith & Pokorny (1975) fundamentals:
// https://github.com/DaltonLens/DaltonLens-Python
// https://daltonlens.org/understanding-cvd-simulation/

/**
 * Compute the 20-value SVG feColorMatrix string for DaltonLens Brettel et al. (1997) CVD simulation.
 *
 * Mathematically matches DaltonLens-Python Simulator_Brettel1997 (the default on daltonlens.org):
 * Linear sRGB -> LMS (Smith-Pokorny 75) -> projection -> Linear sRGB.
 *
 * Full dichromacy base matrix (s = 1.0) in Linear sRGB:
 * Deutan (Brettel 1997):
 *   [ 0.36604,  0.87647, -0.24251]
 *   [ 0.25933,  0.64147,  0.09920]
 *   [-0.01963,  0.02714,  0.99249]
 * Protan (Brettel 1997):
 *   [ 0.14312,  1.18474, -0.32786]
 *   [ 0.10471,  0.85523,  0.04006]
 *   [ 0.00430, -0.00594,  1.00164]
 *
 * Severity interpolation is linear: M(s) = (1 - s)*I + s*M(1.0).
 * White point [1, 1, 1] is strictly preserved under all severities.
 */
export function getCvdMatrix(severity = 1.0, cvdType = 'deutan') {
  const s = Math.max(0, Math.min(1, Number(severity) ?? 1.0))
  const isProtan = cvdType === 'protan'

  const r0 = ((1 - s) + s * (isProtan ? 0.14312 : 0.36604)).toFixed(6)
  const r1 = (s * (isProtan ? 1.18474 : 0.87647)).toFixed(6)
  const r2 = (s * (isProtan ? -0.32786 : -0.24251)).toFixed(6)

  const g0 = (s * (isProtan ? 0.10471 : 0.25933)).toFixed(6)
  const g1 = ((1 - s) + s * (isProtan ? 0.85523 : 0.64147)).toFixed(6)
  const g2 = (s * (isProtan ? 0.04006 : 0.09920)).toFixed(6)

  const b0 = (s * (isProtan ? 0.00430 : -0.01963)).toFixed(6)
  const b1 = (s * (isProtan ? -0.00594 : 0.02714)).toFixed(6)
  const b2 = ((1 - s) + s * (isProtan ? 1.00164 : 0.99249)).toFixed(6)

  return `${r0} ${r1} ${r2} 0 0  ${g0} ${g1} ${g2} 0 0  ${b0} ${b1} ${b2} 0 0  0 0 0 1 0`
}

export const CVD_FILTERS = {
  deutan:        getCvdMatrix(1.0, 'deutan'),
  deuteranomaly: getCvdMatrix(0.8, 'deutan'),
  deuteranopia:  getCvdMatrix(1.0, 'deutan'),
  protan:        getCvdMatrix(1.0, 'protan'),
  protanomaly:   getCvdMatrix(0.8, 'protan'),
  protanopia:    getCvdMatrix(1.0, 'protan'),
}

/** Parse a 20-value SVG feColorMatrix string into a flat float array. */
export function parseMatrix(str) {
  return String(str).trim().split(/\s+/).map(Number)
}

// Precomputed 256-entry sRGB -> Linear lookup table for physically accurate canvas simulation
const SRGB_TO_LIN = new Float32Array(256)
for (let i = 0; i < 256; i++) {
  const c = i / 255.0
  SRGB_TO_LIN[i] = c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
}

function linToSrgb(c) {
  const clamped = Math.max(0, Math.min(1, c))
  const s = clamped <= 0.0031308 ? clamped * 12.92 : 1.055 * Math.pow(clamped, 1 / 2.4) - 0.055
  return Math.round(s * 255)
}

/**
 * Apply a feColorMatrix to RGBA bytes in linear light space.
 *
 * Converts gamma-compressed sRGB bytes to linear intensity, applies the
 * simulation matrix, and reapplies sRGB gamma transfer function.
 * Alpha is preserved untouched.
 */
export function applyMatrixToImageData(data, m) {
  for (let i = 0; i < data.length; i += 4) {
    const rLin = SRGB_TO_LIN[data[i]]
    const gLin = SRGB_TO_LIN[data[i + 1]]
    const bLin = SRGB_TO_LIN[data[i + 2]]

    const rSim = m[0] * rLin + m[1] * gLin + m[2] * bLin + m[4]
    const gSim = m[5] * rLin + m[6] * gLin + m[7] * bLin + m[9]
    const bSim = m[10] * rLin + m[11] * gLin + m[12] * bLin + m[14]

    data[i]     = linToSrgb(rSim)
    data[i + 1] = linToSrgb(gSim)
    data[i + 2] = linToSrgb(bSim)
  }
  return data
}

/**
 * Apply Brettel et al. (1997) two-half-plane projection directly to RGBA bytes.
 * Gold standard model from DaltonLens.
 */
export function applyBrettelToImageData(data, severity = 1.0, cvdType = 'deutan') {
  const s = Math.max(0, Math.min(1, Number(severity) ?? 1.0))
  if (s <= 0) return data

  const isProtan = cvdType === 'protan'

  for (let i = 0; i < data.length; i += 4) {
    const rLin = SRGB_TO_LIN[data[i]]
    const gLin = SRGB_TO_LIN[data[i + 1]]
    const bLin = SRGB_TO_LIN[data[i + 2]]

    // Linear sRGB -> LMS (Smith & Pokorny 1975)
    let L = 0.17885956 * rLin + 0.43997117 * gLin + 0.03596577 * bLin
    let M = 0.03380394 * rLin + 0.27515242 * gLin + 0.03620635 * bLin
    const S = 0.00031087 * rLin + 0.00191661 * gLin + 0.01528089 * bLin

    if (isProtan) {
      const dot = 0.01750837 * M - 0.34516271 * S
      L = dot >= 0 ? 2.18394328 * M - 5.65553865 * S : 2.16613931 * M - 5.30454850 * S
    } else {
      const dot = -0.01750837 * L + 0.6547965 * S
      M = dot >= 0 ? 0.46165083 * L + 2.44884919 * S : 0.45788735 * L + 2.58959961 * S
    }

    // LMS -> Linear RGB
    const rDichromat = 8.00532950 * L - 12.88195628 * M + 11.68065329 * S
    const gDichromat = -0.97821211 * L + 5.26945022 * M - 10.18300682 * S
    const bDichromat = -0.04016557 * L - 0.39885551 * M + 66.48079320 * S

    const rSim = (1 - s) * rLin + s * rDichromat
    const gSim = (1 - s) * gLin + s * gDichromat
    const bSim = (1 - s) * bLin + s * bDichromat

    data[i]     = linToSrgb(rSim)
    data[i + 1] = linToSrgb(gSim)
    data[i + 2] = linToSrgb(bSim)
  }
  return data
}

/**
 * Render `url` with a CVD simulation baked in and return a PNG Blob.
 *
 * Accepts either a raw matrixString or an options object { severity, cvdType, matrixString, useBrettel }.
 */
export async function renderSimulatedBlob(url, matrixOrOptions) {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Could not load image (HTTP ${res.status})`)
  const srcBlob = await res.blob()

  const bitmap = await createImageBitmap(srcBlob)
  try {
    const canvas = document.createElement('canvas')
    canvas.width = bitmap.width
    canvas.height = bitmap.height
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    ctx.drawImage(bitmap, 0, 0)

    const img = ctx.getImageData(0, 0, canvas.width, canvas.height)

    if (matrixOrOptions && typeof matrixOrOptions === 'object' && matrixOrOptions.useBrettel) {
      applyBrettelToImageData(img.data, matrixOrOptions.severity ?? 1.0, matrixOrOptions.cvdType ?? 'deutan')
    } else {
      let matrixString
      if (typeof matrixOrOptions === 'string') {
        matrixString = matrixOrOptions
      } else if (matrixOrOptions && typeof matrixOrOptions === 'object') {
        matrixString = matrixOrOptions.matrixString || getCvdMatrix(matrixOrOptions.severity, matrixOrOptions.cvdType)
      } else {
        matrixString = CVD_FILTERS.deutan
      }
      applyMatrixToImageData(img.data, parseMatrix(matrixString))
    }

    ctx.putImageData(img, 0, 0)

    return await new Promise((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('Could not encode the image'))),
        'image/png',
      )
    })
  } finally {
    bitmap.close?.()
  }
}
