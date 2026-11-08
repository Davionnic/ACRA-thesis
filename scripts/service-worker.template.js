// VERSION and APP_ASSETS are injected by build-offline.mjs.
/* global VERSION, APP_ASSETS */
const CACHE = `acra-public-${VERSION}`
const allowed = new Set(APP_ASSETS)

self.addEventListener('message', (event) => {
  if (event.data?.type === 'ACRA_DEVICE_SUPPORT') event.ports[0]?.postMessage({ supported: true })
  if (event.data?.type === 'ACRA_ACTIVATE_UPDATE') event.waitUntil(self.skipWaiting())
})

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then(async cache => {
    await cache.addAll(APP_ASSETS)
    await self.skipWaiting()
  }))
})

self.addEventListener('activate', (event) => {
  // Older open tabs can still request their original code and engine files.
  event.waitUntil(self.clients.claim())
})

self.addEventListener('fetch', (event) => {
  const request = event.request
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== self.location.origin || request.headers.has('Authorization')) return
  const engineFile = url.pathname.match(/^\/device-runtime\/([a-f0-9]{16})\/(.+)$/)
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
  } else if (url.pathname === '/device/manifest.json') {
    // Check the current engine online, but preserve the prepared manifest offline.
    event.respondWith((async () => {
      const cache = await caches.open(CACHE)
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), 5000)
      try {
        const response = await fetch(request, { cache: 'no-store', signal: controller.signal })
        if (response.ok) { await cache.put(url.pathname, response.clone()); return response }
      } catch { /* Keep the installed engine usable without a connection. */ }
      finally { clearTimeout(timer) }
      return (await cache.match(url.pathname)) || new Response('Offline manifest unavailable', { status: 503 })
    })())
  } else if (engineFile) {
    event.respondWith((async () => {
      const path = engineFile[2] === 'bridge.py' ? '/device/bridge.py' : `/device-runtime/${engineFile[2]}`
      const saved = await (await caches.open(`acra-engine-${engineFile[1]}`)).match(path)
      return saved || new Response('Offline engine file missing. Prepare Offline mode again.', { status: 503 })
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
  } else if (allowed.has(url.pathname) || url.pathname.startsWith('/assets/')) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE)
      const current = await cache.match(url.pathname)
      if (current) return current
      for (const name of await caches.keys()) {
        if (!name.startsWith('acra-public-') || name === CACHE) continue
        const saved = await (await caches.open(name)).match(url.pathname)
        if (saved) return saved
      }
      return fetch(request)
    })())
  }
})
