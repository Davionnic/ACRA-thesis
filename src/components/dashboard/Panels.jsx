import React from 'react'
import { Card } from '../ui/Card'

// Shared by the Dashboard and Bulk pages. `jobs` is anything shaped like a
// /jobs row: metrics, cvd_type, severity, expires_at.

// "Pass" means more than 80% of the red-green conflicts were resolved.
export function summarize(jobs) {
  const withMetrics = jobs.filter((j) => j.metrics)
  if (!withMetrics.length) return { passRate: null, avgDe: null }
  return {
    passRate: withMetrics.filter((j) => j.metrics.conflict_resolution_rate > 0.8).length / withMetrics.length,
    avgDe: withMetrics.reduce((s, j) => s + (j.metrics.delta_e_improvement ?? 0), 0) / withMetrics.length,
  }
}

export function SectionHeading({ title, sub }) {
  return (
    <div className="mb-4">
      <div className="flex items-center gap-2.5">
        <div className="w-0.5 h-4 rounded-full bg-primary/60 shrink-0" aria-hidden="true" />
        <h2 className="font-heading font-semibold text-base text-text-primary">{title}</h2>
      </div>
      {sub && <p className="text-sm text-text-muted mt-0.5 ml-3">{sub}</p>}
    </div>
  )
}

function StatItem({ label, value, sub, accentColor }) {
  return (
    <div
      className="flex flex-col p-3 rounded-lg"
      style={{
        background: 'rgba(255,255,255,0.025)',
        borderLeft: `2px solid ${accentColor}`,
      }}
    >
      <span className="text-[10px] text-text-muted uppercase tracking-wide">{label}</span>
      <span className="font-heading font-bold text-2xl text-text-primary leading-tight mt-0.5">{value}</span>
      {sub && <span className="text-[10px] text-text-secondary mt-0.5">{sub}</span>}
    </div>
  )
}

export function StatsPanel({ jobs, title = 'Overview', activeLabel = 'Active Jobs', activeSub = 'last 24 h' }) {
  const { passRate, avgDe } = summarize(jobs)
  if (jobs.length === 0) return null
  return (
    <Card className="p-4 flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <div className="w-1 h-4 rounded-full bg-primary/60 shrink-0" aria-hidden="true" />
        <h2 className="font-heading font-semibold text-sm text-text-primary">{title}</h2>
      </div>
      {/* Four across on anything wider than a phone. Stacked in a narrow
          sidebar these four tiles were taller than the upload card next to
          them, which is what was stretching it. */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <StatItem label="Total Analyses" value={jobs.length} accentColor="rgba(6,148,185,0.7)" />
        <StatItem
          label="Pass Rate"
          value={passRate != null ? `${(passRate * 100).toFixed(0)}%` : '-'}
          sub="conflict resolution"
          accentColor="rgba(56,189,248,0.7)"
        />
        <StatItem
          label="Avg ΔE Gain"
          value={avgDe != null ? avgDe.toFixed(1) : '-'}
          sub="higher is better"
          accentColor="rgba(52,211,153,0.7)"
        />
        <StatItem
          label={activeLabel}
          value={jobs.filter((j) => new Date(j.expires_at) > new Date()).length}
          sub={activeSub}
          accentColor="rgba(251,191,36,0.7)"
        />
      </div>
    </Card>
  )
}

export function CVDBreakdown({ jobs, title = 'CVD Type Breakdown' }) {
  const deutan = jobs.filter((j) => j.cvd_type === 'deutan')
  if (deutan.length === 0) return null
  const anopia     = deutan.filter((j) => j.severity >= 1.0).length
  const anomaly    = deutan.length - anopia
  const anomalyPct = deutan.length ? (anomaly / deutan.length) * 100 : 0

  return (
    <Card className="p-5">
      <SectionHeading title={title} />
      <div className="flex flex-col gap-3">
        <div className="flex h-7 rounded-lg overflow-hidden gap-px">
          {anomaly > 0 && (
            <div
              className="flex items-center justify-center text-[10px] text-white font-semibold px-2"
              style={{ width: `${anomalyPct}%`, background: 'rgba(249,115,22,0.85)' }}
              title={`Deuteranomaly: ${anomaly}`}
            >
              {anomalyPct > 18 ? anomaly : ''}
            </div>
          )}
          {anopia > 0 && (
            <div
              className="flex-1 flex items-center justify-center text-[10px] text-white font-semibold px-2"
              style={{ background: 'rgb(var(--primary))' }}
              title={`Deuteranopia: ${anopia}`}
            >
              {anopia}
            </div>
          )}
        </div>
        <div className="flex gap-4 text-xs text-text-muted">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full shrink-0" style={{ background: 'rgba(249,115,22,0.85)' }} />
            Deuteranomaly - {anomaly}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-primary shrink-0" />
            Deuteranopia - {anopia}
          </span>
        </div>
      </div>
    </Card>
  )
}

