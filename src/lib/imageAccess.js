import { supabase, SUPABASE_CONFIGURED } from './supabase'

const API_URL = import.meta.env.VITE_API_URL ?? ''

export function isPrivateImage(url) {
  if (!url || !API_URL) return false
  const base = new URL(API_URL)
  const target = new URL(url, base)
  return target.origin === base.origin && target.pathname.startsWith('/images/')
}

export async function fetchImage(url, options = {}) {
  if (!isPrivateImage(url)) return fetch(url, options)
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
  return fetch(new URL(url, API_URL).href, {
    ...options, headers, cache: 'no-store', credentials: 'omit', redirect: 'error',
  })
}
