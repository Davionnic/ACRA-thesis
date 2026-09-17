// Viénot-style (1999) CVD simulation matrices, blended by severity, shared by the on-screen SVG
// filters and the downloadable renders so the two can never disagree.

/**
 * Compute the 20-value SVG feColorMatrix string for the Viénot-style CVD simulation.
 *
 * Mathematically identical to backend cvd_simulation.py:
 * Linear sRGB -> CIE 1931 XYZ -> HPE D65 LMS -> M_sim(s) -> Linear sRGB.
 *
 * Full dichromacy base matrix (s = 1.0) in Linear sRGB:
 * Deutan:
 *   [0.33066007, 0.66933993, 0.0]
 *   [0.33066007, 0.66933993, 0.0]
 *   [-0.02785538, 0.02785538, 1.0]
 * Protan:
 *   [0.17055699, 0.82944301, 0.0]
 *   [0.17055699, 0.82944301, 0.0]
 *   [-0.00451714, 0.00451714, 1.0]
 *
 * Severity interpolation is linear: M(s) = (1 - s)*I + s*M(1.0).
 * White point [1, 1, 1] is strictly preserved under all severities.
 */
export function getCvdMatrix(severity = 1.0, cvdType = 'deutan') {
  const s = Math.max(0, Math.min(1, Number(severity) ?? 1.0))
  const isProtan = cvdType === 'protan'

  const r0 = ((1 - s) + s * (isProtan ? 0.17055699 : 0.33066007)).toFixed(6)
  const r1 = (s * (isProtan ? 0.82944301 : 0.66933993)).toFixed(6)
  const r2 = '0'

  const g0 = (s * (isProtan ? 0.17055699 : 0.33066007)).toFixed(6)
  const g1 = ((1 - s) + s * (isProtan ? 0.82944301 : 0.66933993)).toFixed(6)
  const g2 = '0'

  const b0 = (s * (isProtan ? -0.00451714 : -0.02785538)).toFixed(6)
  const b1 = (s * (isProtan ? 0.00451714 : 0.02785538)).toFixed(6)
  const b2 = '1'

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
 * Render `url` with a CVD matrix baked in and return a PNG Blob.
 *
 * Accepts either a raw matrixString or an options object { severity, cvdType, matrixString }.
 */
export async function renderSimulatedBlob(url, matrixOrOptions) {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Could not load image (HTTP ${res.status})`)
  const srcBlob = await res.blob()

  let matrixString
  if (typeof matrixOrOptions === 'string') {
    matrixString = matrixOrOptions
  } else if (matrixOrOptions && typeof matrixOrOptions === 'object') {
    matrixString = matrixOrOptions.matrixString || getCvdMatrix(matrixOrOptions.severity, matrixOrOptions.cvdType)
  } else {
    matrixString = CVD_FILTERS.deutan
  }

  const bitmap = await createImageBitmap(srcBlob)
  try {
    const canvas = document.createElement('canvas')
    canvas.width = bitmap.width
    canvas.height = bitmap.height
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    ctx.drawImage(bitmap, 0, 0)

    const img = ctx.getImageData(0, 0, canvas.width, canvas.height)
    applyMatrixToImageData(img.data, parseMatrix(matrixString))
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
