import { useSeo } from '../hooks/useSeo'
import React, { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { MailCheck } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { Input } from '../components/ui/Input'
import { Button } from '../components/ui/Button'
import { useToast } from '../components/ui/Toast'
import { describeAuthError } from '../lib/authErrors'

// Step 1 of password recovery: ask Supabase to email a one-time link.
// Step 2 lives in ResetPasswordPage, which the link opens.
export default function ForgotPasswordPage() {
  useSeo({title: 'Reset your password', path: '/forgot-password', noindex: true, bare: false})
  const { requestPasswordReset } = useAuth()
  const toast = useToast()

  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)
  // Supabase enforces 60 seconds between recovery emails for the same address,
  // and the built-in email service allows only 2 per HOUR across the whole
  // project. Every rejected click still counts as an attempt, so hold the
  // button down here instead of letting people spend the quota on 429s.
  const [cooldown, setCooldown] = useState(0)

  useEffect(() => {
    if (cooldown <= 0) return
    const t = setTimeout(() => setCooldown((s) => s - 1), 1000)
    return () => clearTimeout(t)
  }, [cooldown])

  async function handleSubmit(e) {
    e.preventDefault()
    if (cooldown > 0) return
    if (!email) return setError('Email is required')
    if (!/\S+@\S+\.\S+/.test(email)) return setError('Enter a valid email address')
    setError('')
    setLoading(true)
    setCooldown(60)
    try {
      await requestPasswordReset({ email })
      // Always show the same confirmation, even for an address with no account.
      // Saying "no such user" would let anyone test which emails are registered.
      setSent(true)
    } catch (err) {
      const { message } = describeAuthError(err)
      // Rate limiting is the one case worth surfacing -- silence there just
      // looks like the button is broken.
      if (message.toLowerCase().includes('too many')) toast(message, 'error')
      else setSent(true)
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
            {sent ? (
              <div className="flex flex-col items-center text-center gap-3">
                <MailCheck size={40} className="text-link" aria-hidden="true" />
                <h2 className="font-heading font-semibold text-xl text-text-primary">
                  Check your email
                </h2>
                <p className="text-sm text-text-muted">
                  If an account exists for <strong className="text-text-primary">{email}</strong>,
                  we&apos;ve sent a link to reset your password. It expires in one hour.
                </p>
                <p className="text-xs text-text-muted">
                  Nothing after a few minutes? Check your spam folder.
                </p>
                <Link to="/" className="mt-2">
                  <Button variant="secondary">Back to sign in</Button>
                </Link>
              </div>
            ) : (
              <>
                <h2 className="font-heading font-semibold text-xl text-text-primary mb-2">
                  Reset your password
                </h2>
                <p className="text-sm text-text-muted mb-6">
                  Enter the email you registered with and we&apos;ll send you a link to set a
                  new password.
                </p>

                <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
                  <Input
                    label="Email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => { setEmail(e.target.value); setError('') }}
                    error={error}
                    placeholder="you@example.com"
                    required
                  />
                  <Button
                    type="submit"
                    variant="primary"
                    fullWidth
                    loading={loading}
                    disabled={loading || cooldown > 0}
                  >
                    {loading
                      ? 'Sending…'
                      : cooldown > 0
                        ? `Wait ${cooldown}s`
                        : 'Send reset link'}
                  </Button>
                </form>

                <p className="text-sm text-center text-text-muted mt-6">
                  Remembered it?{' '}
                  <Link to="/" className="text-link hover:text-link transition-colors">
                    Sign in
                  </Link>
                </p>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
