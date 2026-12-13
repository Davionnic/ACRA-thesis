import React, { useState, useEffect, useMemo, useRef } from 'react'
import { Link } from 'react-router-dom'
import { AppShell } from '../components/layout/AppShell'
import { Card } from '../components/ui/Card'
import { SkeletonCard } from '../components/ui/Skeleton'
import { Button } from '../components/ui/Button'
import { UploadZone } from '../components/upload/UploadZone'
import { CVDControls } from '../components/upload/CVDControls'
import { UploadTips } from '../components/upload/UploadTips'
import { ProcessingStatus } from '../components/upload/ProcessingStatus'
import { FourPanelView } from '../components/results/FourPanelView'
import { MetricsPanel } from '../components/results/MetricsPanel'
import { DownloadButton } from '../components/results/DownloadButton'
import { ResultMeta, MetricDeltaBanner } from '../components/results/ResultMeta'
import { StickyResultActions } from '../components/results/StickyResultActions'
import { JobCard } from '../components/history/JobCard'
import { ExpiryWarningBanner } from '../components/ui/ExpiryCountdown'
import { ShortcutsHelp, useShortcutsHelp } from '../components/ui/ShortcutsHelp'
import { HowToLink } from '../components/ui/HowTo'
import { getJobs, isApiConfigured } from '../lib/api'
import { useAnalysis } from '../lib/AnalysisContext'
import { usePrivateImage } from '../hooks/usePrivateImage'
import { FeedbackNote } from '../components/results/FeedbackNote'
import { effectiveSeverity } from '../lib/processDefaults'
import { SectionHeading, FieldLabel, StatsPanel, CVDBreakdown } from '../components/dashboard/Panels'
import {
  AlertCircle, RefreshCw, Plus, Clock,
} from 'lucide-react'

export default function DashboardPage() {
  const [jobs,        setJobs]        = useState([])
  const [jobsLoading, setJobsLoading] = useState(true)
  const help = useShortcutsHelp()

  const analysis = useAnalysis('dashboard')
  const {
    file, setFile, settings, setSettings,
    processing, elapsed, error, setError, result: storedResult, delta, upload, deviceProgress, cancel,
    createAnother, rerun, submit, stageLabel,
  } = analysis
  const originalUrl = usePrivateImage(storedResult?.original_url)
  const correctedUrl = usePrivateImage(storedResult?.corrected_url)
  // Memoized so the object keeps its identity between renders; otherwise the
  // keyboard-shortcut effect below would re-subscribe on every render.
  const result = useMemo(
    () => storedResult && { ...storedResult, original_url: originalUrl, corrected_url: correctedUrl },
    [storedResult, originalUrl, correctedUrl],
  )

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
      <div className="max-w-5xl mx-auto flex flex-col gap-8">

        <header className="animate-slide-up stagger-1">
          <h1 className="font-heading font-bold text-3xl tracking-tight text-text-primary" tabIndex={-1}>
            ACRA Lab
          </h1>
          <div className="spectrum-line w-16 mt-2" aria-hidden="true" />
          <p className="text-[15px] leading-relaxed text-text-secondary mt-3 max-w-2xl">
            Analyze an image for red-green conflicts, then review your recent results.
          </p>
          <p className="text-xs text-text-muted mt-1.5">
            Press <kbd className="font-mono text-[10px] px-1.5 py-0.5 rounded border border-border-default bg-bg-elevated">?</kbd> for keyboard shortcuts.
          </p>
        </header>

        {jobsLoading ? (
          <div aria-busy="true" aria-label="Loading overview"><StatsPanel jobs={[]} loading /></div>
        ) : (
          <div className="animate-slide-up stagger-2">
            <StatsPanel jobs={jobs} />
          </div>
        )}

        {/* One column, not a 2/3 + 1/3 split. The right column only ever held
            the tutorial card, and a respondent said the upload area, the
            instructions and the video were "all competing for attention at
            once". The video is a text link in the heading row now. */}
        <div className="animate-slide-up stagger-3 flex flex-col">
            {!result ? (
              <Card className="p-6 sm:p-7 flex flex-col flex-1">
                <SectionHeading
                  title="Single analyze"
                  sub="Upload one image to find and fix red-green conflicts."
                  action={<HowToLink />}
                  className="mb-6"
                />

                <form onSubmit={handleSubmit} className="flex flex-col flex-1 gap-6" aria-busy={processing}>
                  <section className="flex flex-col gap-3" aria-labelledby="step-image">
                    <FieldLabel
                      id="step-image"
                      step={1}
                      title="Image"
                      hint={file ? null : 'A poster, sign, map or infographic works best.'}
                    />
                    <UploadZone file={file} onFile={setFile} disabled={processing || !isApiConfigured} grow />
                    {!file && <UploadTips className="mt-1" />}
                  </section>

                  {file && (
                    <section className="flex flex-col gap-3 pt-6 border-t border-border-subtle" aria-labelledby="step-vision">
                      <FieldLabel
                        id="step-vision"
                        step={2}
                        title="Vision type"
                        hint="The color vision deficiency to simulate and correct for."
                      />
                      <CVDControls values={settings} onChange={setSettings} disabled={processing || !isApiConfigured} showLabel={false} />
                    </section>
                  )}

                  {processing && <ProcessingStatus elapsed={elapsed} upload={upload} deviceProgress={deviceProgress} label={stageLabel} onCancel={cancel} />}

                  {error && (
                    <div className="flex items-start gap-3 p-4 rounded-lg bg-orange-500/10 border border-orange-500/30 text-fail text-sm">
                      <AlertCircle size={16} className="shrink-0 mt-0.5" aria-hidden="true" />
                      <div className="flex-1">
                        <p>{error}</p>
                        <button
                          type="button"
                          onClick={() => setError(null)}
                          className="underline mt-1 text-fail hover:text-fail"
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
                  <SectionHeading title="Analysis results" className="" />
                  <ResultMeta fileName={file?.name} settings={settings} jobId={result.job_id} />
                </div>

                <ExpiryWarningBanner
                  expiresAt={result.expires_at}
                  downloadUrl={result.corrected_url}
                  downloadName={`acra_${file?.name || 'corrected'}`}
                />

                {delta && <MetricDeltaBanner delta={delta} />}

                <FeedbackNote result={result} />

                {processing && (
                  <div className="sticky top-2 z-20">
                    <ProcessingStatus elapsed={elapsed} upload={upload} deviceProgress={deviceProgress} onCancel={cancel} compact />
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
                  <SectionHeading title="Quality metrics" sub="How well the correction separates conflicting colors." />
                  <MetricsPanel metrics={result.metrics} exportJobId={result.job_id} />
                </div>
              </Card>
            )}
        </div>

        {!jobsLoading && jobs.length > 0 && (
          <div className="animate-slide-up stagger-3">
            <CVDBreakdown jobs={jobs} />
          </div>
        )}

        <div className="animate-slide-up stagger-4">
          <SectionHeading
            title="Recent analyses"
            sub="Results are kept for 24 hours."
            action={jobs.length > 4 && (
              <Link to="/history" className="text-sm font-medium text-link hover:underline underline-offset-4">
                View all
              </Link>
            )}
          />

          {jobsLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4" aria-busy="true" aria-label="Loading recent analyses">
              {[1, 2].map((i) => (
                <SkeletonCard key={i} compact />
              ))}
            </div>
          ) : recentJobs.length === 0 ? (
            <Card className="flex flex-col items-center justify-center gap-3.5 py-12 px-6 text-center border-dashed border-border-default/80 bg-bg-surface/50">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-link border border-primary/20 shadow-sm" aria-hidden="true">
                <Clock size={22} strokeWidth={1.75} />
              </div>
              <div className="max-w-md">
                <p className="font-heading font-semibold text-text-primary text-base">No recent analyses</p>
                <p className="text-xs text-text-muted mt-1 leading-relaxed">
                  Your corrected posters, charts, and infographics will appear here for 24 hours with downloadable results and CVD metrics.
                </p>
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
