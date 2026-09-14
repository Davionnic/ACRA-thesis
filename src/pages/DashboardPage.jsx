import React, { useState, useEffect, useRef, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { AppShell } from '../components/layout/AppShell'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { UploadZone } from '../components/upload/UploadZone'
import { CVDControls } from '../components/upload/CVDControls'
import { ProcessingStatus } from '../components/upload/ProcessingStatus'
import { FourPanelView } from '../components/results/FourPanelView'
import { CompareSlider } from '../components/results/CompareSlider'
import { MetricsPanel } from '../components/results/MetricsPanel'
import { DownloadButton } from '../components/results/DownloadButton'
import { ResultMeta, MetricDeltaBanner } from '../components/results/ResultMeta'
import { StickyResultActions } from '../components/results/StickyResultActions'
import { JobCard } from '../components/history/JobCard'
import { ExpiryWarningBanner } from '../components/ui/ExpiryCountdown'
import { ShortcutsHelp, useShortcutsHelp } from '../components/ui/ShortcutsHelp'
import { HowToVideoCard } from '../components/ui/HowToVideo'
import { getJobs, isApiConfigured } from '../lib/api'
import { useAnalysis } from '../lib/AnalysisContext'
import { effectiveSeverity } from '../lib/processDefaults'
import { MAX_FILES } from '../lib/BulkContext'
import {
  AlertCircle, Layers, RefreshCw, Plus, ScanSearch, ArrowRight,
} from 'lucide-react'

function SectionHeading({ title, sub }) {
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

function StatsPanel({ jobs, passRate, avgDe }) {
  if (jobs.length === 0) return null
  return (
    <Card className="p-4 flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <div className="w-1 h-4 rounded-full bg-primary/60 shrink-0" aria-hidden="true" />
        <h2 className="font-heading font-semibold text-sm text-text-primary">Overview</h2>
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
          label="Active Jobs"
          value={jobs.filter((j) => new Date(j.expires_at) > new Date()).length}
          sub="last 24 h"
          accentColor="rgba(251,191,36,0.7)"
        />
      </div>
    </Card>
  )
}

function QuickActionsCard() {
  const actions = [
    { to: '/single', icon: ScanSearch, label: 'Single Analysis', desc: 'Focused one-image workspace' },
    { to: '/bulk',   icon: Layers,     label: 'Bulk Processing',  desc: `Up to ${MAX_FILES} images` },
  ]
  return (
    <Card className="p-4 flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <div className="w-1 h-4 rounded-full bg-accent/60 shrink-0" aria-hidden="true" />
        <h2 className="font-heading font-semibold text-sm text-text-primary">Workspaces</h2>
      </div>
      <p className="text-[11px] text-text-muted -mt-1">
        Dashboard is your hub + quick try. Use Single for deep review, Bulk for batches.
      </p>
      <div className="flex flex-col gap-2">
        {actions.map(({ to, icon: Icon, label, desc }) => (
          <Link
            key={to}
            to={to}
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-150 hover:-translate-y-0.5 group"
            style={{
              background: 'rgba(255,255,255,0.025)',
              border: '1px solid rgba(255,255,255,0.06)',
            }}
          >
            <span className="p-1.5 rounded-md bg-primary/10 text-primary shrink-0 group-hover:bg-primary/20 transition-colors">
              <Icon size={14} aria-hidden="true" />
            </span>
            <span className="flex flex-col min-w-0">
              <span className="text-xs font-medium text-text-primary transition-colors">{label}</span>
              <span className="text-[10px] text-text-muted">{desc}</span>
            </span>
            <ArrowRight size={12} className="ml-auto text-text-muted group-hover:text-text-secondary transition-colors shrink-0" aria-hidden="true" />
          </Link>
        ))}
      </div>
    </Card>
  )
}

function CVDBreakdown({ jobs }) {
  const deutan = jobs.filter((j) => j.cvd_type === 'deutan')
  if (deutan.length === 0) return null
  const anopia     = deutan.filter((j) => j.severity >= 1.0).length
  const anomaly    = deutan.length - anopia
  const anomalyPct = deutan.length ? (anomaly / deutan.length) * 100 : 0

  return (
    <Card className="p-5">
      <SectionHeading title="CVD Type Breakdown" />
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

export default function DashboardPage() {
  const [jobs,        setJobs]        = useState([])
  const [jobsLoading, setJobsLoading] = useState(true)
  const help = useShortcutsHelp()

  const analysis = useAnalysis('dashboard')
  const {
    file, setFile, settings, setSettings,
    processing, elapsed, error, setError, result, delta,
    createAnother, rerun, submit,
  } = analysis

  // The analysis state outlives this page now, so entering the dashboard has
  // to clear it deliberately -- that is the "click Home and get a clean
  // dashboard" behaviour. A run still in flight is left alone: wiping it would
  // throw away work the user is waiting for.
  const analysisRef = useRef(analysis)
  analysisRef.current = analysis
  useEffect(() => {
    if (!analysisRef.current.processing) analysisRef.current.createAnother()
  }, [])

  // Refresh the recent-jobs list whenever a new job lands.
  useEffect(() => {
    if (result?.job_id) getJobs().then(setJobs).catch(() => {})
  }, [result?.job_id])

  useEffect(() => {
    getJobs()
      .then(setJobs)
      .catch(() => {})
      .finally(() => setJobsLoading(false))
  }, [])

  useEffect(() => {
    function onKey(e) {
      const tag = e.target?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || e.target?.isContentEditable) return
      if (!result || processing) return
      if (e.key === 'r' || e.key === 'R') { e.preventDefault(); rerun() }
      if (e.key === 'n' || e.key === 'N') { e.preventDefault(); createAnother() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [result, processing, rerun, createAnother])

  function handleSubmit(e) {
    e.preventDefault()
    submit()
  }

  const recentJobs  = jobs.slice(0, 4)
  const withMetrics = jobs.filter((j) => j.metrics)
  const passRate    = withMetrics.length
    ? withMetrics.filter((j) => j.metrics.conflict_resolution_rate > 0.8).length / withMetrics.length
    : null
  const avgDe = withMetrics.length
    ? withMetrics.reduce((s, j) => s + (j.metrics.delta_e_improvement ?? 0), 0) / withMetrics.length
    : null

  const isDeutan = settings.cvd_type !== 'protan'
  const isDichromat = settings.cvd_subtype === 'deuteranopia' || (settings.severity ?? 0) >= 1.0
  const cvdLabel = isDeutan
    ? (isDichromat ? 'Deuteranopia' : `Deuteranomaly (${Math.round((settings.severity ?? 0.8) * 100)}%)`)
    : (isDichromat ? 'Protanopia' : `Protanomaly (${Math.round((settings.severity ?? 0.8) * 100)}%)`)

  return (
    <AppShell>
      <div className="max-w-5xl mx-auto flex flex-col gap-6">

        <div className="animate-slide-up stagger-1">
          <h1 className="font-heading font-bold text-2xl text-text-primary" tabIndex={-1}>
            ACRA Lab
          </h1>
          <div className="spectrum-line w-16 mt-1.5" aria-hidden="true" />
          <p className="text-sm text-text-muted mt-1">
            Hub for stats, recent work, and a quick single-image try. Press <kbd className="font-mono text-[10px] px-1 py-0.5 rounded border border-border-default">?</kbd> for shortcuts.
          </p>
        </div>

        {!jobsLoading && (
          <div className="animate-slide-up stagger-2">
            <StatsPanel jobs={jobs} passRate={passRate} avgDe={avgDe} />
          </div>
        )}

        <div className="animate-slide-up stagger-3 grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 flex flex-col">
            {!result ? (
              <Card className="p-6 flex flex-col flex-1">
                <SectionHeading
                  title="Quick analyze"
                  sub="Try one image here - open Single Analysis for a focused workspace"
                />

                <form onSubmit={handleSubmit} className="flex flex-col flex-1 gap-5" aria-busy={processing}>
                  <UploadZone file={file} onFile={setFile} disabled={processing || !isApiConfigured} grow />

                  {file && (
                    <CVDControls values={settings} onChange={setSettings} disabled={processing || !isApiConfigured} />
                  )}

                  {processing && <ProcessingStatus elapsed={elapsed} />}

                  {error && (
                    <div className="flex items-start gap-3 p-4 rounded-lg bg-orange-500/10 border border-orange-500/30 text-orange-300 text-sm">
                      <AlertCircle size={16} className="shrink-0 mt-0.5" aria-hidden="true" />
                      <div className="flex-1">
                        <p>{error}</p>
                        <button
                          type="button"
                          onClick={() => setError(null)}
                          className="underline mt-1 text-orange-400 hover:text-orange-300"
                        >
                          Try again
                        </button>
                      </div>
                    </div>
                  )}

                  {file && !processing && (
                    <Button type="submit" variant="primary" fullWidth disabled={!isApiConfigured}>
                      Analyze Image
                    </Button>
                  )}
                </form>
              </Card>
            ) : (
              <Card className="p-6 flex flex-col gap-5 flex-1 relative">
                <div className="flex items-start justify-between flex-wrap gap-3">
                  <SectionHeading title="Analysis Results" />
                  <ResultMeta fileName={file?.name} settings={settings} jobId={result.job_id} />
                </div>

                <ExpiryWarningBanner
                  expiresAt={result.expires_at}
                  downloadUrl={result.corrected_url}
                  downloadName={`acra_${file?.name || 'corrected'}`}
                />

                {delta && <MetricDeltaBanner delta={delta} />}

                {processing && (
                  <div className="sticky top-2 z-20">
                    <ProcessingStatus elapsed={elapsed} compact />
                  </div>
                )}

                <div className={processing ? 'opacity-60 pointer-events-none transition-opacity' : ''}>
                  <FourPanelView
                    originalUrl={result.original_url}
                    correctedUrl={result.corrected_url}
                    boxes={result.boxes ?? []}
                    cvdType={result.cvd_type || settings.cvd_type || 'deutan'}
                    cvdLabel={cvdLabel}
                    severity={effectiveSeverity(settings)}
                  />
                </div>

                <CompareSlider
                  beforeSrc={result.original_url}
                  afterSrc={result.corrected_url}
                  cvdType={result.cvd_type || settings.cvd_type || 'deutan'}
                  cvdLabel={cvdLabel}
                  severity={effectiveSeverity(settings)}
                />

                <CVDControls
                  values={settings}
                  onChange={setSettings}
                  disabled={processing || !isApiConfigured}
                />

                <StickyResultActions>
                  <DownloadButton
                    correctedUrl={result?.corrected_url}
                    originalUrl={result?.original_url}
                    cvdType={result?.cvd_type ?? settings.cvd_type ?? 'deutan'}
                    severity={effectiveSeverity(settings)}
                  />
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={rerun}
                    disabled={!file || !isApiConfigured || processing}
                    loading={processing}
                    title="Re-run analysis on the current image (R)"
                  >
                    <RefreshCw size={14} aria-hidden="true" />
                    Re-run Analysis
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={createAnother}
                    disabled={processing}
                    title="Upload a different image (N)"
                  >
                    <Plus size={14} aria-hidden="true" />
                    Create Another
                  </Button>
                </StickyResultActions>

                <div className="mt-2 pt-6 border-t border-border-default">
                  <SectionHeading title="Quality Metrics" />
                  <MetricsPanel metrics={result.metrics} />
                </div>
              </Card>
            )}
          </div>

          <div className="flex flex-col gap-4">
            <HowToVideoCard />
            <QuickActionsCard />
          </div>
        </div>

        {!jobsLoading && jobs.length > 0 && (
          <div className="animate-slide-up stagger-3">
            <CVDBreakdown jobs={jobs} />
          </div>
        )}

        <div className="animate-slide-up stagger-4">
          <div className="flex items-center justify-between mb-4">
            <div>
              <div className="flex items-center gap-2.5">
                <div className="w-0.5 h-4 rounded-full bg-primary/60 shrink-0" aria-hidden="true" />
                <h2 className="font-heading font-semibold text-base text-text-primary">Recent Analyses</h2>
              </div>
              <p className="text-xs text-text-muted mt-0.5 ml-3">Last 24 hours</p>
            </div>
            {jobs.length > 4 && (
              <Link to="/history" className="text-sm text-primary hover:text-primary-hover transition-colors">
                View all
              </Link>
            )}
          </div>

          {jobsLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[1, 2].map((i) => (
                <div key={i} className="rounded-lg h-48 animate-pulse" style={{ background: 'rgba(255,255,255,0.04)' }} aria-hidden="true" />
              ))}
            </div>
          ) : recentJobs.length === 0 ? (
            <Card className="flex flex-col items-center gap-4 py-14 px-6 text-center">
              <div>
                <p className="font-heading font-semibold text-text-primary">No analyses yet</p>
                <p className="text-sm text-text-muted mt-1">Upload an image above to get started</p>
              </div>
            </Card>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {recentJobs.map((job) => (
                <JobCard key={job.job_id} job={job} compact />
              ))}
            </div>
          )}
        </div>

      </div>
      <ShortcutsHelp open={help.open} onClose={help.close} />
    </AppShell>
  )
}
