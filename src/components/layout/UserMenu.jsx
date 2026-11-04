import React, { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronDown, KeyRound, LogOut, UserCog } from 'lucide-react'
import { useAuth } from '../../hooks/useAuth'
import { Modal } from '../ui/Modal'
import { ChangePasswordForm } from '../account/ChangePasswordForm'
import { setProcessingMode, useProcessingMode } from '../../device/mode'

// The signed-in menu behind the email in the top bar.
//
// Account actions used to be reachable only from a footer link, which is not
// where anyone looks for them -- every other app on the planet puts them under
// your own name in the corner.
export function UserMenu({ email, initial, compact = false }) {
  const mode = useProcessingMode()
  const { logout } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [pwOpen, setPwOpen] = useState(false)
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

  // `menu-item` hover/focus tint comes from --menu-hover so it stays a
  // translucent wash over the frosted menu material (an opaque hover colour
  // would punch a hole in the blur).
  const item =
    'menu-item w-full flex items-center gap-2.5 px-3 py-2 text-left text-sm text-text-secondary ' +
    'hover:text-text-primary transition-colors ' +
    'focus:outline-none focus-visible:text-text-primary'

  return (
    <div className="relative" ref={wrapRef}>
      <button
        ref={btnRef}
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="pressable flex items-center gap-2 rounded-md px-1 py-0.5 hover:bg-bg-elevated focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <span
          className="w-5 h-5 rounded-md shrink-0 flex items-center justify-center text-[10px] font-bold text-white select-none"
          style={{ background: 'linear-gradient(135deg, rgb(var(--button-primary)) 0%, rgb(14,120,152) 100%)' }}
          aria-hidden="true"
        >
          {initial}
        </span>
        {!compact && (
          <span className="text-xs text-text-muted truncate max-w-[160px]">
            {email || (mode === 'device' ? 'This device' : 'Signed in')}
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
        // The popover scales out of the trigger's corner (transform-origin:
        // top right) so the spatial relationship between button and menu
        // stays obvious; the menu itself is a blurred material layer.
        <div
          role="menu"
          className="material-menu popover-anchor-tr absolute right-0 mt-2 w-60 rounded-lg border overflow-hidden shadow-card z-50"
          style={{ borderColor: 'var(--menu-border)' }}
        >
          <div className="px-3 py-2.5 border-b" style={{ borderColor: 'var(--menu-border)' }}>
            <p className="text-[11px] uppercase tracking-wide text-text-disabled">{email ? 'Signed in as' : 'Local workspace'}</p>
            <p className="text-xs text-text-secondary truncate">{email || 'This browser profile'}</p>
          </div>

          <button role="menuitem" className={item} onClick={() => { setOpen(false); navigate('/account') }}>
            <UserCog size={15} aria-hidden="true" />
            Account settings
          </button>

          {/* Opens a form right here. Emailing yourself a reset link to change
              a password you already know is a detour through your inbox for no
              reason -- that flow exists for people who are locked OUT. */}
          {email && <button role="menuitem" className={item} onClick={() => { setOpen(false); setPwOpen(true) }}>
            <KeyRound size={15} aria-hidden="true" />
            Change password
          </button>}

          <div className="border-t" style={{ borderColor: 'var(--menu-border)' }}>
            <button role="menuitem" className={item} onClick={() => { setOpen(false); setProcessingMode('server'); if (email) logout(); navigate('/') }}>
              <LogOut size={15} aria-hidden="true" />
              {email ? 'Sign out' : 'Leave device workspace'}
            </button>
          </div>
        </div>
      )}

      <Modal open={pwOpen} onClose={() => setPwOpen(false)} title="Change password">
        <ChangePasswordForm compact onDone={() => setTimeout(() => setPwOpen(false), 1600)} />
      </Modal>
    </div>
  )
}

export default UserMenu
