// One place that decides whether a file is an image this system accepts.
//
// Why this is not simply `ALLOWED.includes(file.type)`:
//
// The browser fills in `file.type` from the operating system's MIME table. For
// HEIC - the DEFAULT photo format on every iPhone - Windows and most Android
// builds have no entry, so the browser hands us an EMPTY STRING. The old check
// compared '' against the allow-list, failed, and told the user "Unsupported
// file type" for a format that was sitting right there in the list.
//
// So: trust the MIME type when the browser gives us one, and fall back to the
// filename extension when it doesn't.

export const ALLOWED_MIME = [
  'image/jpeg', 'image/png', 'image/webp', 'image/gif',
  'image/bmp', 'image/tiff', 'image/avif', 'image/heic', 'image/heif',
]

export const ALLOWED_EXT = [
  'jpg', 'jpeg', 'jfif', 'png', 'webp', 'gif',
  'bmp', 'dib', 'tif', 'tiff', 'avif', 'heic', 'heif',
]

// What to put in <input accept="...">. Extensions matter here for the same
// reason: on a machine with no HEIC MIME mapping, an accept list of MIME types
// alone greys the file out in the picker so it cannot even be selected.
export const ACCEPT_ATTR = [
  ...ALLOWED_MIME,
  ...ALLOWED_EXT.map((e) => `.${e}`),
].join(',')

export const ACCEPTED_LABEL = 'JPEG, PNG, WebP, GIF, BMP, TIFF, AVIF, or HEIC'

export function extensionOf(name = '') {
  const i = String(name).lastIndexOf('.')
  return i === -1 ? '' : name.slice(i + 1).toLowerCase()
}

/** True when the file looks like an image format the pipeline can decode. */
export function isAllowedImage(file) {
  if (!file) return false
  const type = (file.type || '').split(';')[0].trim().toLowerCase()
  if (type && type !== 'application/octet-stream' && type !== 'binary/octet-stream') {
    return ALLOWED_MIME.includes(type)
  }
  // No usable MIME from the browser - decide on the extension instead.
  return ALLOWED_EXT.includes(extensionOf(file.name))
}
