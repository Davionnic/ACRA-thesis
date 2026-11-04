// A ten-megabyte original can take many minutes on a weak mobile connection.
// Keep requests bounded, and never automatically replay a processing POST.
export const PROCESS_TIMEOUT_MS = 20 * 60 * 1000

export function canProcessOffline(apiUrl, pageUrl) {
  try {
    return ['127.0.0.1', 'localhost', '[::1]'].includes(new URL(apiUrl, pageUrl).hostname)
  } catch { return false }
}

export function uploadState(event) {
  const total = Number(event.total)
  const loaded = Math.max(0, Number(event.loaded) || 0)
  return { loaded, total: total > 0 ? total : null,
    percent: total > 0 ? Math.min(100, Math.floor(loaded / total * 100)) : null }
}

export function processErrorMessage(err) {
  if (err?.code === 'ERR_DEVICE') return err.message
  if (err?.code === 'ERR_CANCELED' && err.device) return 'Device processing cancelled. Your image is still selected.'
  if (err?.code === 'ERR_CANCELED') return 'Request cancelled. Check Storage before retrying if the upload finished.'
  if (err?.code === 'ERR_OFFLINE') return 'You are offline. Keep this tab open to retain the selected image, then reconnect and try again.'
  if (err?.code === 'ECONNABORTED' || err?.code === 'ETIMEDOUT') {
    return 'The connection timed out. Check Storage before retrying: the server may already have finished.'
  }
  const status = err?.response?.status
  if (status === 400) return err.response.data?.detail ?? 'Invalid input. Please check your file.'
  if (status === 401) return 'Please sign in again before processing.'
  if (status === 500) return 'Server error. Check Storage before trying again.'
  if (!status) return 'Connection interrupted. Your image is still selected in this tab. Check Storage before retrying.'
  return err.response?.data?.detail ?? 'Processing failed. Please try again.'
}
