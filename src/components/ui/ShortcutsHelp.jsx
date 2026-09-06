import React, { useEffect, useState } from 'react'
import { Modal } from './Modal'
import { Button } from './Button'

const DEFAULT_SHORTCUTS = [
  { keys: 'R', action: 'Re-run analysis (current image)' },
  { keys: 'N', action: 'Create another (new upload)' },
  { keys: '← →', action: 'Previous / next stage (Inside ACRA)' },
  { keys: '?', action: 'Show this shortcuts help' },
]

export function ShortcutsHelp({ open, onClose, shortcuts = DEFAULT_SHORTCUTS }) {
  return (
    <Modal open={open} onClose={onClose} title="Keyboard shortcuts">
      <ul className="flex flex-col gap-2 mb-5">
        {shortcuts.map(({ keys, action }) => (
          <li key={keys} className="flex items-center justify-between gap-4 text-sm">
            <span className="text-text-secondary">{action}</span>
            <kbd className="font-mono text-xs px-2 py-1 rounded border border-border-default bg-bg-elevated text-text-primary whitespace-nowrap">
              {keys}
            </kbd>
          </li>
        ))}
      </ul>
      <div className="flex justify-end">
        <Button variant="secondary" onClick={onClose}>Close</Button>
      </div>
    </Modal>
  )
}

/** Listens for `?` globally (when not typing in an input) and opens help. */
export function useShortcutsHelp() {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    function onKey(e) {
      const tag = e.target?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || e.target?.isContentEditable) return
      if (e.key === '?' || (e.key === '/' && e.shiftKey)) {
        e.preventDefault()
        setOpen(true)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return { open, setOpen, close: () => setOpen(false) }
}
