import { useState, useRef, useEffect, useCallback } from 'react'
import { processImage, isApiConfigured } from '../lib/api'
import { DEFAULT_CVD_SETTINGS, toProcessArgs } from '../lib/processDefaults'

function mapProcessError(err) {
  const status = err.response?.status
  if (status === 400) return err.response?.data?.detail ?? 'Invalid input. Please check your file.'
  if (status === 500) return 'Server error. Please try again in a moment.'
  if (!status) return 'Network error. Check your connection and try again.'
  return 'An unexpected error occurred.'
}

function metricDelta(prev, next) {
  if (!prev || !next) return null
  const de = (next.delta_e_improvement ?? 0) - (prev.delta_e_improvement ?? 0)
  const cr = (next.conflict_resolution_rate ?? 0) - (prev.conflict_resolution_rate ?? 0)
  const nat = (next.naturalness_preservation ?? 0) - (prev.naturalness_preservation ?? 0)
  return { de, cr, nat }
}

/** Stage label driven by elapsed time so long runs feel less stalled. */
export function stageLabelForElapsed(ms) {
  if (ms < 1500) return 'Uploading image…'
  if (ms < 5000) return 'Normalizing & CVD simulation…'
  if (ms < 12000) return 'CNN region detection…'
  if (ms < 22000) return 'Clustering & conflict detection…'
  if (ms < 35000) return 'Re-encoding colors…'
  return 'Finishing reconstruction…'
}

export function useImageAnalysis({ onSuccess } = {}) {
  const [file, setFile] = useState(null)
  const [settings, setSettings] = useState(DEFAULT_CVD_SETTINGS)
  const [processing, setProcessing] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const [error, setError] = useState(null)
  const [result, setResult] = useState(null)
  const [delta, setDelta] = useState(null)
  const elapsedRef = useRef(null)
  const prevMetricsRef = useRef(null)

  useEffect(() => () => {
    if (elapsedRef.current) clearInterval(elapsedRef.current)
  }, [])

  /** Clear results and file so the user can upload a different image. */
  const createAnother = useCallback(() => {
    setFile(null)
    setResult(null)
    setError(null)
    setElapsed(0)
    setDelta(null)
    prevMetricsRef.current = null
  }, [])

  const submit = useCallback(async ({ keepResult = false } = {}) => {
    if (!file || !isApiConfigured) return
    setProcessing(true)
    setError(null)
    setElapsed(0)
    setDelta(null)

    if (!keepResult) {
      setResult(null)
      prevMetricsRef.current = null
    }

    elapsedRef.current = setInterval(() => setElapsed((p) => p + 100), 100)
    try {
      const job = await processImage(toProcessArgs(file, settings))
      const prev = keepResult ? prevMetricsRef.current : null
      setResult(job)
      setDelta(keepResult ? metricDelta(prev, job.metrics) : null)
      prevMetricsRef.current = job.metrics ?? null
      onSuccess?.(job)
    } catch (err) {
      setError(mapProcessError(err))
    } finally {
      clearInterval(elapsedRef.current)
      setProcessing(false)
    }
  }, [file, settings, onSuccess])

  /** Re-process the current image; keeps panels visible while running. */
  const rerun = useCallback(() => {
    if (!file || processing) return
    return submit({ keepResult: true })
  }, [file, processing, submit])

  return {
    file, setFile,
    settings, setSettings,
    processing, elapsed, error, setError,
    result,
    delta,
    stageLabel: stageLabelForElapsed(elapsed),
    reset: createAnother,
    createAnother,
    submit: () => submit({ keepResult: false }),
    rerun,
  }
}
