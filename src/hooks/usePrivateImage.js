import { useEffect, useState } from 'react'
import { fetchImage, isPrivateImage } from '../lib/imageAccess'

// Keep authenticated image bytes in memory for this mounted view only.
export function usePrivateImage(url, fallbackUrl) {
  const [loaded, setLoaded] = useState(null)
  useEffect(() => {
    if (!isPrivateImage(url)) return undefined
    const controller = new AbortController()
    let objectUrl
    async function load() {
      let response = await fetchImage(url, { signal: controller.signal })
      if (!response.ok && fallbackUrl) response = await fetchImage(fallbackUrl, { signal: controller.signal })
      if (!response.ok) throw new Error('Image unavailable.')
      const blob = await response.blob()
      if (controller.signal.aborted) return
      objectUrl = URL.createObjectURL(blob)
      setLoaded({ source: url, url: objectUrl })
    }
    load().catch(() => {
      if (!controller.signal.aborted) setLoaded({ source: url, url: null })
    })
    return () => {
      controller.abort()
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [url, fallbackUrl])
  if (!isPrivateImage(url)) return url
  return loaded?.source === url ? loaded.url : null
}
