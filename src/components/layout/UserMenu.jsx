import React, { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronDown, KeyRound, LogOut, Trash2, UserCog } from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'

// The signed-in menu behind the email in the top bar.
//
// Account actions used to be reachable only from a footer link, which is not
// where anyone looks for them -- every other app on the planet puts them under
// your own name in the corner.
export function UserMenu({ email, initial, compact = false }) {
  const { logout, requestPasswordReset } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)
  const wrapRef = useRef(null)
  const btnRef = useRef(null)

  // Close on an outside click or on Escape. Without the Escape handler a
  // keyboard user who opens this has no way to close it without tabbing
  // through every item.
  useEffect(() => {
    if (!open) return
    function onDown(e) {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false)
    }
    function onKey(e) {
      if (e.key === 'Escape') { setOpen(false); btnRef.current?.focus() }
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  async function handleReset() {
    if (!email || sending) return
    setSending(true)
    try {
      await requestPasswordReset({ email })
      setSent(true)
    } catch {
      // Deliberately quiet: the reset endpoint is rate limited and the useful
      // outcome either way is "go and check your inbox".
      setSent(true)
    } finally {
      setSending(false)
    }
  }

  const item =
    'w-full flex items-center gap-2.5 px-3 py-2 text-left text-sm text-text-secondary ' +
    'hover:bg-bg-elevated hover:text-text-primary transition-colors ' +
    'focus:outline-none focus-visible:bg-bg-elevated focus-visible:text-text-primary'

  return (
    <div className="relative" ref={wrapRef}>
      <button
        ref={btnRef}
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex items-center gap-2 rounded-md px-1 py-0.5 hover:bg-bg-elevated transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <span
          className="w-5 h-5 rounded-md shrink-0 flex items-center justify-center text-[10px] font-bold text-white select-none"
          style={{ background: 'linear-gradient(135deg, rgb(var(--primary)) 0%, rgb(14,120,152) 100%)' }}
          aria-hidden="true"
        >
          {initial}
        </span>
        {!compact && (
          <span className="text-xs text-text-muted truncate max-w-[160px]">
            {email || 'Signed in'}
          </span>
        )}
        <ChevronDown
          size={13}
          aria-hidden="true"
          className={'text-text-disabled transition-transform ' + (open ? 'rotate-180' : '')}
        />
        <span className="sr-only">Account menu</span>
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 mt-2 w-60 rounded-lg border overflow-hidden shadow-card z-50"
          style={{ background: 'var(--menu-bg)', borderColor: 'var(--menu-border)' }}
        >
          <div className="px-3 py-2.5 border-b" style={{ borderColor: 'var(--menu-border)' }}>
            <p className="text-[11px] uppercase tracking-wide text-text-disabled">Signed in as</p>
            <p className="text-xs text-text-secondary truncate">{email}</p>
          </div>

          <button role="menuitem" className={item} onClick={() => { setOpen(false); navigate('/account') }}>
            <UserCog size={15} aria-hidden="true" />
            Account settings
          </button>

          <button role="menuitem" className={item} onClick={handleReset} disabled={sending}>
            <KeyRound size={15} aria-hidden="true" />
            <span className="flex flex-col">
              <span>{sent ? 'Reset link sent' : 'Change password'}</span>
              {sent && (
                <span className="text-[11px] text-text-disabled">Check your inbox</span>
              )}
            </span>
          </button>

          <button
            role="menuitem"
            className={item + ' text-fail hover:text-fail'}
            onClick={() => { setOpen(false); navigate('/account') }}
          >
            <Trash2 size={15} aria-hidden="true" />
            Delete account
          </button>

          <div className="border-t" style={{ borderColor: 'var(--menu-border)' }}>
            <button role="menuitem" className={item} onClick={() => { setOpen(false); logout() }}>
              <LogOut size={15} aria-hidden="true" />
              Sign out
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default UserMenu
