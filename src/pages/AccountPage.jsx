import React, { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { AlertTriangle } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { useToast } from '../components/ui/Toast'
import { deleteAccount } from '../lib/api'
import { AmbientBackground } from '../components/layout/AppShell'

// The privacy policy promises erasure in writing, so this page has to actually
// deliver it rather than hide the account. The backend deletes the image files
// first, then the rows, then the login.
export default function AccountPage() {
  const { session, logout } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()

  const [confirm, setConfirm] = useState('')
  const [busy, setBusy] = useState(false)
  const email = session?.user?.email ?? ''

  // Typing the word is deliberate friction. A single "Are you sure?" button is
  // too easy to click through for something with no undo.
  const armed = confirm.trim().toUpperCase() === 'DELETE'

  async function handleDelete() {
    if (!armed || busy) return
    setBusy(true)
    try {
      const res = await deleteAccount()
      toast(`Account deleted. ${res?.jobs_removed ?? 0} image job(s) erased.`, 'success')
      await logout()
      navigate('/', { replace: true })
    } catch (err) {
      // Say what actually failed. The backend returns a specific message when
      // the data went but the login did not, and that distinction matters.
      const msg = err?.response?.data?.detail || err?.message || 'Could not delete the account.'
      toast(msg, 'error')
      setBusy(false)
    }
  }

  return (
    <div
      className="min-h-dvh text-text-secondary relative overflow-hidden"
      style={{ background: 'rgb(var(--bg-base))' }}
    >
      <AmbientBackground />
      <div className="relative z-10 mx-auto w-full max-w-2xl px-5 py-10 sm:py-14">
        <Link
          to="/dashboard"
          className="inline-block text-sm text-primary hover:text-primary-hover rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          ← Back to ACRA
        </Link>

        <h1 className="mt-6 font-heading text-3xl font-bold text-text-primary">Your account</h1>
        <p className="mt-2 text-sm text-text-muted">
          Signed in as <strong className="text-text-secondary">{email}</strong>
        </p>

        <section className="mt-10 flex flex-col gap-3">
          <h2 className="font-heading text-xl font-semibold text-text-primary">What we hold</h2>
          <p className="leading-relaxed">
            Your email address, and any images still inside their 24-hour window.
            Everything older has already been deleted automatically. Details are in the{' '}
            <Link to="/privacy" className="text-primary hover:text-primary-hover underline underline-offset-2">
              Privacy Policy
            </Link>.
          </p>
        </section>

        <section className="mt-10 rounded-lg border border-fail/40 bg-fail/5 p-5 flex flex-col gap-3">
          <h2 className="font-heading text-xl font-semibold text-text-primary flex items-center gap-2">
            <AlertTriangle size={18} className="text-fail" aria-hidden="true" />
            Delete this account
          </h2>
          <p className="leading-relaxed text-sm">
            This erases your uploaded and processed images, your history, and the
            login itself. The files are removed from storage, not just hidden.
            <strong className="text-text-primary"> This cannot be undone.</strong>
          </p>

          <label htmlFor="confirm-delete" className="text-sm mt-1">
            Type <code className="font-mono text-text-primary">DELETE</code> to confirm:
          </label>
          <Input
            id="confirm-delete"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            placeholder="DELETE"
            autoComplete="off"
          />

          <div>
            <Button
              variant="danger"
              onClick={handleDelete}
              disabled={!armed || busy}
              loading={busy}
            >
              {busy ? 'Deleting…' : 'Permanently delete my account'}
            </Button>
          </div>
        </section>
      </div>
    </div>
  )
}
