import React, { useEffect, useRef, useState } from 'react'
import { Button } from '../ui/Button'
import { Skeleton } from '../ui/Skeleton'
import { engineReady, getManifest, prepareEngine, removeEngine } from '../../device/engine'
import { stopDeviceEngine } from '../../device/jobs'
import { setProcessingMode, useProcessingMode } from '../../device/mode'
import { useAnalysis } from '../../lib/AnalysisContext'
import { useBulk } from '../../lib/BulkContext'

export function OfflineSettings({ signedIn }) {
  const mode = useProcessingMode()
  const analysis = useAnalysis('dashboard')
  const bulk = useBulk()
  const [manifest, setManifest] = useState(null)
  const [ready, setReady] = useState(false)
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState('')
  const controller = useRef(null)
  const mounted = useRef(false)
  const processing = analysis.processing || bulk.running

  useEffect(() => {
    mounted.current = true
    getManifest().then(async info => {
      const available = await engineReady(info)
      if (mounted.current) { setManifest(info); setReady(available) }
    }).catch(err => { if (mounted.current) setError(err.message) })
    return () => { mounted.current = false; controller.current?.abort() }
  }, [])

  async function toggleMode() {
    if ((analysis.file || bulk.queue.length) && !window.confirm('Switch processing location? Selected images and the batch queue will be cleared. Saved results stay in Storage.')) return
    if (mode === 'device') { setProcessingMode('server'); return }
    if (ready) { setProcessingMode('device'); return }
    await prepare()
  }

  async function prepare() {
    setError(''); setBusy(true); setProgress(0)
    controller.current = new AbortController()
    try {
      await prepareEngine(manifest, controller.current.signal, value => { if (mounted.current) setProgress(value) })
      if (mounted.current) { setReady(true); setProcessingMode('device') }
    } catch (err) {
      if (mounted.current) setError(err.name === 'AbortError' ? 'Preparation cancelled. You can resume the download.' : err.message)
    } finally { if (mounted.current) setBusy(false) }
  }

  async function remove() {
    setError('')
    try {
      stopDeviceEngine()
      await removeEngine()
      setReady(false)
      if (mode === 'device') setProcessingMode('server')
    } catch (err) { setError(err.message) }
  }

  const megabytes = manifest && Math.ceil(manifest.files.reduce((sum, file) => sum + file.bytes, manifest.model.bytes) / 1048576)
  return <div className="space-y-4">
    <label className="flex items-center justify-between gap-4 min-h-11 text-sm text-text-primary cursor-pointer">
      <span>Processing mode <strong className="ml-2">{mode === 'device' ? 'Offline' : 'Online'}</strong></span>
      <span className="relative flex items-center h-11 w-12 shrink-0">
        <input type="checkbox" role="switch" aria-label="Offline processing" checked={mode === 'device'}
          onChange={toggleMode} disabled={busy || processing || !manifest || (!ready && !signedIn)}
          className="peer absolute inset-0 w-full h-full cursor-pointer opacity-0 disabled:cursor-wait" />
        <span aria-hidden="true" className="pointer-events-none relative h-6 w-11 rounded-full border border-border-default bg-bg-elevated peer-checked:bg-primary peer-focus-visible:ring-2 peer-focus-visible:ring-primary peer-focus-visible:ring-offset-2 peer-disabled:opacity-50 after:absolute after:top-[3px] after:left-[3px] after:h-4 after:w-4 after:rounded-full after:bg-text-secondary after:transition-transform peer-checked:after:translate-x-5 peer-checked:after:bg-white" />
      </span>
    </label>
    <p className="text-sm text-text-secondary">Online uses the ACRA server. Offline uses this device's processor with the same Single analyze and Bulk screens. Turning Offline on for the first time prepares this device with a download of about {megabytes || '200'} MB.</p>
    {!manifest && !error
      ? <div role="status" aria-label="Checking offline availability"><Skeleton className="h-5 w-40" /></div>
      : <p className="text-sm font-medium text-text-primary" role="status">{busy ? `Preparing offline use · ${progress}%` : ready ? 'Offline ready' : 'Offline engine not prepared'}</p>}
    <div className="flex flex-wrap gap-3">
      {busy && <Button variant="secondary" onClick={() => controller.current?.abort()}>Cancel download</Button>}
      {ready && <Button variant="secondary" onClick={remove} disabled={busy || processing}>Remove offline engine</Button>}
    </div>
    {busy && <progress className="w-full accent-primary" max="100" value={progress} aria-label="Offline preparation" />}
    <p className="text-xs text-text-muted">Storage shows the selected location. Offline results stay in this browser profile, accessible to anyone using it. They expire after 24 hours, with cleanup when ACRA checks storage. Clearing site data removes them and the engine.</p>
    {!signedIn && <p className="text-sm text-text-secondary">Sign in online to prepare or update the engine. Prepared devices can keep processing offline.</p>}
    {error && <p role="alert" className="text-sm text-fail break-words">{error}</p>}
  </div>
}
