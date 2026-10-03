import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { SiteFooter } from '../components/layout/SiteFooter'
import { useAuth } from '../hooks/useAuth'
import { useSeo } from '../hooks/useSeo'
import { Input } from '../components/ui/Input'
import { Button } from '../components/ui/Button'
import { useToast } from '../components/ui/Toast'
import { CheckCircle } from 'lucide-react'
import { describeAuthError } from '../lib/authErrors'
import { PasswordChecklist } from '../components/ui/PasswordChecklist'
import { passwordError } from '../lib/passwordRules'

export default function RegisterPage() {
  // noindex: a sign-up form has nothing for a searcher to read, and Google
  // treats thin pages like this as a quality signal against the whole site.
  // `follow` stays on so the links out of it still count.
  useSeo({
    title: 'Create an account',
    description: 'Create a free ACRA account to correct red-green colour conflicts in your images.',
    path: '/register',
    noindex: true,
  })

  const { register } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [agreed, setAgreed] = useState(false)

  function validate() {
    const e = {}
    if (!email) e.email = 'Email is required'
    else if (!/\S+@\S+\.\S+/.test(email)) e.email = 'Enter a valid email address'
    const pwErr = passwordError(password)
    if (pwErr) e.password = pwErr
    if (!confirm) e.confirm = 'Please confirm your password'
    else if (confirm !== password) e.confirm = 'Passwords do not match'
    // Consent is recorded by refusing to proceed without it -- an unticked box
    // that still lets you sign up is not consent, it is decoration.
    if (!agreed) e.agreed = 'Please accept the Terms and Privacy Policy to continue'
    return e
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length) { setErrors(errs); return }
    setErrors({})
    setLoading(true)
    try {
      const body = await register({ email, password })
      // With email confirmation off, the signup endpoint hands back a real
      // session and useAuth has already signed the person in. Showing them
      // "check your email" would strand them waiting for a mail that is never
      // sent, so go straight to the dashboard instead.
      if (body?.access_token) {
        navigate('/dashboard', { replace: true })
        return
      }
      setSuccess(true)
    } catch (err) {
      const { field, message } = describeAuthError(err)
      if (field) setErrors({ [field]: message })
      else toast(message, 'error')
    } finally {
      setLoading(false)
    }
  }

  if (success) {
    return (
      <div
        className="min-h-dvh flex items-center justify-center p-4 relative overflow-hidden"
        style={{ background: 'rgb(var(--bg-base))' }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background: 'radial-gradient(ellipse 60% 50% at 50% 0%, rgba(6,148,185,0.10) 0%, transparent 70%)',
          }}
        />
        <div className="w-full max-w-md relative">
          <div className="text-center mb-8 flex flex-col items-center gap-2">
            <div aria-hidden="true" className="flex items-center gap-1.5 mb-2">
              <span className="w-3 h-3 rounded-full" style={{ background: 'rgba(249,115,22,0.85)', filter: 'blur(0.5px)' }} />
              <span className="w-3.5 h-3.5 rounded-full" style={{ background: 'rgba(6,148,185,0.9)' }} />
              <span className="w-3 h-3 rounded-full" style={{ background: 'rgba(245,158,11,0.85)', filter: 'blur(0.5px)' }} />
            </div>
            <h1 className="brand-logotype text-3xl text-text-primary">ACRA</h1>
          </div>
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
            <div className="p-8 flex flex-col items-center gap-4 text-center">
              <CheckCircle size={48} className="text-pass" aria-hidden="true" />
              <h2 className="font-heading font-semibold text-xl text-text-primary">Check your email</h2>
              <p className="text-text-secondary text-sm leading-relaxed">
                We sent a verification link to <strong className="text-text-primary">{email}</strong>.
                Click the link to activate your account, then sign in.
              </p>
              <Button variant="secondary" onClick={() => navigate('/')} className="mt-2">
                Back to sign in
              </Button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div
      className="min-h-dvh flex items-center justify-center p-4 relative overflow-hidden"
      style={{ background: 'rgb(var(--bg-base))' }}
    >
      {/* Ambient glow - decorative only */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background: 'radial-gradient(ellipse 60% 50% at 50% 0%, rgba(6,148,185,0.10) 0%, transparent 70%)',
        }}
      />

      <div className="w-full max-w-md relative">
        {/* Brand mark */}
        <div className="text-center mb-8 flex flex-col items-center gap-2">
          <div aria-hidden="true" className="flex items-center gap-1.5 mb-2">
            <span className="w-3 h-3 rounded-full" style={{ background: 'rgba(249,115,22,0.85)', filter: 'blur(0.5px)' }} />
            <span className="w-3.5 h-3.5 rounded-full" style={{ background: 'rgba(6,148,185,0.9)' }} />
            <span className="w-3 h-3 rounded-full" style={{ background: 'rgba(245,158,11,0.85)', filter: 'blur(0.5px)' }} />
          </div>
          <h1 className="brand-logotype text-3xl text-text-primary">ACRA</h1>
          <p className="text-text-muted text-sm">Color accessibility for everyone.</p>
        </div>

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
          <h2 className="font-heading font-semibold text-xl text-text-primary mb-6">Create account</h2>

          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
            <Input
              label="Email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onBlur={() => {
                if (!email) setErrors((p) => ({ ...p, email: 'Email is required' }))
                else if (!/\S+@\S+\.\S+/.test(email)) setErrors((p) => ({ ...p, email: 'Enter a valid email' }))
                else setErrors((p) => { const n = { ...p }; delete n.email; return n })
              }}
              error={errors.email}
              placeholder="you@example.com"
              required
            />
            <Input
              label="Password"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onBlur={() => {
                if (!password) setErrors((p) => ({ ...p, password: 'Password is required' }))
                else if (passwordError(password)) setErrors((p) => ({ ...p, password: passwordError(password) }))
                else setErrors((p) => { const n = { ...p }; delete n.password; return n })
              }}
              error={errors.password}
              placeholder="Min. 8 characters"
              required
            />
            <PasswordChecklist value={password} />
            <Input
              label="Confirm password"
              type="password"
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              onBlur={() => {
                if (confirm !== password) setErrors((p) => ({ ...p, confirm: 'Passwords do not match' }))
                else setErrors((p) => { const n = { ...p }; delete n.confirm; return n })
              }}
              error={errors.confirm}
              placeholder="••••••••"
              required
            />
            <div className="flex flex-col gap-1">
              <label className="flex items-start gap-2.5 text-sm text-text-secondary cursor-pointer">
                <input
                  type="checkbox"
                  checked={agreed}
                  onChange={(e) => {
                    setAgreed(e.target.checked)
                    if (e.target.checked) setErrors((p) => { const n = { ...p }; delete n.agreed; return n })
                  }}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-[rgb(var(--primary))] focus-visible:ring-2 focus-visible:ring-primary"
                  aria-describedby={errors.agreed ? 'agree-err' : undefined}
                />
                <span>
                  I agree to the{' '}
                  <Link to="/terms" className="text-link hover:opacity-80 underline underline-offset-2">Terms of Use</Link>
                  {' '}and the{' '}
                  <Link to="/privacy" className="text-link hover:opacity-80 underline underline-offset-2">Privacy Policy</Link>,
                  and I understand ACRA is not a medical device.
                </span>
              </label>
              {errors.agreed && <p id="agree-err" className="text-xs text-fail ml-6">{errors.agreed}</p>}
            </div>

            <Button type="submit" variant="primary" fullWidth loading={loading} disabled={loading}>
              {loading ? 'Creating account…' : 'Create account'}
            </Button>
          </form>

          <p className="text-sm text-center text-text-muted mt-6">
            Already have an account?{' '}
            <Link to="/" className="text-link hover:opacity-80 transition-colors">
              Sign in
            </Link>
          </p>
          </div>{/* end p-8 */}
        </div>{/* end glass card */}
        <SiteFooter />
      </div>{/* end max-w-md */}
    </div>
  )
}
