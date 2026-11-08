import React from 'react'
import { Download, ScanLine } from 'lucide-react'
import { Button } from '../ui/Button'

export function ProcessingStatus({ elapsed = 0, compact = false, label, upload, deviceProgress, preparationProgress, onCancel }) {
  const preparing = preparationProgress != null
  const uploading = !deviceProgress && upload && upload.percent !== 100
  const value = preparing ? preparationProgress : deviceProgress?.percent ?? (uploading ? upload.percent : null)
  const percent = Number.isFinite(value) ? Math.max(0, Math.min(100, Math.round(value))) : null
  const current = preparing ? 'Preparing offline mode' : deviceProgress?.title || (uploading ? 'Uploading your image' : (label || 'Processing your image'))
  const progressLabel = preparing ? 'Offline preparation' : deviceProgress ? 'Device processing' : uploading ? 'Image upload' : 'Image processing'
  const Icon = preparing ? Download : ScanLine

  return (
    <section className={`processing-status rounded-lg border border-primary/30 ${compact ? 'p-3 space-y-3' : 'p-5 space-y-4'}`} role="status" aria-live="polite" aria-label={preparing ? 'Offline preparation' : 'Processing status'}>
      <div className="flex items-start gap-3">
        <span className={`flex ${compact ? 'h-9 w-9' : 'h-10 w-10'} shrink-0 items-center justify-center rounded-md bg-primary/10 text-link`} aria-hidden="true">
          <Icon size={compact ? 18 : 20} strokeWidth={1.75} />
        </span>
        <div className="min-w-0 flex-1">
          {!compact && (
            <p className="text-[11px] font-semibold uppercase tracking-wider text-link">{progressLabel}</p>
          )}
          <p className={`font-heading font-semibold text-text-primary ${compact ? 'text-sm' : 'text-base mt-0.5'}`}>{current}</p>
          {!compact && (
            <p className="text-sm text-text-secondary mt-1">{preparing ? 'Downloading and checking the files needed for offline processing.' : 'Keep this tab open until your result appears.'}</p>
          )}
        </div>
      </div>
      <div className="processing-track overflow-hidden rounded-full" role="progressbar" aria-label={progressLabel}
        aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent ?? undefined}>
        <div className={`processing-fill w-full h-full rounded-full ${percent == null ? 'processing-indeterminate' : ''}`}
          style={percent == null ? undefined : { transform: `scaleX(${percent / 100})` }} />
      </div>
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs text-text-muted tabular-nums">
          {preparing ? `${percent}% ready` : <>{(elapsed / 1000).toFixed(1)}s elapsed{percent != null ? ` \u00b7 ${percent}% ${uploading ? 'uploaded' : 'processed'}` : ''}</>}
        </span>
        {onCancel && <Button variant="ghost" size="sm" onClick={onCancel} aria-label={preparing ? 'Cancel download' : 'Cancel processing'}>Cancel</Button>}
      </div>
    </section>
  )
}

export default ProcessingStatus
