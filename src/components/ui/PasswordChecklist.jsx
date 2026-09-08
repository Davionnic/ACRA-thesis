import React from 'react'
import { Check, X } from 'lucide-react'
import { checkPassword } from '../../lib/passwordRules'

// Live requirements, shown as the person types rather than only after they
// submit. Telling someone their password is wrong AFTER they commit to it is
// the most annoying possible moment to say so.
//
// aria-live="polite" so a screen reader announces a rule flipping to met
// without interrupting typing.
export function PasswordChecklist({ value }) {
  const { results, common } = checkPassword(value || '')

  if (!value) {
    return (
      <ul className="flex flex-col gap-1 text-xs text-text-muted">
        {results.map((r) => <li key={r.id}>• {r.label}</li>)}
      </ul>
    )
  }

  return (
    <div className="flex flex-col gap-1" aria-live="polite">
      <ul className="flex flex-col gap-1 text-xs">
        {results.map((r) => (
          <li key={r.id} className={r.ok ? 'text-pass' : 'text-text-muted'}>
            <span className="inline-flex items-center gap-1.5">
              {r.ok
                ? <Check size={13} aria-hidden="true" />
                : <X size={13} aria-hidden="true" className="opacity-50" />}
              <span>{r.label}</span>
              <span className="sr-only">{r.ok ? '- met' : '- not met yet'}</span>
            </span>
          </li>
        ))}
      </ul>
      {common && (
        <p className="text-xs text-fail mt-1">
          This is one of the most commonly used passwords. Please pick another.
        </p>
      )}
    </div>
  )
}

export default PasswordChecklist
