import { useSeo } from '../hooks/useSeo'
import React, { useEffect, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { AlertTriangle, Image as ImageIcon, KeyRound, Mail, Trash2 } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { useTheme } from '../hooks/useTheme'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Skeleton } from '../components/ui/Skeleton'
import { useToast } from '../components/ui/Toast'
import { ChangePasswordForm } from '../components/account/ChangePasswordForm'
import { deleteAccount, deleteJob, getJobs } from '../lib/api'
import { AmbientBackground } from '../components/layout/AppShell'
import { SiteFooter } from '../components/layout/SiteFooter'
import { OfflineSettings } from '../components/account/OfflineSettings'
import { useProcessingMode } from '../device/mode'

// The phrase you have to type to arm deletion. Long enough that it cannot be
// hit by accident, and it says what you are agreeing to rather than being a
// magic word -- "DELETE" is something you copy without reading.
const CONSENT = 'I consent to delete my account'

function Section({ icon: Icon, title, sub, children, danger = false }) {
  return (
    <section
      className={
        'rounded-xl border p-6 flex flex-col gap-4 ' +
        (danger
          ? 'border-fail/40 bg-fail/5'
          : 'border-border-default bg-bg-surface/60 backdrop-blur-sm')
      }
    >
      <div>
        <h2 className="font-heading text-lg font-semibold text-text-primary flex items-center gap-2">
          <Icon size={18} className={danger ? 'text-fail' : 'text-link'} aria-hidden="true" />
          {title}
        </h2>
        {sub && <p className="text-sm text-text-muted mt-1.5">{sub}</p>}
      </div>
      {children}
    </section>
  )
}

export default function AccountPage() {
  useSeo({title: 'ACRA | Color Accessibility', path: '/account', noindex: true, bare: true})
  const mode = useProcessingMode()
  const { session, logout } = useAuth()
  const { theme, setTheme } = useTheme()
  const navigate = useNavigate()
  const toast = useToast()

  const [confirm, setConfirm] = useState('')
  const [busy, setBusy] = useState(false)
  const [jobs, setJobs] = useState(null)
  const [clearing, setClearing] = useState(false)

  const user = session?.user
  const email = user?.email ?? ''
  const created = user?.created_at ? new Date(user.created_at) : null
  const confirmed = Boolean(user?.email_confirmed_at ?? user?.confirmed_at)

  // How many images are still inside their 24-hour window. Worth showing here:
  // the privacy page promises they disappear, and a number is the only way to
  // see that the promise is being kept.
  useEffect(() => {
    let alive = true
    getJobs()
      .then((r) => alive && setJobs(Array.isArray(r) ? r : (r?.jobs ?? [])))
      .catch(() => alive && setJobs([]))
    return () => { alive = false }
  }, [])

  async function clearImages() {
    if (!jobs?.length || clearing) return
    setClearing(true)
    let removed = 0
    for (const j of jobs) {
      try { await deleteJob(j.job_id ?? j.id); removed += 1 } catch { /* keep going */ }
    }
    setJobs([])
    setClearing(false)
    toast(`${removed} image${removed === 1 ? '' : 's'} deleted.`, 'success')
  }

  const armed = confirm.trim().toLowerCase() === CONSENT.toLowerCase()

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
      <div className="relative z-10 mx-auto w-full max-w-3xl px-5 py-10 sm:py-14">
        <Link
          to="/dashboard"
          className="inline-block text-sm text-link hover:opacity-80 rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          ← Back to ACRA
        </Link>

        <h1 className="mt-6 font-heading text-3xl font-bold text-text-primary">Account settings</h1>
        <div className="spectrum-line w-20 mt-2" aria-hidden="true" />

        <div className="mt-9 flex flex-col gap-6">

          <Section icon={ImageIcon} title="Offline mode">
            <OfflineSettings signedIn={Boolean(session)} />
          </Section>

          {session && <>
          <Section icon={Mail} title="Sign-in details">
            <dl className="grid gap-4 sm:grid-cols-2 text-sm">
              <div>
                <dt className="text-text-muted">Email</dt>
                <dd className="text-text-primary mt-1 break-all">{email}</dd>
              </div>
              <div>
                <dt className="text-text-muted">Status</dt>
                <dd className="mt-1">
                  {confirmed ? (
                    <span className="text-pass">Confirmed</span>
                  ) : (
                    <span className="text-fail">Not confirmed yet</span>
                  )}
                </dd>
              </div>
              {created && (
                <div>
                  <dt className="text-text-muted">Member since</dt>
                  <dd className="text-text-primary mt-1">
                    {created.toLocaleDateString(undefined, {
                      year: 'numeric', month: 'long', day: 'numeric',
                    })}
                  </dd>
                </div>
              )}
              <div>
                <dt className="text-text-muted">Appearance</dt>
                <dd className="mt-1 flex gap-2">
                  {['dark', 'light'].map((t) => (
                    <button
                      key={t}
                      onClick={() => setTheme(t)}
                      className={
                        'px-3 py-1 rounded-md border text-xs capitalize transition-colors ' +
                        'focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ' +
                        (theme === t
                          ? 'border-primary text-text-primary bg-primary/10'
                          : 'border-border-default text-text-muted hover:text-text-secondary')
                      }
                    >
                      {t}
                    </button>
                  ))}
                </dd>
              </div>
            </dl>
            <p className="text-xs text-text-disabled">
              Changing the email address is not supported yet - it would need a
              confirmation on both the old and the new address to be safe.
            </p>
          </Section>

          <Section
            icon={KeyRound}
            title="Change password"
            sub="You will need your current password. No email round trip."
          >
            <ChangePasswordForm />
          </Section>
          </>}

          <Section
            icon={ImageIcon}
            title={mode === 'device' ? 'Images on this device' : 'Your images'}
            sub={mode === 'device' ? 'Device results expire after 24 hours and are removed when ACRA checks storage.' : 'Everything you upload is deleted automatically 24 hours after it is processed.'}
          >
            <p className="text-sm">
              {jobs === null
                ? <span role="status" aria-label="Counting stored images"><Skeleton className="h-5 w-44 inline-block" /></span>
                : jobs.length === 0
                  ? 'Nothing stored right now.'
                  : `${jobs.length} image${jobs.length === 1 ? '' : 's'} still inside the 24-hour window.`}
            </p>
            <div>
              <Button
                variant="secondary"
                size="sm"
                onClick={clearImages}
                disabled={!jobs?.length || clearing}
                loading={clearing}
              >
                Delete them all now
              </Button>
            </div>
            <p className="text-xs text-text-disabled">
              This removes the files from storage, not just from your history.
              Your account stays. Details are in the{' '}
              <Link to="/privacy" className="text-link underline underline-offset-2 hover:opacity-80">
                Privacy Policy
              </Link>.
            </p>
          </Section>

          {session && <Section
            icon={AlertTriangle}
            title="Delete this account"
            danger
            sub="Erases your images, your history, and the login itself. This cannot be undone."
          >
            <label htmlFor="confirm-delete" className="text-sm">
              Type <strong className="text-text-primary">{CONSENT}</strong> to confirm:
            </label>
            <Input
              id="confirm-delete"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder={CONSENT}
              autoComplete="off"
            />
            <div>
              <Button
                variant="danger"
                onClick={handleDelete}
                disabled={!armed || busy}
                loading={busy}
              >
                <Trash2 size={15} aria-hidden="true" />
                {busy ? 'Deleting…' : 'Permanently delete my account'}
              </Button>
            </div>
          </Section>}
        </div>

        <SiteFooter />
      </div>
    </div>
  )
}
