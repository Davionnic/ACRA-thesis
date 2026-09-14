/**
 * Was this error "the user pressed Pause", or a real failure?
 *
 * Aborting a request surfaces differently depending on who threw it: axios
 * raises a CanceledError with code ERR_CANCELED, while a plain fetch raises a
 * DOMException named AbortError. Getting this wrong marks a deliberately
 * cancelled image as FAILED, which then shows up under "Retry failed".
 */
export function isAbortError(err) {
  return err?.code === 'ERR_CANCELED'
    || err?.name === 'CanceledError'
    || err?.name === 'AbortError'
}
