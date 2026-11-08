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

// Type scale used across the dashboard, so every level reads differently:
//   page title  h1  text-3xl bold      (page header)
//   section     h2  text-lg semibold   (SectionHeading)
//   field       h3  text-sm semibold   (FieldLabel)
//   body / hint     text-sm / text-xs, secondary / muted
export function SectionHeading({ title, sub, action, className = 'mb-5' }) {
  return (
    <div className={`flex items-start justify-between gap-4 flex-wrap ${className}`}>
      <div className="min-w-0">
        <h2 className="font-heading font-semibold text-lg leading-tight tracking-tight text-text-primary">{title}</h2>
        {sub && <p className="text-sm text-text-secondary mt-1">{sub}</p>}
      </div>
      {action && <div className="shrink-0 pt-0.5">{action}</div>}
    </div>
  )
}

// A numbered form step: "(1) Image". Makes the order of the form obvious
// without adding more cards.
export function FieldLabel({ step, title, hint, id }) {
  return (
    <div className="flex items-start gap-2.5">
      {step != null && (
        <span
          className="mt-px flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/15 text-[11px] font-semibold text-link tabular-nums"
          aria-hidden="true"
        >
          {step}
        </span>
      )}
      <div className="min-w-0">
        <h3 id={id} className="font-heading font-semibold text-sm leading-5 text-text-primary">{title}</h3>
        {hint && <p className="text-xs text-text-muted mt-0.5">{hint}</p>}
      </div>
    </div>
  )
}

function StatItem({ label, value, sub, accentColor, loading = false }) {
  return (
    <div
      className="flex flex-col p-3 rounded-lg"
      style={{
        background: 'rgba(255,255,255,0.025)',
        borderLeft: `2px solid ${accentColor}`,
      }}
    >
      <span className="text-xs font-medium text-text-secondary">{label}</span>
      <span aria-hidden={loading || undefined} className={`font-heading font-bold text-2xl text-text-primary leading-tight mt-1 tabular-nums ${loading ? 'shimmer rounded w-16 text-transparent select-none' : ''}`}>{loading ? '\u00a0' : value}</span>
      {sub && <span className="text-xs text-text-muted mt-0.5">{sub}</span>}
    </div>
  )
}

export function StatsPanel({ jobs, title = 'Overview', activeLabel = 'Active Jobs', activeSub = 'last 24 h', loading = false }) {
  const { passRate, avgDe } = summarize(jobs)
  if (!loading && jobs.length === 0) return null
  return (
    <Card className="p-4 flex flex-col gap-3">
      <h2 className="font-heading font-semibold text-sm text-text-secondary">{title}</h2>
      {/* Four across on anything wider than a phone. Stacked in a narrow
          sidebar these four tiles were taller than the upload card next to
          them, which is what was stretching it. */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <StatItem loading={loading} label="Total Analyses" value={jobs.length} accentColor="rgba(6,148,185,0.7)" />
        <StatItem loading={loading}
          label="Pass Rate"
          value={passRate != null ? `${(passRate * 100).toFixed(0)}%` : '-'}
          sub="conflict resolution"
          accentColor="rgba(56,189,248,0.7)"
        />
        <StatItem loading={loading}
          label="Avg ΔE Gain"
          value={avgDe != null ? avgDe.toFixed(1) : '-'}
          sub="higher is better"
          accentColor="rgba(52,211,153,0.7)"
        />
        <StatItem loading={loading}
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
              className="flex items-center justify-center text-[10px] text-black font-semibold px-2"
              style={{ width: `${anomalyPct}%`, background: 'rgba(249,115,22,0.85)' }}
              title={`Deuteranomaly: ${anomaly}`}
            >
              {anomalyPct > 18 ? anomaly : ''}
            </div>
          )}
          {anopia > 0 && (
            <div
              className="flex-1 flex items-center justify-center text-[10px] text-black font-semibold px-2"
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

