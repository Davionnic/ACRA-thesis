import { beforeEach, describe, expect, it, vi } from 'vitest'

const session = vi.hoisted(() => vi.fn())
vi.mock('./supabase', () => ({ SUPABASE_CONFIGURED: true, supabase: { auth: { getSession: session } } }))

describe('private result images', () => {
  beforeEach(() => {
    vi.resetModules()
    vi.clearAllMocks()
    vi.stubEnv('VITE_API_URL', 'https://api.acra.test')
    vi.stubGlobal('fetch', vi.fn(async () => new Response('image')))
    session.mockResolvedValue({ data: { session: { access_token: 'owner-session' } } })
  })

  it('authenticates relative result URLs only on the configured backend', async () => {
    const { fetchImage } = await import('./imageAccess')
    await fetchImage('/images/jobs/abc/original.jpg')
    const [url, options] = fetch.mock.calls[0]
    expect(url).toBe('https://api.acra.test/images/jobs/abc/original.jpg')
    expect(options.headers.get('Authorization')).toBe('Bearer owner-session')
    expect(options.cache).toBe('no-store')
    expect(options.redirect).toBe('error')
  })

  it('does not attach a session to unrelated origins or ordinary assets', async () => {
    const { fetchImage } = await import('./imageAccess')
    await fetchImage('https://other.test/images/jobs/abc/original.jpg')
    await fetchImage('/demo.jpg')
    expect(session).not.toHaveBeenCalled()
    expect(fetch.mock.calls.every(([, options]) => !options.headers)).toBe(true)
  })

  it('refuses a protected image without a session', async () => {
    session.mockResolvedValue({ data: { session: null } })
    const { fetchImage } = await import('./imageAccess')
    await expect(fetchImage('/images/jobs/abc/original.jpg')).rejects.toThrow('Sign in again')
    expect(fetch).not.toHaveBeenCalled()
  })

  it('passes device blob images through without cloud authentication', async () => {
    const { fetchImage } = await import('./imageAccess')
    await fetchImage('blob:https://acra.test/local-result')
    expect(session).not.toHaveBeenCalled()
    expect(fetch).toHaveBeenCalledWith('blob:https://acra.test/local-result', {})
  })
})
