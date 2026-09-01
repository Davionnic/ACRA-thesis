// Machado et al. (2009) CVD simulation matrices, shared by the on-screen SVG
// filters and the downloadable renders so the two can never disagree.
export const CVD_FILTERS = {
  deutan:        '0.293 0.707 0 0 0  0.293 0.707 0 0 0  0 0.022 0.978 0 0  0 0 0 1 0',
  deuteranomaly: '0.505 0.495 0 0 0  0.205 0.795 0 0 0  0 0.016 0.984 0 0  0 0 0 1 0',
  deuteranopia:  '0.293 0.707 0 0 0  0.293 0.707 0 0 0  0 0.022 0.978 0 0  0 0 0 1 0',
  protan:        '0.152 0.848 0 0 0  0.115 0.885 0 0 0  0 0.956 0.044 0 0  0 0 0 1 0',
  protanomaly:   '0.458 0.542 0 0 0  0.093 0.907 0 0 0  0 0.153 0.847 0 0  0 0 0 1 0',
  protanopia:    '0.152 0.848 0 0 0  0.115 0.885 0 0 0  0 0.956 0.044 0 0  0 0 0 1 0',
}

/** Parse a 20-value SVG feColorMatrix string into a flat float array. */
export function parseMatrix(str) {
  return String(str).trim().split(/\s+/).map(Number)
}

/**
 * Apply a feColorMatrix to RGBA bytes, in place.
 *
 * An feColorMatrix row is [r g b a offset], and the offset column is in 0..1
 * while the pixel bytes are 0..255 -- so the offset is scaled by 255. Alpha is
 * left alone: none of the matrices above touch it, and preserving it keeps
 * transparent PNGs transparent.
 */
export function applyMatrixToImageData(data, m) {
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i], g = data[i + 1], b = data[i + 2]
    data[i]     = Math.min(255, Math.max(0, m[0]  * r + m[1]  * g + m[2]  * b + m[4]  * 255))
    data[i + 1] = Math.min(255, Math.max(0, m[5]  * r + m[6]  * g + m[7]  * b + m[9]  * 255))
    data[i + 2] = Math.min(255, Math.max(0, m[10] * r + m[11] * g + m[12] * b + m[14] * 255))
  }
  return data
}

/**
 * Render `url` with a CVD matrix baked in and return a PNG Blob.
 *
 * Why this exists: on screen the simulated panels are the ORIGINAL image with
 * `filter: url(#…)` applied by the browser. That is a paint-time effect -- no
 * such file exists anywhere, which is why "download" previously offered only
 * the original and the re-encoded image.
 *
 * The image is fetched to a Blob first and loaded from a blob: URL rather than
 * drawn straight from the remote src. Drawing a cross-origin image taints the
 * canvas and makes toBlob() throw a SecurityError; going through a fetch keeps
 * the canvas same-origin and clean.
 */
export async function renderSimulatedBlob(url, matrixString) {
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
