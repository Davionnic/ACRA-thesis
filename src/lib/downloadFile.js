/**
 * Save a remote image to the user's device under a chosen filename.
 *
 * A link's `download` attribute is ignored when the file lives on a different
 * origin, and our results sit on Supabase storage - so a plain link would open
 * the image in a tab instead of saving it. Fetching the bytes first turns it
 * into a same-origin blob, which the browser will happily save under the name
 * we ask for.
 */
import { fetchImage } from './imageAccess'

export async function downloadFile(url, filename) {
  const res = await fetchImage(url)
  if (!res.ok) throw new Error(`Download failed (HTTP ${res.status})`)
  const blob = await res.blob()
  const objectUrl = URL.createObjectURL(blob)
  try {
    const a = document.createElement('a')
    a.href = objectUrl
    // Backend images are JPEG; device results are PNG. Keep the actual bytes
    // intact and name them for their real MIME type rather than the UI's
    // historical .jpg filename.
    const extension = { 'image/png': 'png', 'image/jpeg': 'jpg' }[blob.type]
    a.download = extension ? filename.replace(/\.(?:png|jpe?g)$/i, `.${extension}`) : filename
    a.rel = 'noopener'
    document.body.appendChild(a)
    a.click()
    a.remove()
  } finally {
    // Revoking immediately can cancel the save before it starts in some
    // browsers. One second is plenty and the blob is freed either way.
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1000)
  }
}
