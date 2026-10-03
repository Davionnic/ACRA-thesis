import { useState, useEffect, useCallback } from 'react'
import { supabase, SUPABASE_CONFIGURED, SUPABASE_URL, SUPABASE_ANON_KEY } from '../lib/supabase'

// ---------------------------------------------------------------------------
// Mock auth - localStorage, no external services required
// ---------------------------------------------------------------------------
const MOCK_USERS_KEY   = 'acra_mock_users'
const MOCK_SESSION_KEY = 'acra_mock_session'

function getMockUsers()       { try { return JSON.parse(localStorage.getItem(MOCK_USERS_KEY)   ?? '{}')   } catch { return {} }   }
function saveMockUsers(u)     { localStorage.setItem(MOCK_USERS_KEY,   JSON.stringify(u)) }
function getMockSession()     { try { return JSON.parse(localStorage.getItem(MOCK_SESSION_KEY) ?? 'null') } catch { return null }  }
function saveMockSession(s)   { localStorage.setItem(MOCK_SESSION_KEY, JSON.stringify(s)) }

function makeMockSession(email) {
  return { access_token: 'mock-token-' + Date.now(), user: { id: 'mock-' + email, email } }
}

function useMockAuth() {
  const [session, setSession] = useState(() => getMockSession())
  const [loading]             = useState(false)

  const login = useCallback(async ({ email, password }) => {
    const users = getMockUsers()
    if (!users[email] || users[email] !== password) throw new Error('Invalid email or password')
    const s = makeMockSession(email)
    saveMockSession(s); setSession(s)
    return s
  }, [])

  const loginWithGoogle = useCallback(async () => {
    const email = 'google-user@example.com'
    const users = getMockUsers()
    if (!users[email]) { users[email] = 'google'; saveMockUsers(users) }
    const s = makeMockSession(email)
    saveMockSession(s); setSession(s)
  }, [])

  const register = useCallback(async ({ email, password }) => {
    const users = getMockUsers()
    if (users[email]) throw new Error('User already registered')
    users[email] = password; saveMockUsers(users)
    return { user: { email } }
  }, [])

  const logout = useCallback(async () => { saveMockSession(null); setSession(null) }, [])

  // Mock mode has no email, so these just succeed loudly enough to be testable.
  const resendConfirmation = useCallback(async () => {}, [])
  const requestPasswordReset = useCallback(async ({ email }) => {
    if (!getMockUsers()[email]) throw new Error('User not found')
  }, [])
  const updatePassword = useCallback(async ({ password }) => {
    const s = getMockSession()
    if (!s) throw new Error('Not signed in')
    const users = getMockUsers()
    users[s.user.email] = password
    saveMockUsers(users)
  }, [])

  // Mock auth has no server to remember anything, so the walkthrough's own
  // localStorage flag is the only record. Resolving keeps the shape identical
  // to the real hook, which is what lets HowTo call it without branching.
  const markOnboarded = useCallback(async () => {}, [])

  return { session, loading, login, loginWithGoogle, register, logout,
           resendConfirmation, requestPasswordReset, updatePassword, markOnboarded }
}

// ---------------------------------------------------------------------------
// Real Supabase auth
// ---------------------------------------------------------------------------
function useSupabaseAuth() {
  const [session, setSession] = useState(undefined)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Skip if Supabase is not configured - prevents network errors in dev
    if (!SUPABASE_CONFIGURED) { setLoading(false); return }

    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      setLoading(false)
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
    })
    return () => subscription.unsubscribe()
  }, [])

  const login = useCallback(async ({ email, password }) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw error
    return data
  }, [])

  const loginWithGoogle = useCallback(async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options:  { redirectTo: `${window.location.origin}/dashboard` },
    })
    if (error) throw error
  }, [])

  // Sign up, and tell the user when the address is already taken.
  //
  // This does NOT use supabase.auth.signUp, and that is deliberate. Supabase
  // never errors on a duplicate email -- it returns a normal-looking success
  // whose `identities` array is EMPTY, on purpose, so an attacker cannot use
  // sign-up as a tool for testing which addresses have accounts.
  //
  // The catch: auth-js 2.106.0 throws that array away before we can see it.
  // GoTrue returns the user object at the TOP LEVEL of the response body when
  // there is no session (which is always, with email confirmation on), but
  // _sessionResponse() in the library reads `data.user` and falls back to
  // null. Measured: a brand-new address and an already-registered one both
  // come back from signUp() as { user: null, session: null }, identical, while
  // the raw endpoint plainly distinguishes them. So the one plain fetch below
  // is the only way to see the answer the server is already sending.
  //
  // Trade-off, deliberately taken: telling the user costs the enumeration
  // protection Supabase was buying. Accepted because a person who cannot tell
  // why sign-up did nothing simply leaves. Supabase still emails the real
  // account holder that someone tried to sign up with their address.
  // redirect_to is a QUERY parameter on this endpoint, not a body field. That
  // is how auth-js sends it too: the `emailRedirectTo` option ends up in the
  // query string, never in the JSON. Without it GoTrue falls back to the
  // project's Site URL, so the link in the email points wherever the Supabase
  // dashboard happens to point, which on a new project is still
  // http://localhost:3000. Sending it means the link follows the site the
  // person actually signed up on. The value must also be listed under
  // Authentication -> URL Configuration -> Redirect URLs, or GoTrue ignores
  // it and silently uses the Site URL again.
  const register = useCallback(async ({ email, password }) => {
    const redirectTo = encodeURIComponent(`${window.location.origin}/dashboard`)
    const res = await fetch(`${SUPABASE_URL}/auth/v1/signup?redirect_to=${redirectTo}`, {
      method: 'POST',
      headers: { apikey: SUPABASE_ANON_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    })
    const body = await res.json().catch(() => ({}))
    if (!res.ok) {
      throw Object.assign(
        new Error(body.msg || body.error_description || body.message || 'Sign-up failed'),
        { status: res.status },
      )
    }
    if (Array.isArray(body.identities) && body.identities.length === 0) {
      throw new Error('User already registered')
    }
    // If email confirmation is ever switched off, this endpoint returns a real
    // session instead of a user. Hand it to the client so the person is signed
    // in rather than stranded on a "check your email" screen with no email.
    if (body.access_token) {
      await supabase.auth.setSession({
        access_token: body.access_token,
        refresh_token: body.refresh_token,
      })
    }
    return body
  }, [])

  const logout = useCallback(async () => { await supabase.auth.signOut() }, [])

  // Re-send the "confirm your email" link. Without this, anyone who loses the
  // first email is locked out permanently -- there was no way back into the
  // account at all.
  // Same redirect as register(), or the re-sent link lands somewhere else than
  // the first one did.
  const resendConfirmation = useCallback(async ({ email }) => {
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email,
      options: { emailRedirectTo: `${window.location.origin}/dashboard` },
    })
    if (error) throw error
  }, [])

  // Sends a recovery link. redirectTo must be listed in Supabase's
  // Authentication -> URL Configuration -> Redirect URLs, or the link in the
  // email bounces the user to the site root with no session and no explanation.
  const requestPasswordReset = useCallback(async ({ email }) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    })
    if (error) throw error
  }, [])

  // Works both for the recovery link (Supabase puts a temporary session in the
  // URL fragment, which supabase-js picks up automatically) and for a normal
  // signed-in user changing their password from account settings.
  // `currentPassword` is only used when the project has "Require current
  // password when updating" switched on. Supabase then rejects a bare
  // updateUser({ password }) -- the old password has to travel with it as
  // `current_password`. Sending it when the setting is off is harmless, so
  // passing it always means the toggle can be flipped without a code change.
  //
  // The recovery flow (the link from a forgot-password email) has no current
  // password to send, by definition, and calls this without one.
  const updatePassword = useCallback(async ({ password, currentPassword }) => {
    const attrs = { password }
    if (currentPassword) attrs.current_password = currentPassword
    const { error } = await supabase.auth.updateUser(attrs)
    if (error) throw error
  }, [])

  // Writes `onboarded_at` into the user's own metadata, so the walkthrough
  // stops reappearing when the same person signs in on a second device.
  // localStorage alone cannot do that: it is per browser.
  //
  // The error is deliberately swallowed. Failing to record that someone saw a
  // tutorial is not worth an error message, and the localStorage flag in
  // HowTo.jsx still covers this browser.
  const markOnboarded = useCallback(async () => {
    try {
      await supabase.auth.updateUser({ data: { onboarded_at: new Date().toISOString() } })
    } catch { /* non-fatal, see above */ }
  }, [])

  return { session, loading, login, loginWithGoogle, register, logout,
           resendConfirmation, requestPasswordReset, updatePassword, markOnboarded }
}

// ---------------------------------------------------------------------------
// Export whichever implementation is active - determined once at module load
// so the hook identity is stable across renders (no conditional hook calls)
// ---------------------------------------------------------------------------
export function useAuth() {
  const mock = useMockAuth()
  const real = useSupabaseAuth()
  // SUPABASE_CONFIGURED is a module-level constant - safe to branch here
  return SUPABASE_CONFIGURED ? real : mock
}
