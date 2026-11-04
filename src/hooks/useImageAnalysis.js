import { useState, useRef, useEffect, useCallback } from 'react'
import { processImage, isApiConfigured } from '../lib/api'
import { DEFAULT_CVD_SETTINGS, toProcessArgs } from '../lib/processDefaults'
import { processErrorMessage } from '../lib/connection'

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
  const [upload, setUpload] = useState(null)
  const [deviceProgress, setDeviceProgress] = useState(null)
  const abortRef = useRef(null)
  const elapsedRef = useRef(null)
  const prevMetricsRef = useRef(null)

  useEffect(() => () => {
    if (elapsedRef.current) clearInterval(elapsedRef.current)
    abortRef.current?.abort()
  }, [])

  /** Clear results and file so the user can upload a different image. */
  const createAnother = useCallback(() => {
    setFile(null)
    setResult(null)
    setError(null)
    setElapsed(0)
    setDelta(null)
    setUpload(null)
    setDeviceProgress(null)
    prevMetricsRef.current = null
  }, [])

  const submit = useCallback(async ({ keepResult = false } = {}) => {
    if (!file || !isApiConfigured || abortRef.current) return
    const controller = new AbortController()
    abortRef.current = controller
    setProcessing(true)
    setError(null)
    setElapsed(0)
    setDelta(null)
    setDeviceProgress(null)
    setUpload({ loaded: 0, total: file.size, percent: 0 })

    if (!keepResult) {
      setResult(null)
      prevMetricsRef.current = null
    }

    elapsedRef.current = setInterval(() => setElapsed((p) => p + 100), 100)
    try {
      const job = await processImage(toProcessArgs(file, settings), {
        signal: controller.signal, onUploadProgress: setUpload,
        onDeviceProgress: progress => { setUpload(null); setDeviceProgress(progress) },
      })
      const prev = keepResult ? prevMetricsRef.current : null
      setResult(job)
      setDelta(keepResult ? metricDelta(prev, job.metrics) : null)
      prevMetricsRef.current = job.metrics ?? null
      onSuccess?.(job)
    } catch (err) {
      setError(processErrorMessage(err))
    } finally {
      clearInterval(elapsedRef.current)
      setProcessing(false)
      abortRef.current = null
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
    upload, deviceProgress, cancel: () => abortRef.current?.abort(),
    result,
    delta,
    stageLabel: stageLabelForElapsed(elapsed),
    reset: createAnother,
    createAnother,
    submit: () => submit({ keepResult: false }),
    rerun,
  }
}
