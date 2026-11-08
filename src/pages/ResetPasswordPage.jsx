import { useSeo } from '../hooks/useSeo'
import React, { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth'
import { Input } from '../components/ui/Input'
import { Button } from '../components/ui/Button'
import { useToast } from '../components/ui/Toast'
import { describeAuthError } from '../lib/authErrors'
import { PasswordChecklist } from '../components/ui/PasswordChecklist'
import { passwordError } from '../lib/passwordRules'
import { supabase, SUPABASE_CONFIGURED } from '../lib/supabase'

// Step 2 of password recovery. The email link lands here carrying a short-lived
// recovery session in the URL fragment (#access_token=...). supabase-js reads
// that fragment on load and signs the user in just long enough to call
// updateUser({ password }). If the user opens this page directly there is no
// such session, so the form is refused rather than failing confusingly on submit.
export default function ResetPasswordPage() {
  useSeo({title: 'Set a new password', path: '/reset-password', noindex: true, bare: false})
  const { updatePassword } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()

  const [ready, setReady] = useState(false)   // recovery session present?
  const [checking, setChecking] = useState(true)
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!SUPABASE_CONFIGURED) { setReady(true); setChecking(false); return }
    let alive = true

    // The fragment is parsed asynchronously, so a session may not exist on the
    // first tick. Listen for PASSWORD_RECOVERY as well as checking directly.
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (!alive) return
      if (event === 'PASSWORD_RECOVERY' || session) { setReady(true); setChecking(false) }
    })
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!alive) return
      if (session) setReady(true)
      setChecking(false)
    })

    return () => { alive = false; subscription.unsubscribe() }
  }, [])

  function validate() {
    const e = {}
    if (!password) e.password = 'Password is required'
    else {
      // Same rule set as sign-up and account settings. This page used to carry
      // its own bare 8-character check, which let people set a password here
      // that the sign-up form would have rejected.
      const pwErr = passwordError(password)
      if (pwErr) e.password = pwErr
    }
    if (confirm !== password) e.confirm = 'Passwords do not match'
    return e
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length) { setErrors(errs); return }
    setErrors({})
    setLoading(true)
    try {
      await updatePassword({ password })
      toast('Password updated. You can sign in now.', 'success')
      navigate('/', { replace: true })
    } catch (err) {
      const { field, message } = describeAuthError(err)
      if (field) setErrors({ [field]: message })
      else toast(message, 'error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-dvh flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <div
          className="rounded-xl shadow-card overflow-hidden"
          style={{
            background: 'var(--auth-card-bg)',
            border: '1px solid var(--auth-card-border)',
            backdropFilter: 'blur(12px)',
            WebkitBackdropFilter: 'blur(12px)',
          }}
        >
          <div className="spectrum-line" aria-hidden="true" />
          <div className="p-8">
            <h2 className="font-heading font-semibold text-xl text-text-primary mb-2">
              Set a new password
            </h2>

            {checking ? (
              <p className="text-sm text-text-muted">Checking your reset link…</p>
            ) : !ready ? (
              <>
                <p className="text-sm text-text-muted mb-6">
                  This reset link is invalid or has expired. Reset links last one hour and
                  can only be used once.
                </p>
                <Link to="/forgot-password">
                  <Button variant="primary" fullWidth>Request a new link</Button>
                </Link>
              </>
            ) : (
              <>
                <p className="text-sm text-text-muted mb-6">
                  Choose a password you haven&apos;t used here before.
                </p>
                <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
                  <Input
                    label="New password"
                    type="password"
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => { setPassword(e.target.value); setErrors({}) }}
                    error={errors.password}
                    placeholder="Min. 8 characters"
                    required
                  />
                  <PasswordChecklist value={password} />
                  <Input
                    label="Confirm new password"
                    type="password"
                    autoComplete="new-password"
                    value={confirm}
                    onChange={(e) => { setConfirm(e.target.value); setErrors({}) }}
                    error={errors.confirm}
                    placeholder="••••••••"
                    required
                  />
                  <Button type="submit" variant="primary" fullWidth loading={loading} disabled={loading}>
                    {loading ? 'Saving…' : 'Update password'}
                  </Button>
                </form>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
