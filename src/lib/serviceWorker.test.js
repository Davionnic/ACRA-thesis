import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'

function worker() {
  const listeners = {}
  const entries = new Map([['/', new Response('<main>ACRA</main>')], ['/assets/app.js', new Response('cached code')]])
  const cache = { addAll: async () => {}, match: async (key) => entries.get(key)?.clone() }
  const context = {
    URL, Set, Promise, AbortController, setTimeout, clearTimeout,
    VERSION: 'test', APP_ASSETS: ['/', '/assets/app.js'],
    self: { location: { origin: 'https://acra.example' }, clients: { claim: async () => {} },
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
  return { request }
}

describe('public offline cache', () => {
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
