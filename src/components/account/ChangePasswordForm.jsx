import React, { useState } from 'react'
import { CheckCircle } from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'
import { Input } from '../ui/Input'
import { Button } from '../ui/Button'
import { PasswordChecklist } from '../ui/PasswordChecklist'
import { passwordError } from '../../lib/passwordRules'

// Change your password while signed in, without a round trip through email.
//
// It asks for the CURRENT password first. Supabase does not require that --
// `updateUser({ password })` will happily change it on the strength of the
// session alone -- but that means anyone who walks up to an unlocked laptop
// owns the account for good. Checking the old password costs one extra field
// and closes that.
//
// The check is a real sign-in attempt with the old password. If it fails,
// Supabase says so and nothing is changed.
export function ChangePasswordForm({ onDone, compact = false }) {
  const { session, login, updatePassword } = useAuth()
  const email = session?.user?.email ?? ''

  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)

  function validate() {
    const e = {}
    if (!current) e.current = 'Enter your current password'
    const pwErr = passwordError(next)
    if (pwErr) e.next = pwErr
    else if (next === current) e.next = 'That is already your password'
    if (confirm !== next) e.confirm = 'Passwords do not match'
    return e
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length) { setErrors(errs); return }
    setErrors({})
    setBusy(true)
    try {
      await login({ email, password: current })
    } catch {
      setErrors({ current: 'That is not your current password' })
      setBusy(false)
      return
    }
    try {
      // Sending the old password too satisfies "Require current password when
      // updating" if that project setting is ever switched on, and is ignored
      // when it is off.
      await updatePassword({ password: next, currentPassword: current })
      setDone(true)
      setCurrent(''); setNext(''); setConfirm('')
      onDone?.()
    } catch (err) {
      setErrors({ next: err?.message || 'Could not change the password' })
    } finally {
      setBusy(false)
    }
  }

  if (done) {
    return (
      <div className="flex items-start gap-3 rounded-lg border border-pass/40 bg-pass/5 p-4">
        <CheckCircle size={18} className="text-pass shrink-0 mt-0.5" aria-hidden="true" />
        <div className="text-sm">
          <p className="text-text-primary font-medium">Password changed</p>
          <p className="text-text-muted mt-1">
            Use the new one next time you sign in. Sessions on your other devices
            stay signed in.
          </p>
          <Button variant="ghost" size="sm" className="mt-2 -ml-2" onClick={() => setDone(false)}>
            Change it again
          </Button>
        </div>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
      <Input
        label="Current password"
        type="password"
        autoComplete="current-password"
        value={current}
        onChange={(e) => setCurrent(e.target.value)}
        error={errors.current}
        placeholder="••••••••"
        required
      />
      <Input
        label="New password"
        type="password"
        autoComplete="new-password"
        value={next}
        onChange={(e) => setNext(e.target.value)}
        error={errors.next}
        placeholder="Min. 8 characters"
        required
      />
      {!compact && <PasswordChecklist value={next} />}
      <Input
        label="Confirm new password"
        type="password"
        autoComplete="new-password"
        value={confirm}
        onChange={(e) => setConfirm(e.target.value)}
        error={errors.confirm}
        placeholder="••••••••"
        required
      />
      {compact && <PasswordChecklist value={next} />}
      <div>
        <Button type="submit" variant="primary" loading={busy} disabled={busy}>
          Change password
        </Button>
      </div>
    </form>
  )
}

export default ChangePasswordForm
