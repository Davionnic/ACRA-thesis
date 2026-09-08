/**
 * Shrink oversized photos before upload.
 *
 * A phone camera shoots 12 megapixels. That is often 5-8 MB, which either
 * bounces off the 10 MB limit or crawls over mobile data, and the backend
 * downscales it anyway. Shrinking here means a fast upload and the same result.
 *
 * Drawing through a canvas fixes rotation for free. The browser applies the
 * photo's EXIF orientation tag while decoding, so the pixels we write out are
 * already upright and carry no tag left to be misread downstream.
 */

const MAX_DIM = 2400          // longest side; the model runs at 1536
const MAX_BYTES = 4 * 1024 * 1024
const QUALITY = 0.92

export async function prepareImage(file) {
  if (!file || !file.type?.startsWith('image/')) return file
  // Animated GIFs would be flattened to a single frame by a canvas re-encode.
  if (file.type === 'image/gif') return file

  let bitmap
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch {
    // Format the browser cannot decode (some HEIC), or no createImageBitmap.
    // Send the original and let the server decide.
    return file
  }

  const { width, height } = bitmap
  const scale = Math.min(1, MAX_DIM / Math.max(width, height))

  // Already small enough in both pixels and bytes - nothing to gain.
  if (scale === 1 && file.size <= MAX_BYTES) {
    bitmap.close?.()
    return file
  }

  const w = Math.max(1, Math.round(width * scale))
  const h = Math.max(1, Math.round(height * scale))

  let blob = null
  try {
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    if (!ctx) return file
    ctx.drawImage(bitmap, 0, 0, w, h)
    blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', QUALITY))
  } catch {
    return file
  } finally {
    bitmap.close?.()
  }

  // If the re-encode did not actually help, keep the original.
  if (!blob || blob.size >= file.size) return file

  const base = file.name?.replace(/\.[^.]+$/, '') || 'photo'
  return new File([blob], `${base}.jpg`, {
    type: 'image/jpeg',
    lastModified: Date.now(),
  })
}
