import { supabase, SUPABASE_CONFIGURED, SUPABASE_URL } from './supabase'

const API_URL = import.meta.env.VITE_API_URL ?? ''

function privateImageUrl(url) {
  if (!url || !API_URL) return null
  let base
  try {
    const pageBase = typeof window !== 'undefined' ? window.location.href : undefined
    base = pageBase ? new URL(API_URL, pageBase) : new URL(API_URL)
  } catch {
    return null
  }
  const target = new URL(url, base)
  if (target.origin === base.origin && target.pathname.startsWith('/images/')) return target.href
  if (target.origin === base.origin && target.pathname.startsWith('/static/')) {
    return new URL(target.pathname.replace('/static/', '/images/'), base).href
  }
  if (SUPABASE_URL && target.origin === new URL(SUPABASE_URL).origin) {
    const match = target.pathname.match(/^\/storage\/v1\/object\/public\/acra-images\/((?:jobs|test-runs)\/[^/]+\/(?:original|corrected|thumb)\.jpg)$/)
    if (match) return new URL('/images/'+match[1], base).href
  }
  return null
}

export function isPrivateImage(url) {
  return Boolean(privateImageUrl(url))
}

export async function fetchImage(url, options = {}) {
  const target = privateImageUrl(url)
  if (!target) return fetch(url, options)
  const headers = new Headers(options.headers)
  let token
  if (SUPABASE_CONFIGURED) {
    const { data: { session } } = await supabase.auth.getSession()
    token = session?.access_token
  } else {
    try { token = JSON.parse(localStorage.getItem('acra_mock_session'))?.access_token } catch { /* No valid local session. */ }
  }
  if (!token) throw new Error('Sign in again to view this image.')
  headers.set('Authorization', `Bearer ${token}`)
  return fetch(target, {
    ...options, headers, cache: 'no-store', credentials: 'omit', redirect: 'error',
  })
}
