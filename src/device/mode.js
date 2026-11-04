import { useSyncExternalStore } from 'react'

const KEY = 'acra-processing-mode'
const EVENT = 'acra-processing-mode-change'

export function getProcessingMode() {
  try { return localStorage.getItem(KEY) === 'device' ? 'device' : 'server' }
  catch { return 'server' }
}

export function setProcessingMode(mode) {
  localStorage.setItem(KEY, mode === 'device' ? 'device' : 'server')
  window.dispatchEvent(new Event(EVENT))
}

function subscribe(listener) {
  window.addEventListener(EVENT, listener)
  window.addEventListener('storage', listener)
  return () => {
    window.removeEventListener(EVENT, listener)
    window.removeEventListener('storage', listener)
  }
}

export const useProcessingMode = () => useSyncExternalStore(subscribe, getProcessingMode)
