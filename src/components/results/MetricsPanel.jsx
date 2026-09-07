import React, { useState } from 'react'
import { Card } from '../ui/Card'
import { passesDeImprovement, passesResolution, passesNaturalness } from '../../lib/api'
import { Badge } from '../ui/Badge'
import { ArrowDown, ChevronDown, ChevronUp } from 'lucide-react'

function MetricCard({ label, value, target, pass, explanation, lowerIsBetter = false }) {
  return (
    <Card className="p-5 flex flex-col gap-3">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium text-text-muted uppercase tracking-wide">{label}</p>
        <Badge variant={pass ? 'pass' : 'fail'} size="sm">
          {pass ? 'Pass' : 'Fail'}
        </Badge>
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

export function MetricsPanel({ metrics }) {
  const [showDiagnostics, setShowDiagnostics] = useState(false)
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
  const diagnostics = metrics.conflict_diagnostics

  const noConflicts = conflicts_found === 0

  const cards = [
    {
      label: 'Color Separation Gain',
      value: noConflicts ? 'None' : (delta_e_improvement?.toFixed(1) ?? '—'),
      target: '> 15 improvement, or post ≥ 20, or no conflicts',
      pass: passesDeImprovement(metrics),
      explanation: noConflicts
        ? 'No conflicting color pairs detected — image is already CVD-safe.'
        : 'Simulated color-distance gain after re-encoding. Passes if improvement > 15 or mean post-encoding ΔE₀₀ ≥ 20.',
    },
    {
      label: 'Conflicts Resolved',
      value: noConflicts
        ? 'None'
        : conflict_resolution_rate != null
          ? `${(conflict_resolution_rate * 100).toFixed(1)}%`
          : '—',
      target: 'Target: > 80%',
      pass: passesResolution(metrics),
      explanation: noConflicts
        ? 'No conflicting color pairs detected — image is already CVD-safe.'
        : 'Color pairs no longer flagged as conflicts after re-encoding (set-difference rate).',
    },
    {
      label: 'Naturalness (ΔE₀₀)',
      value: naturalness_preservation?.toFixed(1) ?? '—',
      target: 'Target: < 12',
      pass: passesNaturalness(metrics),
      explanation: 'Mean CIEDE2000 drift between original and corrected cluster centers — lower means more natural output for normal-vision viewers.',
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
        <StatItem label="Regions Detected" value={boxes_detected ?? '—'} />
        <StatItem label="Conflicts Found" value={noConflicts ? 'None' : (conflicts_found ?? '—')} />
        <StatItem label="Clusters Used" value={auto_clusters ?? '—'} />
        <StatItem
          label="Inference Time"
          value={inference_ms != null ? `${inference_ms.toFixed(0)} ms` : '—'}
        />
      </div>

      {diagnostics && (
        <div className="border border-border-subtle rounded-lg overflow-hidden">
          <button
            type="button"
            className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left hover:bg-surface-raised transition-colors"
            onClick={() => setShowDiagnostics((visible) => !visible)}
            aria-expanded={showDiagnostics}
          >
            <span className="text-sm font-medium text-text-primary">Conflict diagnostics</span>
            {showDiagnostics
              ? <ChevronUp size={16} aria-hidden="true" />
              : <ChevronDown size={16} aria-hidden="true" />}
          </button>

          {showDiagnostics && <ConflictDiagnostics diagnostics={diagnostics} />}
        </div>
      )}
    </div>
  )
}

function ConflictDiagnostics({ diagnostics }) {
  const details = diagnostics.pair_details ?? []
  const formatPair = (pair) => pair?.length === 2 ? `(${pair[0]}, ${pair[1]})` : '—'

  return (
    <div className="border-t border-border-subtle px-4 py-4 flex flex-col gap-4">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <StatItem label="Detected" value={diagnostics.detected_conflicts ?? diagnostics.before_pairs?.length ?? 0} />
        <StatItem label="Sent to re-encoding" value={diagnostics.sent_to_reencoding ?? diagnostics.before_pairs?.length ?? 0} />
        <StatItem label="Resolved" value={diagnostics.resolved_pairs?.length ?? 0} />
        <StatItem label="Unresolved" value={diagnostics.unresolved_pairs?.length ?? 0} />
      </div>

      <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs text-text-secondary">
        <span>Before: {diagnostics.before_pairs?.length ?? 0} pairs</span>
        <span>After: {diagnostics.after_pairs?.length ?? 0} pairs</span>
        <span>New: {diagnostics.new_pairs?.length ?? 0} pairs</span>
        <span>40-pair cap: {diagnostics.conflict_cap_reached ? 'reached' : 'not reached'}</span>
      </div>

      {details.length > 0 ? (
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="text-text-muted border-b border-border-subtle">
              <tr>
                <th className="py-2 pr-4 font-medium">Pair</th>
                <th className="py-2 pr-4 font-medium">Before ΔE</th>
                <th className="py-2 pr-4 font-medium">After ΔE</th>
                <th className="py-2 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {details.map((item) => (
                <tr key={`${item.pair?.[0]}-${item.pair?.[1]}`} className="border-b border-border-subtle last:border-0">
                  <td className="py-2 pr-4 font-mono text-text-primary">{formatPair(item.pair)}</td>
                  <td className="py-2 pr-4 font-mono text-text-secondary">{item.de_before?.toFixed(2) ?? '—'}</td>
                  <td className="py-2 pr-4 font-mono text-text-secondary">{item.de_after?.toFixed(2) ?? '—'}</td>
                  <td className="py-2 text-text-secondary">
                    {item.resolved ? 'Resolved' : item.new_conflict ? 'New conflict' : 'Unresolved'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="text-xs text-text-muted">No conflict pairs were recorded for this analysis.</p>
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
