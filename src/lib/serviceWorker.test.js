import { describe, it, expect, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'

function worker() {
  const listeners = {}
  const entries = new Map([['/', new Response('<main>ACRA</main>')], ['/assets/app.js', new Response('cached code')]])
  const cache = { addAll: async () => {}, match: async (key) => entries.get(key)?.clone() }
  const context = {
    URL, Set, Promise, Response, AbortController, setTimeout, clearTimeout,
    VERSION: 'test', APP_ASSETS: ['/', '/assets/app.js'],
    self: { location: { origin: 'https://acra.example' }, skipWaiting: vi.fn(async () => {}), clients: { claim: vi.fn(async () => {}) },
      addEventListener: (type, fn) => { listeners[type] = fn } },
    caches: { open: async () => cache, keys: async () => [], delete: async () => true },
    fetch: async () => { throw new TypeError('Offline') },
  }
  vm.runInNewContext(readFileSync(new URL('../../scripts/service-worker.template.js', import.meta.url), 'utf8'), context)
  function request(path, options = {}) {
    let promise
    listeners.fetch({ request: { url: `https://acra.example${path}`, method: 'GET', mode: 'cors', headers: new Headers(), ...options },
      respondWith: (p) => { promise = p } })
    return promise
  }
  return { request, listeners, context }
}

describe('public offline cache', () => {
  it('activates a completely installed update without closing open tabs', async () => {
    const { listeners, context } = worker()
    let installation
    listeners.install({ waitUntil: promise => { installation = promise } })
    await installation
    expect(context.self.skipWaiting).toHaveBeenCalledOnce()
  })
  it('retains old caches when taking control of open tabs', async () => {
    const { listeners, context } = worker()
    context.caches.keys = async () => ['acra-public-old', 'acra-public-test']
    context.caches.delete = vi.fn()
    let activation
    listeners.activate({ waitUntil: promise => { activation = promise } })
    await activation
    expect(context.self.clients.claim).toHaveBeenCalledOnce()
    expect(context.caches.delete).not.toHaveBeenCalled()
  })
  it('serves an older open tab its cached lazy-loaded assets', async () => {
    const { request, context } = worker()
    context.caches.keys = async () => ['acra-public-old', 'acra-public-test']
    context.caches.open = async name => ({ match: async key => name === 'acra-public-old' && key === '/assets/older.js' ? new Response('older tab code') : undefined })
    expect(await (await request('/assets/older.js')).text()).toBe('older tab code')
  })
  it('keeps a running engine on its own versioned runtime', async () => {
    const { request, context } = worker()
    context.caches.open = async name => ({ match: async key => name === 'acra-engine-0123456789abcdef' && key === '/device-runtime/pyodide.mjs' ? new Response('pinned runtime') : undefined })
    expect(await (await request('/device-runtime/0123456789abcdef/pyodide.mjs')).text()).toBe('pinned runtime')
  })
  it('serves installed app code and a navigation fallback without a network', async () => {
    const { request } = worker()
    expect(await (await request('/assets/app.js')).text()).toBe('cached code')
    expect(await (await request('/dashboard', { mode: 'navigate' })).text()).toContain('ACRA')
  })
  it('never intercepts a processing POST, API JSON, user image or authorization', () => {
    const { request } = worker()
    expect(request('/process', { method: 'POST' })).toBeUndefined()
    expect(request('/jobs')).toBeUndefined()
    expect(request('/static/jobs/private.jpg')).toBeUndefined()
    expect(request('/assets/app.js', { headers: new Headers({ Authorization: 'Bearer test' }) })).toBeUndefined()
  })
})
