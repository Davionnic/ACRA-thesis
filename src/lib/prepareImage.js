/**
 * Shrink a photo in the browser ONLY when it is over the 10 MB upload limit.
 *
 * This used to re-encode anything over 2400 px or 4 MB. Every browser resizes
 * and JPEG-encodes a little differently, so the same photo reached the server
 * as slightly different pixels from a PC and from a phone -- and got different
 * boxes and metrics. Measured 18 Sep on 5 bench posters: identical pixels gave
 * identical results 5/5, but PC-style vs phone-style re-encodes disagreed on
 * 1 of 5 (resolution rate 0.667 vs 0.40 on the same poster).
 *
 * The server already downsizes to 1920 px with one fixed method (main.py,
 * _validate_upload), so sending the original makes the same file give the same
 * result on every device. Cost: a 3-5 MB phone photo uploads as-is.
 *
 * When a shrink does happen, drawing through a canvas also applies the photo's
 * EXIF orientation, so the pixels written out are already upright.
 */

const MAX_DIM = 2400          // only used for files over the upload limit
const UPLOAD_LIMIT = 10 * 1024 * 1024
const QUALITY = 0.92

export async function prepareImage(file) {
  if (!file || !file.type?.startsWith('image/')) return file
  // Animated GIFs would be flattened to a single frame by a canvas re-encode.
  if (file.type === 'image/gif') return file

  // Under the limit: send the exact file so every device gives the same result.
  if (file.size <= UPLOAD_LIMIT) return file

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
