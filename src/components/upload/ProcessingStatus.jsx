import React from 'react'
import { CheckCircle, Circle, Loader2 } from 'lucide-react'
import { stageLabelForElapsed } from '../../hooks/useImageAnalysis'

const STAGES = [
  { label: 'Uploading image…', until: 1500 },
  { label: 'Normalizing & CVD simulation…', until: 5000 },
  { label: 'CNN region detection…', until: 12000 },
  { label: 'Clustering & conflict detection…', until: 22000 },
  { label: 'Re-encoding colors…', until: 35000 },
  { label: 'Finishing reconstruction…', until: Infinity },
]

function activeIndex(elapsed) {
  return STAGES.findIndex((s) => elapsed < s.until)
}

export function ProcessingStatus({ elapsed = 0, compact = false, label }) {
  const idx = Math.max(0, activeIndex(elapsed))
  const secs = (elapsed / 1000).toFixed(1)
  const current = label || stageLabelForElapsed(elapsed)
  // Soft ETA: typical runs finish ~25–45s locally; improve as elapsed grows
  const etaSec = elapsed < 8000 ? 35 : elapsed < 20000 ? 28 : 18
  const remain = Math.max(3, Math.round(etaSec - elapsed / 1000))

  if (compact) {
    return (
      <div className="flex items-center gap-3 px-3 py-2 rounded-lg bg-bg-elevated/95 border border-border-default text-sm">
        <Loader2 size={16} className="text-primary animate-spin shrink-0" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="text-text-primary truncate">{current}</p>
          <p className="text-[11px] text-text-muted font-mono">~{remain}s remaining · {secs}s elapsed</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4 p-4 bg-bg-elevated rounded-lg border border-border-default">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-text-primary">Processing your image…</p>
        <span className="font-mono text-xs text-text-muted tabular-nums">
          {secs}s · ~{remain}s left
        </span>
      </div>

      <ol className="flex flex-col gap-2" aria-label="Processing steps">
        {STAGES.map((step, i) => {
          const done = i < idx
          const active = i === idx
          return (
            <li
              key={step.label}
              className="flex items-center gap-3 text-sm"
              aria-current={active ? 'step' : undefined}
            >
              {done ? (
                <CheckCircle size={16} className="text-pass shrink-0" aria-label="Complete" />
              ) : active ? (
                <Loader2 size={16} className="text-primary animate-spin shrink-0" aria-label="In progress" />
              ) : (
                <Circle size={16} className="text-text-disabled shrink-0" aria-label="Pending" />
              )}
              <span className={done ? 'text-text-muted' : active ? 'text-text-primary' : 'text-text-disabled'}>
                {step.label}
              </span>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
