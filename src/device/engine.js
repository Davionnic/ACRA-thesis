import { supabase } from '../lib/supabase'

export async function getManifest() {
  const response = await fetch('/device/manifest.json')
  if (!response.ok) throw new Error('The offline engine could not be loaded. Reconnect and refresh ACRA.')
  return response.json()
}

export async function engineReady(manifest) {
  const cache = await caches.open(`acra-engine-${manifest.version}`)
  const ready = await cache.match('/__device_ready__')
  if (!ready || !await cache.match('/__device_model__')) return false
  for (const file of manifest.files) if (!await cache.match(file.path)) return false
  return true
}

async function download(url, expected, cache, key, signal, onBytes, headers = {}) {
  const response = await fetch(url, { headers, signal, cache: 'no-store' })
  if (response.status === 401) throw new Error('Sign in online once to prepare this device, then return to This device.')
  if (!response.ok) throw new Error('The offline download was interrupted. Reconnect and try again.')
  const reader = response.body.getReader()
  const chunks = []
  let length = 0
  let chunk = await reader.read()
  while (!chunk.done) {
    const value = chunk.value
    chunks.push(value)
    length += value.length
    if (length > expected.bytes) { await reader.cancel(); throw new Error('The offline download has an unexpected size.') }
    onBytes(value.length)
    chunk = await reader.read()
  }
  const bytes = new Uint8Array(length)
  let offset = 0
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length }
  const sha = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), x => x.toString(16).padStart(2, '0')).join('')
  if (length !== expected.bytes || sha !== expected.sha256) throw new Error('The offline file check failed. Try the download again.')
  await cache.put(key, new Response(bytes, { headers: { 'Content-Type': response.headers.get('Content-Type') || 'application/octet-stream' } }))
}

export async function prepareEngine(manifest, signal, onProgress) {
  if (!('serviceWorker' in navigator)) throw new Error('This browser cannot prepare offline use.')
  await navigator.serviceWorker.register('/sw.js')
  const registration = await navigator.serviceWorker.ready
  await new Promise((resolve, reject) => {
    const channel = new MessageChannel()
    const timer = setTimeout(() => {
      channel.port1.close()
      reject(new Error('Close all ACRA tabs, reopen this page online, and prepare offline use again to finish the site update.'))
    }, 3000)
    channel.port1.onmessage = event => {
      clearTimeout(timer); channel.port1.close()
      if (event.data?.supported) resolve()
      else reject(new Error('Reopen ACRA online to finish the site update.'))
    }
    registration.active.postMessage({ type: 'ACRA_DEVICE_SUPPORT' }, [channel.port2])
  })
  const { data } = await supabase.auth.getSession()
  const token = data.session?.access_token
  if (!token) throw new Error('Sign in online once to prepare this device, then return to This device.')
  const cache = await caches.open(`acra-engine-${manifest.version}`)
  await cache.delete('/__device_ready__')
  const total = manifest.files.reduce((sum, file) => sum + file.bytes, manifest.model.bytes)
  const estimate = await navigator.storage?.estimate?.()
  if (estimate?.quota && estimate.quota - estimate.usage < total * 1.5) throw new Error('Free some device storage before downloading the offline engine.')
  let received = 0
  const update = bytes => { received += bytes; onProgress(Math.min(99, Math.round(received / total * 100))) }
  for (const file of manifest.files) {
    if (signal.aborted) throw new DOMException('Download cancelled', 'AbortError')
    if (await cache.match(file.path)) { update(file.bytes); continue }
    await download(file.path, file, cache, file.path, signal, update)
  }
  if (await cache.match('/__device_model__')) update(manifest.model.bytes)
  else await download(`${import.meta.env.VITE_API_URL}/device-engine`, manifest.model, cache, '/__device_model__', signal, update, { Authorization: `Bearer ${token}` })
  if (signal.aborted) throw new DOMException('Download cancelled', 'AbortError')
  await cache.put('/__device_ready__', new Response(manifest.version))
  for (const name of await caches.keys()) {
    if (name.startsWith('acra-engine-') && name !== `acra-engine-${manifest.version}`) await caches.delete(name)
  }
  await navigator.storage?.persist?.()
  onProgress(100)
}

export async function removeEngine() {
  for (const name of await caches.keys()) if (name.startsWith('acra-engine-')) await caches.delete(name)
}
