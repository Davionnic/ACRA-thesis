import React, { useState } from 'react'
import { Card } from '../ui/Card'
import { Button } from '../ui/Button'
import { passesDeImprovement, passesResolution, passesNaturalness, resolutionStatus, downloadMetricsExport } from '../../lib/api'
import { Badge } from '../ui/Badge'
import { Download, CheckCircle2, AlertTriangle, Check, Sparkles } from 'lucide-react'

function MetricCard({
  label,
  value,
  subvalue,
  pass,
  status,
  explanation,
  progress = null,
}) {
  const limited = status === 'limited'
  return (
    <Card className="p-5 flex flex-col gap-3 relative overflow-hidden">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-semibold text-text-secondary uppercase tracking-wider">{label}</p>
        <div className="flex items-center gap-1.5 shrink-0">
          <Badge variant={pass === null ? 'neutral' : pass ? 'pass' : 'fail'} size="sm">
            {pass === null ? 'Not assessed' : pass ? 'Pass' : 'Fail'}
          </Badge>
          {limited && (
            <Badge variant="warning" size="sm">Limited</Badge>
          )}
        </div>
      </div>

      <div className="flex items-baseline gap-2">
        <span className="font-heading font-bold text-3xl text-text-primary leading-none tabular-nums tracking-tight">
          {value}
        </span>
        {subvalue && (
          <span className="text-xs text-text-muted font-medium">
            {subvalue}
          </span>
        )}
      </div>

      {/* Progress bar when applicable */}
      {progress != null && (
        <div className="flex flex-col gap-1.5">
          <div className="h-2 w-full bg-bg-elevated rounded-full overflow-hidden border border-border-subtle">
            <div
              className={`h-full rounded-full transition-all duration-700 ${
                pass
                  ? 'bg-gradient-to-r from-primary to-pass'
                  : 'bg-gradient-to-r from-fail to-amber-500'
              }`}
              style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
            />
          </div>
          <div className="flex justify-between items-center text-[10px] text-text-muted">
            <span>0%</span>
            <span className="font-medium text-text-secondary">Goal: 80–100%</span>
            <span>100%</span>
          </div>
        </div>
      )}

      <p className="text-xs text-text-secondary leading-relaxed border-t border-border-subtle pt-3 mt-auto">
        {explanation}
      </p>
    </Card>
  )
}

function StatItem({ label, value }) {
  return (
    <div className="flex flex-col p-3 rounded-lg bg-bg-surface border border-border-subtle">
      <span className="text-[11px] font-semibold text-text-muted uppercase tracking-wider">{label}</span>
      <span className="font-heading font-bold text-base text-text-primary mt-1 tabular-nums">{value}</span>
    </div>
  )
}

export function MetricsPanel({ metrics, exportJobId }) {
  const [exporting, setExporting] = useState(null)
  const [exportError, setExportError] = useState(null)

  async function download(format) {
    if (!exportJobId) return
    setExportError(null)
    setExporting(format)
    try {
      await downloadMetricsExport({ format, jobId: exportJobId })
    } catch {
      setExportError('Could not download metrics.')
    } finally {
      setExporting(null)
    }
  }

  if (!metrics) return null

  const {
    delta_e_improvement,
    de_after_mean,
    conflict_resolution_rate,
    naturalness_preservation,
    boxes_detected,
    conflicts_found,
    auto_clusters,
    inference_ms,
  } = metrics

  const noConflicts = conflicts_found === 0
  const resStatus = resolutionStatus(metrics)
  const isPassDe = passesDeImprovement(metrics)
  const isPassRes = passesResolution(metrics)
  const isPassNat = passesNaturalness(metrics)
  const noRegions = boxes_detected === 0 && noConflicts
  const newConflicts = metrics.conflict_diagnostics?.new_pairs?.length ?? 0
  const allGood = !noRegions && newConflicts === 0 && (noConflicts || isPassRes) && isPassDe && isPassNat

  const cards = [
    {
      label: 'Color Contrast',
      value: noConflicts
        ? 'Already Clear'
        : delta_e_improvement != null
          ? `+${delta_e_improvement.toFixed(1)}`
          : 'Clear',
      subvalue: noConflicts
        ? 'No adjustments needed'
        : isPassDe
          ? 'Clear separation'
          : 'Needs more contrast',
      pass: isPassDe,
      explanation: noConflicts
        ? 'Red and green colors in this image are already distinct under colorblind vision.'
        : isPassDe
          ? 'Red and green colors are now clearly distinguishable under colorblind vision.'
          : 'Contrast between conflicting colors could not be fully increased.',
    },
    {
      label: 'Conflicts Fixed',
      value: noConflicts
        ? '100%'
        : conflict_resolution_rate != null
          ? `${Math.round(conflict_resolution_rate * 100)}%`
          : '100%',
      subvalue: 'of color clashes resolved',
      pass: isPassRes,
      status: resStatus,
      progress: noConflicts ? 100 : (conflict_resolution_rate != null ? Math.round(conflict_resolution_rate * 100) : 100),
      explanation: noConflicts
        ? 'No color clashes were detected in this image.'
        : isPassRes
          ? 'All detected color conflicts have been separated so they no longer blend together.'
          : 'Some color clashes remain close. Adjusting severity may help.',
    },
    {
      label: 'Natural Look',
      value: naturalness_preservation != null
        ? `${naturalness_preservation.toFixed(1)}`
        : '0.0',
      subvalue: (naturalness_preservation ?? 0) < 1.0
        ? 'True to original'
        : isPassNat
          ? 'Minimal change'
          : 'Noticeable shift',
      pass: isPassNat,
      explanation: (naturalness_preservation ?? 0) < 1.0
        ? 'Colors look completely natural and true to the original for normal vision.'
        : isPassNat
          ? 'Adjustments are gentle and preserve the original look for normal vision.'
          : 'Color shift is somewhat noticeable to viewers with normal vision.',
    },
  ]

  const displayCards = noRegions ? cards.map(card => ({
    ...card,
    value: '-',
    subvalue: 'No regions detected',
    pass: null,
    status: undefined,
    progress: null,
    explanation: 'Try a clearer image with readable signs, charts, text or colored regions.',
  })) : cards

  let summaryTitle = 'Analysis complete'
  let summaryText = 'Review the comparison above to see how colors were adjusted.'
  if (noRegions) {
    summaryTitle = 'No regions detected'
    summaryText = 'Try a clearer image with readable signs, charts, text or colored regions.'
  } else if (newConflicts > 0) {
    summaryTitle = `${newConflicts} new color conflict${newConflicts === 1 ? '' : 's'} detected`
    summaryText = 'New color clashes appeared after correction. Review the result before using this image.'
  } else if (noConflicts) {
    summaryTitle = 'No detected color conflicts'
    summaryText = 'No red-green conflicts were detected in the identified regions at these settings.'
  } else if (allGood) {
    summaryTitle = 'All accessibility targets passed'
    summaryText = 'The measured color separation, conflict resolution and naturalness targets were met.'
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Friendly, non-technical summary banner */}
      <div className={`p-4 rounded-xl border flex items-start gap-3.5 ${
        allGood
          ? 'bg-emerald-500/10 border-emerald-500/30'
          : 'bg-primary/10 border-primary/30'
      }`}>
        <div className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
          allGood ? 'bg-emerald-500/20 text-success-icon' : 'bg-primary/20 text-link'
        }`}>
          {allGood ? (
            <CheckCircle2 size={18} aria-hidden="true" />
          ) : (
            <Sparkles size={18} aria-hidden="true" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-heading font-semibold text-text-primary text-sm">
            {summaryTitle}
          </p>
          <p className="text-xs text-text-secondary mt-1 leading-relaxed">
            {summaryText}
          </p>
        </div>
      </div>

      {/* 3 Simple Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {displayCards.map((c) => (
          <MetricCard key={c.label} {...c} />
        ))}
      </div>

      {/* Clean bottom stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatItem label="Areas Checked" value={boxes_detected != null ? `${boxes_detected} region${boxes_detected === 1 ? '' : 's'}` : '-'} />
        <StatItem label="Color Clashes" value={noConflicts ? 'None' : (conflicts_found != null ? `${conflicts_found} found` : 'None')} />
        <StatItem label="Color Palette" value={auto_clusters != null ? `${auto_clusters} colors` : '-'} />
        <StatItem
          label="Speed"
          value={inference_ms != null ? `${(inference_ms / 1000).toFixed(1)}s` : '-'}
        />
      </div>

      {exportJobId && (
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border-subtle">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => download('csv')}
            loading={exporting === 'csv'}
            disabled={exporting != null}
          >
            <Download size={14} aria-hidden="true" />
            Download Data (CSV)
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => download('json')}
            loading={exporting === 'json'}
            disabled={exporting != null}
          >
            Download JSON
          </Button>
          {exportError && <p role="alert" className="text-xs text-fail">{exportError}</p>}
        </div>
      )}
    </div>
  )
}
