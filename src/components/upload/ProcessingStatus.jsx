import React, { useEffect, useRef, useState } from 'react'
import { CheckCircle, Loader2 } from 'lucide-react'
import { stageLabelForElapsed } from '../../hooks/useImageAnalysis'

// The stage list is a story about what the server is doing, not a report from
// it -- the API returns one result at the end and says nothing in between. So
// these cutoffs are the times a typical run reaches each stage.
const STAGES = [
  { label: 'Uploading image', until: 1500 },
  { label: 'Normalizing & CVD simulation', until: 5000 },
  { label: 'CNN region detection', until: 12000 },
  { label: 'Clustering & conflict detection', until: 22000 },
  { label: 'Re-encoding colors', until: 35000 },
  { label: 'Finishing reconstruction', until: Infinity },
]

// Every stage stays on screen at least this long before the next one starts.
//
// WHY: the index used to be read straight off the clock, so a fast run jumped
// from stage 1 to stage 5 in one render and three steps went from grey to gone
// without ever lighting up. It read as if the work had been skipped. Walking
// the pointer forward one step at a time means every named stage is actually
// seen, however quick the job is.
const MIN_DWELL_MS = 620

function targetIndex(elapsed) {
  const i = STAGES.findIndex((s) => elapsed < s.until)
  return i === -1 ? STAGES.length - 1 : i
}

/** Walks toward the clock's stage, one step at a time, never skipping. */
function useWalkedIndex(elapsed) {
  const [idx, setIdx] = useState(0)
  const lastMove = useRef(0)

  useEffect(() => {
    const want = targetIndex(elapsed)
    if (want <= idx) return
    const wait = Math.max(0, MIN_DWELL_MS - (Date.now() - lastMove.current))
    const t = setTimeout(() => {
      lastMove.current = Date.now()
      setIdx((n) => Math.min(n + 1, STAGES.length - 1))
    }, wait)
    return () => clearTimeout(t)
  }, [elapsed, idx])

  return idx
}

export function ProcessingStatus({ elapsed = 0, compact = false, label, upload, deviceProgress, onCancel }) {
  const idx = useWalkedIndex(elapsed)
  const secs = (elapsed / 1000).toFixed(1)
  const current = label || stageLabelForElapsed(elapsed)

  // Soft ETA: typical runs finish ~25-45s; it tightens as elapsed grows.
  const etaSec = elapsed < 8000 ? 35 : elapsed < 20000 ? 28 : 18
  const remain = Math.max(3, Math.round(etaSec - elapsed / 1000))

  // How far along the whole list we are, for the bar. Counting the active
  // stage as half-done keeps the bar moving between steps instead of sitting
  // still for seconds, which is the other half of "it looks stuck".
  const pct = Math.min(97, ((idx + 0.5) / STAGES.length) * 100)

  if (deviceProgress) return (
    <div className="flex flex-col gap-3 p-4 bg-bg-elevated rounded-lg border border-border-default" role="status">
      <p className="text-sm text-text-primary">{deviceProgress.title}</p>
      <progress className="w-full accent-primary" max="100" value={deviceProgress.percent} aria-label="Device processing" />
      <p className="text-xs text-text-secondary">{secs}s elapsed on this device. Keep this tab open.</p>
      {onCancel && <button type="button" onClick={onCancel} className="self-start min-h-11 px-3 border border-border-default rounded-lg text-sm text-text-primary hover:bg-bg-base">Cancel processing</button>}
    </div>
  )

  if (upload) {
    const sent = upload.percent === 100
    return (
      <div className="flex flex-col gap-3 p-4 bg-bg-elevated rounded-lg border border-border-default" role="status">
        <p className="text-sm text-text-primary">
          {sent ? 'Upload complete. Waiting for the server result.' : `Uploading original image${upload.percent == null ? '' : `: ${upload.percent}%`}`}
        </p>
        {!sent && <progress className="w-full accent-primary" max="100" value={upload.percent ?? undefined} aria-label="Image upload" />}
        <p className="text-xs text-text-secondary">{secs}s elapsed. Keep this tab open; slow connections can take several minutes.</p>
        {onCancel && <button type="button" onClick={onCancel} className="self-start min-h-11 px-3 border border-border-default rounded-lg text-sm text-text-primary hover:bg-bg-base">Cancel request</button>}
      </div>
    )
  }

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

      <div
        className="h-1.5 w-full rounded-full bg-border-subtle overflow-hidden"
        role="progressbar"
        aria-valuenow={Math.round(pct)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Overall progress"
      >
        <div
          className="h-full rounded-full bg-primary transition-[width] duration-700 ease-out"
          style={{ width: `${pct}%` }}
        />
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
                // A hollow ring rather than lucide's Circle: the old icon was
                // text-disabled on a dark panel and effectively invisible, so
                // upcoming steps looked like they were not there at all.
                <span
                  className="w-4 h-4 shrink-0 rounded-full border-2 border-border-default"
                  aria-label="Pending"
                />
              )}
              <span
                className={
                  done ? 'text-text-muted' : active ? 'text-text-primary font-medium' : 'text-text-secondary'
                }
              >
                {step.label}
                {active && <span className="text-text-muted">…</span>}
              </span>
            </li>
          )
        })}
      </ol>
    </div>
  )
}

export default ProcessingStatus
