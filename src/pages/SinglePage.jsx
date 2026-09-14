import React, { useState, useEffect } from 'react'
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
import { ExpiryCountdown, ExpiryWarningBanner } from '../components/ui/ExpiryCountdown'
import { Modal } from '../components/ui/Modal'
import { ShortcutsHelp, useShortcutsHelp } from '../components/ui/ShortcutsHelp'
import { useToast } from '../components/ui/Toast'
import { deleteJob, isApiConfigured } from '../lib/api'
import { useAnalysis } from '../lib/AnalysisContext'
import { effectiveSeverity } from '../lib/processDefaults'
import { ScanSearch, RefreshCw, Plus, Trash2, AlertCircle } from 'lucide-react'

export default function SinglePage() {
  const toast = useToast()
  const help = useShortcutsHelp()
  // State lives in AnalysisProvider, above the router, so leaving this page
  // for another tab no longer cancels the run or loses the result.
  const {
    file, setFile, settings, setSettings,
    processing, elapsed, error, result, delta,
    createAnother, rerun, submit,
  } = useAnalysis('single')

  const [showDelete, setShowDelete] = useState(false)
  const [deleting,   setDeleting]   = useState(false)

  function handleSubmit(e) {
    e.preventDefault()
    submit()
  }

  async function handleDelete() {
    if (!result) return
    setDeleting(true)
    try {
      await deleteJob(result.job_id)
      toast('Results deleted.', 'success')
      createAnother()
    } catch {
      toast('Failed to delete.', 'error')
    } finally {
      setDeleting(false)
      setShowDelete(false)
    }
  }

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

  const isDeutan = settings.cvd_type !== 'protan'
  const isDichromat = settings.cvd_subtype === 'deuteranopia' || (settings.severity ?? 0) >= 1.0
  const cvdLabel = isDeutan
    ? (isDichromat ? 'Deuteranopia' : `Deuteranomaly (${Math.round((settings.severity ?? 0.8) * 100)}%)`)
    : (isDichromat ? 'Protanopia' : `Protanomaly (${Math.round((settings.severity ?? 0.8) * 100)}%)`)

  return (
    <AppShell>
      <div className="max-w-5xl mx-auto flex flex-col gap-8">

        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="font-heading font-bold text-2xl text-text-primary flex items-center gap-2" tabIndex={-1}>
              <ScanSearch size={24} className="text-primary" aria-hidden="true" />
              Single Image Analysis
            </h1>
            <div className="spectrum-line w-16 mt-1.5" aria-hidden="true" />
            <p className="text-sm text-text-muted mt-1">
              Focused workspace for one image - review panels, tweak CVD settings, re-run. Press <kbd className="font-mono text-[10px] px-1 py-0.5 rounded border border-border-default">?</kbd> for shortcuts.
            </p>
          </div>
          {result && (
            <div className="flex items-center gap-2 flex-wrap">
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
            </div>
          )}
        </div>

        {!result && (
          <Card className="p-6">
            <form onSubmit={handleSubmit} className="flex flex-col gap-6" aria-busy={processing}>
              <UploadZone file={file} onFile={setFile} disabled={processing || !isApiConfigured} />

              {file && !processing && (
                <CVDControls values={settings} onChange={setSettings} disabled={!isApiConfigured} />
              )}

              {processing && <ProcessingStatus elapsed={elapsed} />}

              {processing && (
                <div className="flex items-start gap-2 p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs">
                  <AlertCircle size={13} className="shrink-0 mt-0.5" aria-hidden="true" />
                  <span>Analysis running - do not navigate away or the process will be interrupted.</span>
                </div>
              )}

              {error && (
                <div className="flex items-start gap-3 p-4 rounded-lg bg-orange-500/10 border border-orange-500/30 text-orange-300 text-sm">
                  <AlertCircle size={16} className="shrink-0 mt-0.5" aria-hidden="true" />
                  <p>{error}</p>
                </div>
              )}

              {file && !processing && (
                <Button type="submit" variant="primary" fullWidth disabled={!isApiConfigured}>
                  Analyze Image
                </Button>
              )}
            </form>
          </Card>
        )}

        {result && (
          <div className="flex flex-col gap-8 animate-fade-in">

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 flex-wrap">
                {result?.expires_at && (
                  <ExpiryCountdown expiresAt={result.expires_at} />
                )}
                <ResultMeta fileName={file?.name} settings={settings} jobId={result.job_id} />
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <DownloadButton
                  correctedUrl={result?.corrected_url}
                  originalUrl={result?.original_url}
                  cvdType={result?.cvd_type ?? settings?.cvd_type ?? 'deutan'}
                  severity={effectiveSeverity(settings)}
                />
                <Button variant="danger" size="sm" onClick={() => setShowDelete(true)}>
                  <Trash2 size={14} aria-hidden="true" />
                  Delete
                </Button>
              </div>
            </div>

            <ExpiryWarningBanner
              expiresAt={result.expires_at}
              downloadUrl={result.corrected_url}
              downloadName={`acra_${file?.name || 'corrected'}`}
            />

            {delta && <MetricDeltaBanner delta={delta} />}

            {processing && <ProcessingStatus elapsed={elapsed} compact />}

            <Card className={`p-5 ${processing ? 'opacity-60 pointer-events-none' : ''}`}>
              <FourPanelView
                originalUrl={result.original_url}
                correctedUrl={result.corrected_url}
                boxes={result.boxes ?? []}
                cvdType={result.cvd_type || settings.cvd_type || 'deutan'}
                cvdLabel={cvdLabel}
                severity={effectiveSeverity(settings)}
              />
            </Card>

            <Card className="p-5">
              <CompareSlider
                beforeSrc={result.original_url}
                afterSrc={result.corrected_url}
                cvdType={result.cvd_type || settings.cvd_type || 'deutan'}
                cvdLabel={cvdLabel}
                severity={effectiveSeverity(settings)}
              />
            </Card>

            <Card className="p-5">
              <h2 className="font-heading font-semibold text-base text-text-primary mb-4">
                Adjust & re-run
              </h2>
              <CVDControls
                values={settings}
                onChange={setSettings}
                disabled={processing || !isApiConfigured}
              />
            </Card>

            <div className="flex flex-col gap-4">
              <h2 className="font-heading font-semibold text-lg text-text-primary">
                Quality Metrics
              </h2>
              <MetricsPanel metrics={result?.metrics} />
            </div>

            <StickyResultActions>
              <DownloadButton
                correctedUrl={result?.corrected_url}
                originalUrl={result?.original_url}
                cvdType={result?.cvd_type ?? settings?.cvd_subtype ?? 'deutan'}
              />
              <Button
                variant="secondary"
                onClick={rerun}
                disabled={!file || !isApiConfigured || processing}
                loading={processing}
                title="Re-run analysis on the current image (R)"
              >
                <RefreshCw size={15} aria-hidden="true" />
                Re-run Analysis
              </Button>
              <Button
                variant="secondary"
                onClick={createAnother}
                disabled={processing}
                title="Upload a different image (N)"
              >
                <Plus size={15} aria-hidden="true" />
                Create Another
              </Button>
              <Button variant="ghost" className="text-orange-400 hover:text-orange-300" onClick={() => setShowDelete(true)}>
                <Trash2 size={15} aria-hidden="true" />
                Delete results
              </Button>
            </StickyResultActions>
          </div>
        )}
      </div>

      <Modal open={showDelete} onClose={() => setShowDelete(false)} title="Delete results?">
        <p className="text-text-secondary text-sm mb-6">
          This will immediately delete the result images. This cannot be undone.
        </p>
        <div className="flex justify-end gap-3">
          <Button variant="secondary" onClick={() => setShowDelete(false)}>Cancel</Button>
          <Button variant="danger" loading={deleting} onClick={handleDelete}>Delete</Button>
        </div>
      </Modal>

      <ShortcutsHelp open={help.open} onClose={help.close} />
    </AppShell>
  )
}
