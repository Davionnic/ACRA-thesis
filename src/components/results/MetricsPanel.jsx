import React, { useState } from 'react'
import { Card } from '../ui/Card'
import { Button } from '../ui/Button'
import { passesDeImprovement, passesResolution, passesNaturalness, resolutionStatus, downloadMetricsExport } from '../../lib/api'
import { Badge } from '../ui/Badge'
import { ArrowDown, Download } from 'lucide-react'

function MetricCard({ label, value, target, pass, status, explanation, lowerIsBetter = false }) {
  const limited = status === 'limited'
  return (
    <Card className="p-5 flex flex-col gap-3">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium text-text-muted uppercase tracking-wide">{label}</p>
        <div className="flex items-center gap-1.5 shrink-0">
          <Badge variant={pass ? 'pass' : 'fail'} size="sm">
            {pass ? 'Pass' : 'Fail'}
          </Badge>
          {limited && (
            <Badge variant="warning" size="sm">Limited</Badge>
          )}
        </div>
      </div>
      <div className="flex items-end gap-2">
        <span className="font-mono text-3xl font-medium text-text-primary leading-none">{value}</span>
        {lowerIsBetter && (
          <ArrowDown size={16} className="text-pass mb-1 shrink-0" aria-label="Lower is better" />
        )}
      </div>
      <p className="text-xs text-text-muted">{target}</p>
      <p className="text-xs text-text-secondary leading-relaxed border-t border-border-subtle pt-3">{explanation}</p>
    </Card>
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
    conflict_resolution_rate,
    naturalness_preservation,
    boxes_detected,
    conflicts_found,
    auto_clusters,
    inference_ms,
  } = metrics

  const noConflicts = conflicts_found === 0
  const resStatus = resolutionStatus(metrics)

  const cards = [
    {
      label: 'Color Separation Gain',
      value: noConflicts ? 'None' : (delta_e_improvement?.toFixed(1) ?? '-'),
      target: '> 15 improvement, or post ≥ 20, or no conflicts',
      pass: passesDeImprovement(metrics),
      explanation: noConflicts
        ? 'No conflicting color pairs detected - image is already CVD-safe.'
        : 'Simulated color-distance gain after re-encoding. Passes if improvement > 15 or mean post-encoding ΔE₀₀ ≥ 20.',
    },
    {
      label: 'Conflicts Resolved',
      value: noConflicts
        ? '100%'
        : conflict_resolution_rate != null
          ? `${(conflict_resolution_rate * 100).toFixed(1)}%`
          : '-',
      target: 'Target: > 80%',
      pass: passesResolution(metrics),
      status: resStatus,
      explanation: noConflicts
        ? 'No conflicting color pairs detected - image is already CVD-safe, so there was nothing to resolve.'
        : resStatus === 'limited'
          ? 'Fails the > 80% target. Limited indicates partial resolution on an image with at least four detected conflicts. Unresolved pairs remain included in the reported result.'
          : 'Color pairs no longer flagged as conflicts after re-encoding (set-difference rate).',
    },
    {
      label: 'Naturalness (ΔE₀₀)',
      value: naturalness_preservation?.toFixed(1) ?? '-',
      target: 'Target: < 12',
      pass: passesNaturalness(metrics),
      explanation: 'Mean CIEDE2000 drift between original and corrected cluster centers - lower means more natural output for normal-vision viewers.',
      lowerIsBetter: true,
    },
  ]

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {cards.map((c) => (
          <MetricCard key={c.label} {...c} />
        ))}
      </div>

      <div className="flex flex-wrap gap-6 px-1">
        <StatItem label="Regions Detected" value={boxes_detected ?? '-'} />
        <StatItem label="Conflicts Found" value={noConflicts ? 'None' : (conflicts_found ?? '-')} />
        <StatItem label="Clusters Used" value={auto_clusters ?? '-'} />
        <StatItem
          label="Inference Time"
          value={inference_ms != null ? `${inference_ms.toFixed(0)} ms` : '-'}
        />
      </div>

      {exportJobId && (
        <div className="flex flex-wrap items-center gap-2 px-1">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => download('csv')}
            loading={exporting === 'csv'}
            disabled={exporting != null}
          >
            <Download size={14} aria-hidden="true" />
            Download CSV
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

function StatItem({ label, value }) {
  return (
    <div className="flex flex-col gap-0.5">
      <p className="text-xs text-text-muted">{label}</p>
      <p className="font-mono text-lg font-medium text-text-primary">{value}</p>
    </div>
  )
}
