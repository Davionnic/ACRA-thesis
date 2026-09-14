import React, { useState, useEffect, useRef } from 'react'
import { ChevronDown } from 'lucide-react'

// A native <select> hands its list to the operating system to draw, so none of
// the app's colours or fonts apply and you get the Windows widget mid-page.
// This is the same lightweight menu the Download button uses.
export function ViewPicker({ value, options, onChange, disabled, label = 'Which view to download' }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const current = options.find((o) => o.key === value) ?? options[0]

  useEffect(() => {
    if (!open) return undefined
    const onDown = (e) => { if (!ref.current?.contains(e.target)) setOpen(false) }
    const onKey  = (e) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={label}
        className="flex items-center gap-2 text-xs rounded-lg px-2.5 py-1.5 border
                   border-border-default bg-bg-elevated text-text-primary
                   hover:border-primary/50 transition-colors disabled:opacity-50"
      >
        {current.label}
        <ChevronDown size={13} aria-hidden="true" className="text-text-muted" />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute left-0 top-full mt-1.5 z-30 min-w-[15rem] rounded-lg overflow-hidden shadow-card"
          style={{ background: 'var(--menu-bg)', border: '1px solid var(--menu-border)' }}
        >
          {options.map((o) => (
            <button
              key={o.key}
              role="menuitem"
              type="button"
              onClick={() => { onChange(o.key); setOpen(false) }}
              className={[
                'menu-item w-full text-left px-3 py-2 text-sm',
                o.key === value ? 'text-primary' : 'text-text-primary',
              ].join(' ')}
            >
              {o.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

