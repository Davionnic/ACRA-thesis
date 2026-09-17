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
import { imageFeedback } from '../lib/imageFeedback'
import { effectiveSeverity } from '../lib/processDefaults'
import { SectionHeading, StatsPanel, WorkspacesCard, CVDBreakdown } from '../components/dashboard/Panels'
import {
  AlertCircle, RefreshCw, Plus, Info,
} from 'lucide-react'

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
            <StatsPanel jobs={jobs} />
          </div>
        )}

        <div className="animate-slide-up stagger-3 grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 flex flex-col">
            {!result ? (
              <Card className="p-6 flex flex-col flex-1">
                <SectionHeading
                  title="Single analyze"
                  sub="Upload one image to find and fix red-green conflicts"
                />

                <form onSubmit={handleSubmit} className="flex flex-col flex-1 gap-5" aria-busy={processing}>
                  <UploadZone file={file} onFile={setFile} disabled={processing || !isApiConfigured} grow />

                  {!file && (
                    <ul className="text-xs text-text-muted flex flex-col gap-1 list-disc pl-5">
                      <li>Use public visual material: posters, signs, charts, maps or infographics.</li>
                      <li>Take the photo straight on, well lit, with the whole material in frame.</li>
                      <li>Photos of people or scenery have nothing for ACRA to fix.</li>
                    </ul>
                  )}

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

                {(() => {
                  const fb = imageFeedback(result)
                  if (!fb) return null
                  const warn = fb.level === 'warn'
                  return (
                    <div className={`flex items-start gap-3 p-4 rounded-lg text-sm border ${warn ? 'bg-amber-500/10 border-amber-500/30 text-amber-200' : 'bg-info/10 border-info/30 text-info'}`} role="status">
                      {warn ? <AlertCircle size={16} className="shrink-0 mt-0.5" aria-hidden="true" /> : <Info size={16} className="shrink-0 mt-0.5" aria-hidden="true" />}
                      <div>
                        <p className="font-medium">{fb.title}</p>
                        <p className="text-xs mt-0.5 opacity-90">{fb.text}</p>
                      </div>
                    </div>
                  )
                })()}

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
            <WorkspacesCard />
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
