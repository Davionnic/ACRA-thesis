import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { AppShell } from '../components/layout/AppShell'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Modal } from '../components/ui/Modal'
import { ExpiryCountdown, ExpiryWarningBanner } from '../components/ui/ExpiryCountdown'
import { ImageComparison } from '../components/results/ImageComparison'
import { CompareSlider } from '../components/results/CompareSlider'
import { MetricsPanel } from '../components/results/MetricsPanel'
import { FeedbackNote } from '../components/results/FeedbackNote'
import { DownloadButton } from '../components/results/DownloadButton'
import { Skeleton } from '../components/ui/Skeleton'
import { useToast } from '../components/ui/Toast'
import { deleteJob } from '../lib/api'
import { useJob } from '../hooks/useJob'
import { usePrivateImage } from '../hooks/usePrivateImage'
import { Trash2, AlertTriangle } from 'lucide-react'

export default function ResultsPage() {
  const { jobId } = useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const { job: storedJob, loading, notFound, error, expired } = useJob(jobId)
  const originalUrl = usePrivateImage(expired ? null : storedJob?.original_url)
  const correctedUrl = usePrivateImage(expired ? null : storedJob?.corrected_url)
  const job = storedJob && { ...storedJob, original_url: originalUrl, corrected_url: correctedUrl }

  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    if (error && !notFound) toast('Failed to load job.', 'error')
  }, [error, notFound, toast])

  async function handleDelete() {
    setDeleting(true)
    try {
      await deleteJob(jobId)
      toast('Analysis deleted.', 'success')
      navigate('/dashboard')
    } catch {
      toast('Failed to delete. Please try again.', 'error')
    } finally {
      setDeleting(false)
      setShowDeleteModal(false)
    }
  }

  if (loading) {
    return (
      <AppShell>
        <div className="max-w-5xl mx-auto flex flex-col gap-8" aria-busy="true">
          <Skeleton className="h-8 w-48" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Skeleton className="h-64" />
            <Skeleton className="h-64" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => <Skeleton key={i} className="h-36" />)}
          </div>
        </div>
      </AppShell>
    )
  }

  if (notFound) {
    return (
      <AppShell>
        <div className="max-w-xl mx-auto mt-16 text-center">
          <Card className="p-8 flex flex-col items-center gap-4">
            <AlertTriangle size={40} className="text-fail" aria-hidden="true" />
            <h1 className="font-heading font-semibold text-xl text-text-primary">Result not found</h1>
            <p className="text-text-muted text-sm">This result has expired or does not exist.</p>
            <Button variant="secondary" onClick={() => navigate('/dashboard')}>
              Back to Dashboard
            </Button>
          </Card>
        </div>
      </AppShell>
    )
  }

  const cvdType = job?.cvd_type ?? 'deutan'
  const severity = job?.severity !== undefined ? Number(job.severity) : 1.0
  const isDeutan = cvdType === 'deutan'
  const isDichromat = severity >= 1.0
  const cvdLabel = isDeutan
    ? (isDichromat ? 'Deuteranopia' : `Deuteranomaly (${Math.round(severity * 100)}%)`)
    : (isDichromat ? 'Protanopia' : `Protanomaly (${Math.round(severity * 100)}%)`)

  return (
    <AppShell>
      <div className="max-w-5xl mx-auto flex flex-col gap-8">

        {expired && (
          <div className="flex items-center gap-3 px-4 py-3 bg-amber-500/10 border border-amber-500/30 rounded-lg text-warning text-sm">
            <AlertTriangle size={16} className="shrink-0" aria-hidden="true" />
            Images have expired and been deleted. Metrics are still available below.
          </div>
        )}

        {!expired && (
          <ExpiryWarningBanner
            expiresAt={job?.expires_at}
            downloadUrl={job?.corrected_url}
            downloadName="acra-corrected.png"
          />
        )}

        {job && <FeedbackNote result={job} />}

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-heading font-bold text-2xl text-text-primary" tabIndex={-1}>
              Analysis Results
            </h1>
            <p className="font-mono text-xs text-text-muted mt-1">{jobId}</p>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            {job?.expires_at && <ExpiryCountdown expiresAt={job.expires_at} />}
            <DownloadButton
              correctedUrl={job?.corrected_url}
              originalUrl={job?.original_url}
              cvdType={cvdType}
              severity={severity}
              disabled={expired}
            />
            <Button
              variant="danger"
              size="sm"
              onClick={() => setShowDeleteModal(true)}
              aria-label="Delete this analysis"
            >
              <Trash2 size={15} aria-hidden="true" />
              Delete
            </Button>
          </div>
        </div>

        <Card className="p-5">
          <ImageComparison
            originalUrl={job?.original_url}
            correctedUrl={job?.corrected_url}
            boxes={job?.boxes ?? []}
            expired={expired}
            cvdType={cvdType}
            severity={severity}
          />
        </Card>

        {!expired && job?.original_url && job?.corrected_url && (
          <Card className="p-5">
            <CompareSlider
              beforeSrc={job.original_url}
              afterSrc={job.corrected_url}
              cvdLabel={cvdLabel}
              cvdType={cvdType}
              severity={severity}
            />
          </Card>
        )}

        <section aria-labelledby="metrics-heading">
          <h2 id="metrics-heading" className="font-heading font-semibold text-lg text-text-primary mb-4">
            Quality Metrics
          </h2>
          <MetricsPanel metrics={job?.metrics} exportJobId={job?.job_id} />
        </section>

        <div className="flex flex-wrap gap-3 pb-4">
          <DownloadButton
              correctedUrl={job?.corrected_url}
              originalUrl={job?.original_url}
              cvdType={cvdType}
              severity={severity}
              disabled={expired}
            />
          <Button
            variant="ghost"
            onClick={() => setShowDeleteModal(true)}
            className="text-fail hover:text-fail"
          >
            <Trash2 size={15} aria-hidden="true" />
            Delete This Result
          </Button>
        </div>
      </div>

      <Modal
        open={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        title="Delete analysis?"
      >
        <p className="text-text-secondary text-sm mb-6">
          This will immediately delete both images. This cannot be undone.
        </p>
        <div className="flex justify-end gap-3">
          <Button variant="secondary" onClick={() => setShowDeleteModal(false)}>
            Cancel
          </Button>
          <Button variant="danger" loading={deleting} onClick={handleDelete}>
            Delete
          </Button>
        </div>
      </Modal>
    </AppShell>
  )
}
