import { useEffect, useState } from 'react'
import { fetchImage, isPrivateImage } from '../lib/imageAccess'

// Keep authenticated image bytes in memory for this mounted view only.
export function usePrivateImage(url, fallbackUrl) {
  const [loaded, setLoaded] = useState(undefined)
  useEffect(() => {
    if (!isPrivateImage(url)) return undefined
    const controller = new AbortController()
    let objectUrl
    let timer
    let failures = 0
    let pending = false
    let complete = false
    async function load() {
      if (pending || complete || controller.signal.aborted) return
      pending = true
      try {
        let response = await fetchImage(url, { signal: controller.signal })
        if (!response.ok && fallbackUrl) response = await fetchImage(fallbackUrl, { signal: controller.signal })
        if (!response.ok) throw new Error('Image unavailable.')
        const blob = await response.blob()
        if (controller.signal.aborted) return
        objectUrl = URL.createObjectURL(blob)
        complete = true
        setLoaded({ source: url, url: objectUrl })
      } catch {
        if (!controller.signal.aborted) {
          if (failures++ < 3) timer = setTimeout(load, failures * 1000)
          else setLoaded({ source: url, url: null })
        }
      } finally {
        pending = false
      }
    }
    function recover() {
      clearTimeout(timer)
      failures = 0
      load()
    }
    load()
    window.addEventListener('online', recover)
    window.addEventListener('focus', recover)
    return () => {
      controller.abort()
      clearTimeout(timer)
      window.removeEventListener('online', recover)
      window.removeEventListener('focus', recover)
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [url, fallbackUrl])
  if (!isPrivateImage(url)) return url
  return loaded?.source === url ? loaded.url : undefined
}
