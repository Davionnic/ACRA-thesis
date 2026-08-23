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

export function useImageAnalysis({ onSuccess } = {}) {
  const [file, setFile] = useState(null)
  const [settings, setSettings] = useState(DEFAULT_CVD_SETTINGS)
  const [processing, setProcessing] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const [error, setError] = useState(null)
  const [result, setResult] = useState(null)
  const elapsedRef = useRef(null)

  useEffect(() => () => {
    if (elapsedRef.current) clearInterval(elapsedRef.current)
  }, [])

  const reset = useCallback(() => {
    setFile(null)
    setResult(null)
    setError(null)
    setElapsed(0)
  }, [])

  const submit = useCallback(async () => {
    if (!file || !isApiConfigured) return
    setProcessing(true)
    setError(null)
    setResult(null)
    setElapsed(0)
    elapsedRef.current = setInterval(() => setElapsed((p) => p + 100), 100)
    try {
      const job = await processImage(toProcessArgs(file, settings))
      setResult(job)
      onSuccess?.(job)
    } catch (err) {
      setError(mapProcessError(err))
    } finally {
      clearInterval(elapsedRef.current)
      setProcessing(false)
    }
  }, [file, settings, onSuccess])

  return {
    file, setFile,
    settings, setSettings,
    processing, elapsed, error, setError,
    result, reset, submit,
  }
}
