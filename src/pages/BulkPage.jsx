import React, { useState, useRef, useEffect } from 'react'
import { usePrivateImage } from '../hooks/usePrivateImage'
import { AppShell } from '../components/layout/AppShell'
import { Skeleton } from '../components/ui/Skeleton'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { UploadTips } from '../components/upload/UploadTips'
import { CVDControls } from '../components/upload/CVDControls'
import { Badge } from '../components/ui/Badge'
import {
  Layers, UploadCloud, X, CheckCircle, AlertCircle,
  Loader2, Download, Trash2, FileImage, ChevronDown, ChevronUp, RefreshCw,
} from 'lucide-react'
import { passesDeImprovement, passesResolution, passesNaturalness, resolutionStatus, isApiConfigured } from '../lib/api'
import { useBulk, MAX_FILES, MAX_BYTES } from '../lib/BulkContext'
import { VIEWS, viewByKey, saveView } from '../lib/downloadViews'
import { useToast } from '../components/ui/Toast'
import { ViewPicker } from '../components/ui/ViewPicker'
import { isAllowedImage, ACCEPT_ATTR } from '../lib/fileTypes'
import { FeedbackNote } from '../components/results/FeedbackNote'

function fmtEta(seconds) {
  if (seconds < 60)  return `~${Math.ceil(seconds)}s`
  if (seconds < 3600) {
    const m = Math.floor(seconds / 60)
    const s = Math.ceil(seconds % 60)
    return s > 0 ? `~${m}m ${s}s` : `~${m}m`
  }
  const h = Math.floor(seconds / 3600)
  const m = Math.ceil((seconds % 3600) / 60)
  return `~${h}h ${m}m`
}

function fmtBytes(bytes) {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

// ── Status badge ──────────────────────────────────────────────────────────────
function StatusBadge({ status }) {
  const map = {
    pending:    { variant: 'neutral',  label: 'Pending'    },
    processing: { variant: 'info',     label: 'Processing' },
    done:       { variant: 'pass',     label: 'Done'       },
    error:      { variant: 'fail',     label: 'Error'      },
  }
  const { variant, label } = map[status] ?? map.pending
  return <Badge variant={variant} size="sm">{label}</Badge>
}

// ── Mini metrics summary (3 coloured dots) ────────────────────────────────────
function MetricDots({ metrics }) {
  if (!metrics) return null
  if (metrics.boxes_detected === 0 && metrics.conflicts_found === 0) {
    return <span className="text-xs text-text-muted">Not assessed</span>
  }
  if (metrics.conflict_diagnostics?.new_pairs?.length > 0) {
    return <span className="text-xs text-warning" title="New color clashes were detected after correction">Review</span>
  }
  const checks = [
    passesDeImprovement(metrics),
    passesResolution(metrics),
    passesNaturalness(metrics),
  ]
  const labels = ['ΔE', 'Res', 'Nat']
  return (
    <div className="flex items-center gap-1.5" aria-label="Metric summary">
      {checks.map((pass, i) => (
        <span
          key={i}
          title={`${labels[i]}: ${pass ? 'Pass' : 'Fail'}`}
          className={`w-2 h-2 rounded-full ${pass ? 'bg-sky-400' : 'bg-orange-400'}`}
        />
      ))}
    </div>
  )
}

// ── Drop zone for multiple files ──────────────────────────────────────────────
function MultiDropZone({ onFiles, disabled }) {
  const [dragging, setDragging] = useState(false)
  const inputRef = useRef(null)

  function validate(files) {
    const valid = [], errors = []
    for (const f of files) {
      if (!isAllowedImage(f))        { errors.push(`${f.name}: unsupported format`); continue }
      if (f.size > MAX_BYTES)        { errors.push(`${f.name}: exceeds 10 MB limit`); continue }
      valid.push(f)
    }
    return { valid, errors }
  }

  function handleFiles(raw) {
    const list = Array.from(raw).slice(0, MAX_FILES)
    const { valid, errors } = validate(list)
    onFiles(valid, errors)
  }

  return (
    <div>
      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-label="Upload zone: drag and drop or click to select multiple JPEG or PNG images"
        onDragOver={(e) => { e.preventDefault(); if (!disabled) setDragging(true) }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); if (!disabled) handleFiles(e.dataTransfer.files) }}
        onClick={() => !disabled && inputRef.current?.click()}
        onKeyDown={(e) => { if ((e.key === 'Enter' || e.key === ' ') && !disabled) inputRef.current?.click() }}
        className={[
          'flex flex-col items-center justify-center gap-3 border-2 border-dashed rounded-lg px-6 py-10 cursor-pointer transition-colors duration-150',
          dragging
            ? 'border-primary bg-primary/5'
            : 'border-border-default hover:border-primary/50 hover:bg-bg-elevated',
          disabled ? 'opacity-50 cursor-not-allowed' : '',
        ].join(' ')}
      >
        <UploadCloud size={32} className={dragging ? 'text-link' : 'text-text-muted'} aria-hidden="true" />
        <div className="text-center">
          <p className="text-sm font-medium text-text-primary">
            Drag & drop or click to select images
          </p>
          <p className="text-xs text-text-muted mt-1">
            JPEG, PNG, WebP, GIF, BMP, TIFF, AVIF, HEIC · up to {MAX_FILES} files · 10 MB each
          </p>
        </div>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT_ATTR}
        multiple
        className="sr-only"
        onChange={(e) => { handleFiles(e.target.files); e.target.value = '' }}
        disabled={disabled}
        aria-hidden="true"
        tabIndex={-1}
      />
    </div>
  )
}

function BatchPreview({ src, label }) {
  const [state, setState] = useState({source: src, loaded: false, failed: false})
  useEffect(() => setState({source: src, loaded: false, failed: false}), [src])
  const loaded = state.source === src && state.loaded
  const failed = state.source === src && state.failed
  return <div className="relative h-32 rounded overflow-hidden bg-bg-base" aria-busy={!loaded && !failed && src !== null}>
    {!loaded && !failed && src !== null && <Skeleton className="absolute inset-0 h-full w-full" />}
    {src && !failed && <img key={src} src={src} alt={label} onLoad={() => setState({source:src,loaded:true,failed:false})}
      onError={() => setState({source:src,loaded:false,failed:true})} className={`w-full h-full object-contain ${loaded ? 'opacity-100' : 'opacity-0'}`} />}
    {(failed || src === null) && <span className="absolute inset-0 flex items-center justify-center text-text-muted text-xs">Image unavailable</span>}
  </div>
}

// ── Single queue row ──────────────────────────────────────────────────────────
function QueueRow({ item, onRemove, isRunning }) {
  const [expanded, setExpanded] = useState(false)
  const originalUrl = usePrivateImage(expanded ? item.result?.original_url : null)
  const correctedUrl = usePrivateImage(expanded ? item.result?.corrected_url : null)
  const [saving, setSaving] = useState(false)
  const toast = useToast()
  const unassessed = item.result?.metrics?.boxes_detected === 0 && item.result?.metrics?.conflicts_found === 0

  // Each row picks its own view. The toolbar's choice drives "Download all"
  // only -- one image is usually wanted in one particular form, and having to
  // change a setting at the top of the page to get it is a detour.
  async function handleSave(key) {
    setSaving(true)
    try {
      await saveView(viewByKey(key), {
        originalUrl:  item.result.original_url,
        correctedUrl: item.result.corrected_url,
        cvdType:      item.result.cvd_type ?? 'deutan',
        severity:     item.result.severity ?? 1.0,
        prefix:       item.file.name.replace(/\.[^.]+$/, ''),
      })
    } catch (err) {
      toast(err.message || 'Download failed.', 'error')
    } finally {
      setSaving(false)
    }
  }

  // Which block sits at the bottom of the row decides who rounds the bottom
  // corners, now that the wrapper no longer clips them for us.
  const hasPanelBelow = Boolean((item.status === 'error' && item.error) || (expanded && item.result))

  return (
    /* NOT overflow-hidden. That was here to keep the inner panels' square
       corners inside the rounded border, but it also clips anything hanging
       out of the row -- including the download menu, which would open and be
       invisible. The children round their own corners instead. */
    <div className="border border-border-default rounded-lg">
      <div className={`grid grid-cols-[2.5rem_minmax(0,1fr)] items-center gap-3 px-4 py-3 bg-bg-surface sm:flex
                       ${hasPanelBelow ? 'rounded-t-lg' : 'rounded-lg'}`}>
        {/* Thumbnail */}
        <div className="w-10 h-10 rounded bg-bg-elevated shrink-0 overflow-hidden">
          {item.preview
            ? <img src={item.preview} alt="" className="w-full h-full object-cover" />
            : <FileImage size={20} className="text-text-disabled m-auto mt-2.5" />}
        </div>

        {/* Name + status */}
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-text-primary truncate" title={item.file.name}>{item.file.name}</p>
          <p className="text-xs text-text-muted whitespace-nowrap">
            {(item.file.size / 1024 / 1024).toFixed(1)} MB
          </p>
          {item.status === 'done' && <FeedbackNote result={item.result} compact />}
        </div>

        <div className="col-span-2 flex min-w-0 flex-wrap items-center gap-3 sm:contents">
          {/* Status indicator */}
          <div className="flex items-center gap-2 shrink-0">
            {item.status === 'processing' && (
              <Loader2 size={14} className="animate-spin text-info" aria-hidden="true" />
            )}
            {item.status === 'done' && (
              <CheckCircle size={14} className="text-pass" aria-hidden="true" />
            )}
            {item.status === 'error' && (
              <AlertCircle size={14} className="text-fail" aria-hidden="true" />
            )}
            <StatusBadge status={item.status} />
          </div>

          {/* Metrics dots (done only) */}
          {item.status === 'done' && item.result?.metrics && (
            <MetricDots metrics={item.result.metrics} />
          )}

          {/* Actions */}
          <div className="ml-auto flex items-center gap-1 shrink-0 sm:ml-0">
            {item.status === 'done' && item.result?.corrected_url && (
              /* A menu, not a link: `download` on an <a> is ignored for a file on
                 another origin, so a link just opened the Supabase URL in a tab.
                 Picking a view here fetches the bytes and saves them properly.
                 align="right" because this sits at the right edge of the row. */
              <ViewPicker
                options={VIEWS}
                onChange={handleSave}
                disabled={saving}
                align="right"
                label={`Download ${item.file.name}`}
                trigger={saving
                  ? <Loader2 size={15} className="animate-spin" />
                  : <Download size={15} />}
              />
            )}
            {item.status === 'done' && (
              <button
                onClick={() => setExpanded((v) => !v)}
                className="p-1.5 rounded text-text-muted hover:text-text-primary transition-colors"
                aria-label={expanded ? 'Collapse details' : 'Expand details'}
                aria-expanded={expanded}
              >
                {expanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
              </button>
            )}
            {item.status === 'pending' && !isRunning && (
              <button
                onClick={() => onRemove(item.id)}
                className="p-1.5 rounded text-text-muted hover:text-fail transition-colors"
                aria-label={`Remove ${item.file.name}`}
              >
                <X size={15} />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Error message */}
      {item.status === 'error' && item.error && (
        <div className="px-4 py-2 bg-orange-500/5 border-t border-orange-500/20 text-xs text-fail rounded-b-lg">
          {item.error}
        </div>
      )}

      {/* Expanded metrics + thumbnails */}
      {expanded && item.result && (
        <>
          {item.result.boxes && (
            <div className="px-4 pt-3 bg-bg-elevated border-t border-border-subtle">
              <FeedbackNote result={item.result} />
            </div>
          )}
          <div className="px-4 py-3 bg-bg-elevated border-t border-border-subtle grid grid-cols-1 xs:grid-cols-3 gap-3">
            {[
              { label: 'ΔE Improvement',    value: item.result.metrics.delta_e_improvement?.toFixed(1),               pass: passesDeImprovement(item.result.metrics), limited: false },
              { label: 'Conflicts Resolved', value: `${(item.result.metrics.conflict_resolution_rate * 100).toFixed(0)}%`, pass: passesResolution(item.result.metrics), limited: resolutionStatus(item.result.metrics) === 'limited' },
              { label: 'Naturalness (ΔE₀₀)',        value: item.result.metrics.naturalness_preservation?.toFixed(1),           pass: passesNaturalness(item.result.metrics), limited: false },
            ].map(({ label, value, pass, limited }) => (
              <div key={label} className="flex flex-col gap-0.5">
                <span className="text-xs text-text-muted">{label}</span>
                <div className="flex items-center gap-1.5">
                  <span className="font-mono text-sm font-medium text-text-primary">{unassessed ? '-' : value ?? '-'}</span>
                  <span className={`text-xs font-medium ${unassessed ? 'text-text-muted' : pass ? 'text-pass' : 'text-fail'}`}>
                    {unassessed ? 'Not assessed' : pass ? 'Pass' : 'Fail'}
                  </span>
                  {limited && (
                    <span className="text-xs font-medium text-warning">Limited</span>
                  )}
                </div>
              </div>
            ))}
          </div>
          <div className="flex gap-3 px-4 pb-3 pt-1 bg-bg-elevated border-t border-border-subtle rounded-b-lg">
            <div className="flex-1 min-w-0">
              <p className="text-xs text-text-muted mb-1">Original</p>
              <BatchPreview src={originalUrl === undefined ? undefined : originalUrl} label="Original" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs text-text-muted mb-1">Corrected</p>
              <BatchPreview src={correctedUrl} label="Corrected" />
            </div>
          </div>
        </>
      )}
    </div>
  )
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function BulkPage() {
  const {
    queue, settings, setSettings,
    running, stopped, eta,
    addFiles, removeItem, clearAll,
    runAll, stopAll, retryFailedAndRun, downloadAll,
  } = useBulk()

  // Which of the four renders every Download button in this page saves.
  const [downloadView, setDownloadView] = useState('corrected')

  const pending    = queue.filter((i) => i.status === 'pending').length
  const processing = queue.filter((i) => i.status === 'processing').length
  const done       = queue.filter((i) => i.status === 'done').length
  const errored    = queue.filter((i) => i.status === 'error').length
  const totalBytes = queue.reduce((sum, i) => sum + i.file.size, 0)

  return (
    <AppShell>
      <div className="max-w-4xl mx-auto flex flex-col gap-8">

        {/* Header */}
        <div>
          <h1
            className="font-heading font-bold text-2xl text-text-primary flex items-center gap-2"
            tabIndex={-1}
          >
            <Layers size={24} className="text-link" aria-hidden="true" />
            Bulk Processing
          </h1>
          <div className="spectrum-line w-16 mt-1.5" aria-hidden="true" />
          <p className="text-sm text-text-muted mt-1">
            Upload up to {MAX_FILES} images (10 MB each) - processed sequentially with shared CVD settings
          </p>
        </div>

        {/* Running-in-background notice */}
        {running && (
          <div className="flex items-center gap-2 px-4 py-3 rounded-lg bg-info/10 border border-info/30 text-info text-sm">
            <Loader2 size={14} className="animate-spin shrink-0" aria-hidden="true" />
            <span>Batch processing continues even if you navigate to another tab - come back any time to check progress. Pause anytime; retry failed items without clearing the batch.</span>
          </div>
        )}

        {/* CVD controls */}
        <Card className="p-6">
          <h2 className="font-heading font-semibold text-base text-text-primary mb-4">
            Shared Settings
          </h2>
          <CVDControls values={settings} onChange={setSettings} disabled={running || !isApiConfigured} />
        </Card>

        {/* Drop zone */}
        <MultiDropZone onFiles={addFiles} disabled={running || !isApiConfigured} />

        {/* Queue */}
        {queue.length > 0 && (
          <div className="flex flex-col gap-4">

            {/* Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 text-sm text-text-muted flex-wrap">
                {pending > 0    && <span>{pending} pending</span>}
                {processing > 0 && <span className="text-info">{processing} processing</span>}
                {done > 0       && <span className="text-pass">{done} done</span>}
                {errored > 0    && <span className="text-fail">{errored} failed</span>}
                <span className="text-xs text-text-disabled">{fmtBytes(totalBytes)}</span>
                {running && eta !== null && (
                  <span className="text-xs font-mono text-warning">{fmtEta(eta)} remaining</span>
                )}
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                {done > 0 && (
                  <ViewPicker
                    value={downloadView}
                    options={VIEWS}
                    onChange={setDownloadView}
                  />
                )}
                {done > 0 && (
                  <Button variant="secondary" size="sm" onClick={() => downloadAll(downloadView)}>
                    <Download size={14} aria-hidden="true" />
                    Download all
                  </Button>
                )}
                {!running && errored > 0 && (
                  <Button variant="secondary" size="sm" onClick={retryFailedAndRun} disabled={!isApiConfigured}>
                    <RefreshCw size={14} aria-hidden="true" />
                    Retry failed ({errored})
                  </Button>
                )}
                {!running && queue.some((i) => i.status === 'pending') && (
                  <Button variant="secondary" size="sm" onClick={clearAll}>
                    <Trash2 size={14} aria-hidden="true" />
                    Clear all
                  </Button>
                )}
                {running ? (
                  <Button variant="danger" size="sm" onClick={stopAll} title="Pause now - the image in flight is cancelled and stays pending">
                    Pause
                  </Button>
                ) : (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={runAll}
                    disabled={!pending || !isApiConfigured}
                  >
                    {stopped ? 'Resume processing' : `Process ${pending} image${pending !== 1 ? 's' : ''}`}
                  </Button>
                )}
              </div>
            </div>

            {/* Progress bar */}
            {queue.length > 0 && (
              <div className="h-1.5 w-full bg-bg-elevated rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary rounded-full transition-all duration-500"
                  style={{ width: `${(done / queue.length) * 100}%` }}
                  role="progressbar"
                  aria-valuenow={done}
                  aria-valuemax={queue.length}
                  aria-label={`${done} of ${queue.length} images processed`}
                />
              </div>
            )}

            {/* Queue rows */}
            <div className="flex flex-col gap-2" role="list" aria-label="Processing queue">
              {queue.map((item) => (
                <div key={item.id} role="listitem">
                  <QueueRow
                    item={item}
                    onRemove={removeItem}
                    isRunning={running}
                  />
                </div>
              ))}
            </div>

            {/* Summary when done */}
            {!running && done + errored === queue.length && queue.length > 0 && (
              <Card className="p-4 flex items-center justify-between gap-4 flex-wrap">
                <div className="flex items-center gap-3">
                  <CheckCircle size={20} className="text-pass shrink-0" aria-hidden="true" />
                  <div>
                    <p className="text-sm font-medium text-text-primary">
                      Batch complete - {done}/{queue.length} succeeded
                    </p>
                    {errored > 0 && (
                      <p className="text-xs text-fail">{errored} image{errored !== 1 ? 's' : ''} failed</p>
                    )}
                  </div>
                </div>
                <div className="flex gap-2 flex-wrap">
                  {errored > 0 && (
                    <Button variant="secondary" size="sm" onClick={retryFailedAndRun} disabled={!isApiConfigured}>
                      <RefreshCw size={14} aria-hidden="true" />
                      Retry failed
                    </Button>
                  )}
                  {done > 0 && (
                    <>
                      <ViewPicker
                        value={downloadView}
                        options={VIEWS}
                        onChange={setDownloadView}
                      />
                      <Button variant="primary" size="sm" onClick={() => downloadAll(downloadView)}>
                        <Download size={14} aria-hidden="true" />
                        Download all
                      </Button>
                    </>
                  )}
                  <Button variant="secondary" size="sm" onClick={clearAll}>
                    Start new batch
                  </Button>
                </div>
              </Card>
            )}
          </div>
        )}

        {/* Empty state */}
        {queue.length === 0 && (
          <div className="flex flex-col items-center gap-4 py-6 text-text-muted text-sm">
            Add images above to start a batch
            <UploadTips className="max-w-xl" />
          </div>
        )}
      </div>
    </AppShell>
  )
}
