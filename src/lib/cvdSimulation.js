// DaltonLens CVD simulation matrices, shared by the on-screen SVG
// filters and the downloadable renders so the two can never disagree.
// Based on Viénot, Brettel & Mollon (1999) adapted to sRGB using Smith & Pokorny (1975) fundamentals:
// https://github.com/DaltonLens/DaltonLens-Python
// https://daltonlens.org/understanding-cvd-simulation/

// Precomputed Machado, Oliveira & Fernandes (2009) Linear RGB matrices from DaltonLens
// (Simulator_Machado2009) for severities 0.0 to 1.0 (step 0.1).
// Simulates continuous cone spectral peak shifts in LMS space adapted to sRGB.
export const MACHADO_MATRICES = {
  deutan: [
    [1.0, 0.0, 0.0,  0.0, 1.0, 0.0,  0.0, 0.0, 1.0],
    [0.866435, 0.177704, -0.044139,  0.049567, 0.939063, 0.011370,  -0.003453, 0.007233, 0.996220],
    [0.760729, 0.319078, -0.079807,  0.090568, 0.889315, 0.020117,  -0.006027, 0.013325, 0.992702],
    [0.675425, 0.433850, -0.109275,  0.125303, 0.847755, 0.026942,  -0.007950, 0.018572, 0.989378],
    [0.605511, 0.528560, -0.134071,  0.155318, 0.812366, 0.032316,  -0.009376, 0.023176, 0.986200],
    [0.547494, 0.607765, -0.155259,  0.181692, 0.781742, 0.036566,  -0.010410, 0.027275, 0.983136],
    [0.498864, 0.674741, -0.173604,  0.205199, 0.754872, 0.039929,  -0.011131, 0.030969, 0.980162],
    [0.457771, 0.731899, -0.189670,  0.226409, 0.731012, 0.042579,  -0.011595, 0.034333, 0.977261],
    [0.422823, 0.781057, -0.203881,  0.245752, 0.709602, 0.044646,  -0.011843, 0.037423, 0.974421],
    [0.392952, 0.823610, -0.216562,  0.263559, 0.690210, 0.046232,  -0.011910, 0.040281, 0.971630],
    [0.367322, 0.860646, -0.227968,  0.280085, 0.672501, 0.047413,  -0.011820, 0.042940, 0.968881],
  ],
  protan: [
    [1.0, 0.0, 0.0,  0.0, 1.0, 0.0,  0.0, 0.0, 1.0],
    [0.856167, 0.182038, -0.038205,  0.029342, 0.955115, 0.015544,  -0.002880, -0.001563, 1.004443],
    [0.734766, 0.334872, -0.069637,  0.051840, 0.919198, 0.028963,  -0.004928, -0.004209, 1.009137],
    [0.630323, 0.465641, -0.095964,  0.069181, 0.890046, 0.040773,  -0.006308, -0.007724, 1.014032],
    [0.539009, 0.579343, -0.118352,  0.082546, 0.866121, 0.051332,  -0.007136, -0.011959, 1.019095],
    [0.458064, 0.679578, -0.137642,  0.092785, 0.846313, 0.060902,  -0.007494, -0.016807, 1.024301],
    [0.385450, 0.769005, -0.154455,  0.100526, 0.829802, 0.069673,  -0.007442, -0.022190, 1.029632],
    [0.319627, 0.849633, -0.169261,  0.106241, 0.815969, 0.077790,  -0.007025, -0.028051, 1.035076],
    [0.259411, 0.923008, -0.182420,  0.110296, 0.804340, 0.085364,  -0.006276, -0.034346, 1.040622],
    [0.203876, 0.990338, -0.194214,  0.112975, 0.794542, 0.092483,  -0.005222, -0.041043, 1.046265],
    [0.152286, 1.052583, -0.204868,  0.114503, 0.786281, 0.099216,  -0.003882, -0.048116, 1.051998],
  ],
}

/**
 * Compute the 20-value SVG feColorMatrix string for DaltonLens Machado et al. (2009) CVD simulation.
 *
 * Mathematically matches DaltonLens-Python Simulator_Machado2009:
 * Linear sRGB -> Machado 2009 spectral cone shift matrix -> Linear sRGB.
 *
 * Full dichromacy base matrix (s = 1.0) in Linear sRGB:
 * Deutan (Machado 2009):
 *   [ 0.367322,  0.860646, -0.227968]
 *   [ 0.280085,  0.672501,  0.047413]
 *   [-0.011820,  0.042940,  0.968881]
 * Protan (Machado 2009):
 *   [ 0.152286,  1.052583, -0.204868]
 *   [ 0.114503,  0.786281,  0.099216]
 *   [-0.003882, -0.048116,  1.051998]
 *
 * White point [1, 1, 1] is strictly preserved under all severities.
 */
function normalizeSeverity(severity) {
  const parsed = severity == null ? 1.0 : Number(severity)
  return Number.isFinite(parsed) ? Math.max(0, Math.min(1, parsed)) : 1.0
}

export function getCvdMatrix(severity = 1.0, cvdType = 'deutan') {
  const s = normalizeSeverity(severity)
  const key = cvdType === 'protan' ? 'protan' : 'deutan'
  const mats = MACHADO_MATRICES[key]

  const sLower = Math.floor(s * 10)
  const sHigher = Math.min(sLower + 1, 10)
  const m1 = mats[sLower]
  const m2 = mats[sHigher]

  // s * 10 - sLower, NOT s - sLower/10: JS divides first too, so the old
  // form left alpha 10x too small and matched the same bug in the backend.
  const alpha = s * 10.0 - sLower

  const m = new Array(9)
  for (let i = 0; i < 9; i++) {
    m[i] = alpha * m2[i] + (1.0 - alpha) * m1[i]
  }

  const r0 = m[0].toFixed(6)
  const r1 = m[1].toFixed(6)
  const r2 = m[2].toFixed(6)

  const g0 = m[3].toFixed(6)
  const g1 = m[4].toFixed(6)
  const g2 = m[5].toFixed(6)

  const b0 = m[6].toFixed(6)
  const b1 = m[7].toFixed(6)
  const b2 = m[8].toFixed(6)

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
 * Apply Machado et al. (2009) physiological CVD simulation directly to RGBA bytes.
 * Matches DaltonLens Simulator_Machado2009.
 */
export function applyMachadoToImageData(data, severity = 1.0, cvdType = 'deutan') {
  const m = parseMatrix(getCvdMatrix(severity, cvdType))
  return applyMatrixToImageData(data, m)
}

/**
 * Apply Brettel et al. (1997) two-half-plane projection directly to RGBA bytes.
 * Gold standard model from DaltonLens.
 */
export function applyBrettelToImageData(data, severity = 1.0, cvdType = 'deutan') {
  const s = normalizeSeverity(severity)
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
  const { fetchImage } = await import('./imageAccess')
  const res = await fetchImage(url)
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
