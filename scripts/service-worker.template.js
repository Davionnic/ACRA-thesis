// VERSION and APP_ASSETS are injected by build-offline.mjs.
/* global VERSION, APP_ASSETS */
const CACHE = `acra-public-${VERSION}`
const allowed = new Set(APP_ASSETS)

self.addEventListener('message', (event) => {
  if (event.data?.type === 'ACRA_DEVICE_SUPPORT') event.ports[0]?.postMessage({ supported: true })
})

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(APP_ASSETS)))
  // Wait for old tabs to close instead of replacing code under an active upload.
})

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys()
    await Promise.all(keys.filter((key) => key.startsWith('acra-public-') && key !== CACHE).map((key) => caches.delete(key)))
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', (event) => {
  const request = event.request
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== self.location.origin || request.headers.has('Authorization')) return
  // Never intercept API requests, user images, authentication or account data.
  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), 5000)
      try {
        const response = await fetch(request, { signal: controller.signal })
        if (response.status < 500) return response
      } catch { /* An offline navigation can still display the public app. */ }
      finally { clearTimeout(timer) }
      return (await caches.open(CACHE)).match('/')
    })())
  } else if (url.pathname.startsWith('/device-runtime/')) {
    event.respondWith((async () => {
      const manifestResponse = await (await caches.open(CACHE)).match('/device/manifest.json')
      if (manifestResponse) {
        const manifest = await manifestResponse.json()
        if (manifest.files.some(file => file.path === url.pathname)) {
          const saved = await (await caches.open(`acra-engine-${manifest.version}`)).match(url.pathname)
          if (saved) return saved
        }
      }
      return fetch(request)
    })())
  } else if (allowed.has(url.pathname)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE)
      return (await cache.match(url.pathname)) || fetch(request)
    })())
  }
})
