import React from 'react'
import { AlertCircle, Info } from 'lucide-react'
import { imageFeedback } from '../../lib/imageFeedback'

// The "not a public visual material" / "no conflicts" note, from YOLO's boxes
// and the metrics. `compact` is a one-line version for cards and queue rows.
export function FeedbackNote({ result, compact = false }) {
  const fb = imageFeedback(result)
  if (!fb) return null
  const warn = fb.level === 'warn'
  const Icon = warn ? AlertCircle : Info
  const tone = warn ? 'text-amber-300' : 'text-info'

  if (compact) {
    return (
      <p className={`flex items-center gap-1 text-[11px] ${tone} truncate`} title={fb.text}>
        <Icon size={11} className="shrink-0" aria-hidden="true" />
        <span className="truncate">{fb.title}</span>
      </p>
    )
  }
  return (
    <div
      className={`flex items-start gap-3 p-4 rounded-lg text-sm border ${warn ? 'bg-amber-500/10 border-amber-500/30 text-amber-200' : 'bg-info/10 border-info/30 text-info'}`}
      role="status"
    >
      <Icon size={16} className="shrink-0 mt-0.5" aria-hidden="true" />
      <div>
        <p className="font-medium">{fb.title}</p>
        <p className="text-xs mt-0.5 opacity-90">{fb.text}</p>
      </div>
    </div>
  )
}
