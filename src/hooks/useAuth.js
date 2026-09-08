import { useState, useEffect, useCallback } from 'react'
import { supabase, SUPABASE_CONFIGURED } from '../lib/supabase'

// ---------------------------------------------------------------------------
// Mock auth — localStorage, no external services required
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

  return { session, loading, login, loginWithGoogle, register, logout,
           resendConfirmation, requestPasswordReset, updatePassword }
}

// ---------------------------------------------------------------------------
// Real Supabase auth
// ---------------------------------------------------------------------------
function useSupabaseAuth() {
  const [session, setSession] = useState(undefined)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Skip if Supabase is not configured — prevents network errors in dev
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

  const register = useCallback(async ({ email, password }) => {
    const { data, error } = await supabase.auth.signUp({ email, password })
    if (error) throw error
    // Supabase does NOT error when the email is already registered -- it
    // returns a normal-looking success with an EMPTY `identities` array, on
    // purpose, so an attacker cannot use sign-up to test which addresses have
    // accounts. That is why a duplicate sign-up used to just sit there looking
    // like it worked. Detect the empty array and say so.
    //
    // Trade-off, deliberately taken: telling the user costs the enumeration
    // protection Supabase was buying. Accepted because a person who cannot
    // tell why sign-up did nothing simply leaves. Supabase still emails the
    // real account holder that someone tried to sign up with their address.
    if (data?.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      throw new Error('User already registered')
    }
    return data
  }, [])

  const logout = useCallback(async () => { await supabase.auth.signOut() }, [])

  // Re-send the "confirm your email" link. Without this, anyone who loses the
  // first email is locked out permanently -- there was no way back into the
  // account at all.
  const resendConfirmation = useCallback(async ({ email }) => {
    const { error } = await supabase.auth.resend({ type: 'signup', email })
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

  return { session, loading, login, loginWithGoogle, register, logout,
           resendConfirmation, requestPasswordReset, updatePassword }
}

// ---------------------------------------------------------------------------
// Export whichever implementation is active — determined once at module load
// so the hook identity is stable across renders (no conditional hook calls)
// ---------------------------------------------------------------------------
export function useAuth() {
  const mock = useMockAuth()
  const real = useSupabaseAuth()
  // SUPABASE_CONFIGURED is a module-level constant — safe to branch here
  return SUPABASE_CONFIGURED ? real : mock
}
