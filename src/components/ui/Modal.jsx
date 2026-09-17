import React, { useEffect, useRef, useCallback, useId, useState } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'

// Keep the exit animation under this many ms so onClose never feels locked
// out -- the panel is unmounted only after its mirrored exit path finishes.
const EXIT_MS = 220

export function Modal({ open, onClose, title, children, className = '' }) {
  const titleId = useId()
  const overlayRef = useRef(null)
  const panelRef = useRef(null)

  // Stay mounted through the exit animation. If `open` flips back true
  // mid-exit the enter animation simply restarts, so the dialog is never
  // trapped finishing a close before it can reopen (interruptibility).
  const [render, setRender] = useState(open)
  const [exiting, setExiting] = useState(false)

  useEffect(() => {
    let timer
    if (open) {
      setRender(true)
      setExiting(false)
    } else if (render) {
      setExiting(true)
      timer = setTimeout(() => { setRender(false); setExiting(false) }, EXIT_MS)
    }
    return () => clearTimeout(timer)
  }, [open, render])

  const handleKeyDown = useCallback(
    (e) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'Tab' && panelRef.current) {
        const focusable = panelRef.current.querySelectorAll(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        )
        const first = focusable[0]
        const last = focusable[focusable.length - 1]
        if (e.shiftKey) {
          if (document.activeElement === first) {
            e.preventDefault()
            last?.focus()
          }
        } else {
          if (document.activeElement === last) {
            e.preventDefault()
            first?.focus()
          }
        }
      }
    },
    [onClose]
  )

  useEffect(() => {
    if (!open) return
    const prev = document.activeElement
    panelRef.current?.querySelector('button, [href], input')?.focus()
    document.addEventListener('keydown', handleKeyDown)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = ''
      prev?.focus()
    }
  }, [open, handleKeyDown])

  if (!render) return null

  // Portal to <body>. `fixed inset-0` is only full-screen when no ancestor has
  // a filter, transform or backdrop-filter; the top bar's blur does, so a modal
  // opened from the account menu was pinned inside the 44px bar instead.
  return createPortal(
    <div
      ref={overlayRef}
      className={[
        'fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm',
        exiting ? 'modal-overlay-exit' : 'modal-overlay-enter',
      ].join(' ')}
      onClick={(e) => { if (e.target === overlayRef.current) onClose() }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={[
          'bg-bg-surface border border-border-default rounded-xl shadow-card w-full max-w-md',
          exiting ? 'modal-panel-exit' : 'modal-panel-enter',
          className,
        ].join(' ')}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-border-default">
          <h2 id={titleId} className="font-heading font-semibold text-text-primary text-lg">
            {title}
          </h2>
          <button
            onClick={onClose}
            className="pressable pressable-icon text-text-muted hover:text-text-primary p-1 rounded"
            aria-label="Close dialog"
          >
            <X size={18} />
          </button>
        </div>
        <div className="px-6 py-4">{children}</div>
      </div>
    </div>,
    document.body,
  )
}
