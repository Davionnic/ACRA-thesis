import React, { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Download, Trash2, X, Laptop } from 'lucide-react'
import { Button } from '../components/ui/Button'
import { SiteFooter } from '../components/layout/SiteFooter'
import { engineReady, getManifest, prepareEngine, removeEngine } from '../device/engine'
import { clearResults, deleteResult, listResults, saveResult } from '../device/storage'

const views = [['original', 'Original'], ['corrected', 'Corrected'], ['simulated-original', 'Original simulation'], ['simulated-corrected', 'Corrected simulation']]

function ResultView({ record }) {
  const [view, setView] = useState('corrected')
  const [showBoxes, setShowBoxes] = useState(true)
  const [urls, setUrls] = useState({})
  useEffect(() => {
    const created = Object.fromEntries(Object.entries(record.images).map(([name, blob]) => [name, URL.createObjectURL(blob)]))
    setUrls(created)
    return () => Object.values(created).forEach(url => URL.revokeObjectURL(url))
  }, [record])
  return <section className="space-y-5" aria-label="Device result">
    <div className="flex flex-wrap gap-2" aria-label="Image views">
      {views.map(([key, label]) => <Button key={key} variant={view === key ? 'primary' : 'secondary'} onClick={() => setView(key)} aria-pressed={view === key}>{label}</Button>)}
    </div>
    <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={showBoxes} onChange={e => setShowBoxes(e.target.checked)} />Show detection boxes</label>
    <div className="relative w-full overflow-hidden rounded-lg bg-white">
      {urls[view] && <img src={urls[view]} alt={views.find(([key]) => key === view)[1]} className="block w-full h-auto" />}
      {showBoxes && <svg className="absolute inset-0 w-full h-full" viewBox={`0 0 ${record.width} ${record.height}`} aria-label={`${record.boxes.length} detections`}>
        {record.boxes.map((box, i) => <g key={i}>
          <rect x={box.x1} y={box.y1} width={box.x2 - box.x1} height={box.y2 - box.y1} fill="none" stroke={box.class === 'exclude-person' ? '#f97316' : '#0694b9'} strokeWidth={2} vectorEffect="non-scaling-stroke" />
          <text x={box.x1 + 2} y={Math.max(14, box.y1 - 4)} fontSize={Math.max(14, record.width / 70)} fill="#111827" stroke="white" strokeWidth="3" paintOrder="stroke">{box.class} {Math.round(box.conf * 100)}%</text>
        </g>)}
      </svg>}
    </div>
    <div className="flex flex-wrap items-center gap-4 text-sm">
      <a href={urls.corrected} download={`ACRA-${record.name}.png`} className="text-primary underline underline-offset-4">Download corrected image</a>
      <span>{record.boxes.length} regions</span><span>{(record.metrics.inference_ms / 1000).toFixed(1)} seconds on this device</span>
    </div>
    <dl className="grid gap-4 sm:grid-cols-3 text-sm border-y border-border-default py-4">
      <div><dt className="text-text-muted">Color separation gain</dt><dd>{record.metrics.conflicts_found ? record.metrics.delta_e_improvement.toFixed(2) : 'No conflicts detected'}</dd></div>
      <div><dt className="text-text-muted">Original pairs resolved</dt><dd>{record.metrics.conflicts_found ? `${(record.metrics.conflict_resolution_rate * 100).toFixed(1)}%` : 'No scored pairs'}</dd></div>
      <div><dt className="text-text-muted">Naturalness drift</dt><dd>{record.metrics.naturalness_preservation.toFixed(2)}</dd></div>
    </dl>
    <details><summary className="cursor-pointer text-sm text-primary">Labels and confidence</summary><ul className="mt-3 space-y-1 text-sm">{record.boxes.map((box, i) => <li key={i}>{box.class} · {(box.conf * 100).toFixed(1)}%</li>)}</ul></details>
  </section>
}

export default function DevicePage() {
  const [manifest, setManifest] = useState(null)
  const [ready, setReady] = useState(false)
  const [records, setRecords] = useState([])
  const [selected, setSelected] = useState(null)
  const [file, setFile] = useState(null)
  const [severity, setSeverity] = useState(1)
  const [busy, setBusy] = useState('')
  const [progress, setProgress] = useState(0)
  const [status, setStatus] = useState('Checking offline preparation')
  const [error, setError] = useState('')
  const [processor, setProcessor] = useState('')
  const controller = useRef(null)
  const worker = useRef(null)
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    Promise.all([getManifest(), listResults()]).then(async ([info, saved]) => {
      if (!mounted.current) return
      setManifest(info); setRecords(saved)
      const available = await engineReady(info)
      if (mounted.current) { setReady(available); setStatus(available ? 'Offline ready' : 'Prepare this device while connected') }
    }).catch(err => { if (mounted.current) setError(err.message) })
    const expire = setInterval(() => listResults().then(saved => {
      if (!mounted.current) return
      setRecords(saved)
      setSelected(current => current?.expiresAt <= Date.now() ? null : current)
    }).catch(err => { if (mounted.current) setError(err.message) }), 60000)
    return () => { mounted.current = false; clearInterval(expire); controller.current?.abort(); worker.current?.terminate() }
  }, [])

  async function prepare() {
    setError(''); setBusy('download'); setProgress(0); setStatus('Downloading offline files')
    controller.current = new AbortController()
    const current = controller.current
    try {
      await prepareEngine(manifest, current.signal, percent => { if (mounted.current && controller.current === current) setProgress(percent) })
      if (mounted.current) { setReady(true); setStatus('Offline ready') }
    } catch (err) { if (mounted.current && controller.current === current) setError(err.name === 'AbortError' ? 'Download cancelled. You can resume preparation.' : err.message) }
    finally { if (mounted.current && controller.current === current) setBusy('') }
  }

  function cancel() {
    controller.current?.abort()
    worker.current?.terminate(); worker.current = null
    setBusy(''); setStatus(ready ? 'Offline ready' : 'Preparation cancelled')
  }

  async function process() {
    if (!file || busy) return
    setError(''); setBusy('process'); setProgress(0); setStatus('Starting device processing')
    const engine = worker.current || new Worker('/device/worker.js', { type: 'module' })
    worker.current = engine
    engine.onerror = () => { setError('The device engine stopped. Close other heavy tabs and try again.'); setBusy(''); engine.terminate(); worker.current = null }
    engine.onmessage = async ({ data }) => {
      if (!mounted.current) return
      if (data.type === 'progress') { setProgress(data.percent); setStatus(data.title) }
      if (data.type === 'processor') setProcessor(data.value)
      if (data.type === 'error') { setError(data.message); setBusy(''); engine.terminate(); worker.current = null }
      if (data.type === 'result') {
        const result = { ...data.record, name: file.name, severity, model: 'v124', createdAt: Date.now() }
        try {
          const saved = await saveResult(result)
          if (mounted.current) { setSelected(saved); setRecords(await listResults()); setStatus('Saved on this device') }
        } catch (err) {
          if (mounted.current) { setSelected(result); setError(`${err.message} Download this result before leaving.`) }
        } finally { if (mounted.current) { setProgress(100); setBusy('') } }
      }
    }
    try { const image = await file.arrayBuffer(); engine.postMessage({ image, severity }, [image]) }
    catch (err) { setError(err.message); setBusy('') }
  }

  async function erase(id) {
    try {
      await deleteResult(id); setRecords(await listResults())
      if (selected?.id === id) setSelected(null)
    } catch (err) { setError(err.message) }
  }

  return <div className="min-h-dvh bg-bg-base text-text-primary px-5 py-8 sm:px-8">
    <main className="max-w-5xl mx-auto space-y-8">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border-default pb-5">
        <h1 className="text-2xl sm:text-3xl font-semibold flex items-center gap-3"><Laptop aria-hidden="true" />This device</h1>
        <Link to="/dashboard" className="text-sm text-primary underline underline-offset-4">Cloud workspace</Link>
      </header>
      <p className="text-text-secondary max-w-2xl">Process public visual materials with this device’s processor. Images and results stay in this browser profile. Anyone using the same profile can open them.</p>
      <section aria-label="Offline preparation" className="space-y-4 border-b border-border-default pb-6">
        <p role="status" aria-live="polite" className="font-medium">{status}{processor ? ` · ${processor}` : ''}</p>
        {!ready && <p className="text-sm text-text-secondary">Sign in online once, then download the engine here. Preparation needs about {manifest ? Math.ceil((manifest.files.reduce((s, f) => s + f.bytes, manifest.model.bytes)) / 1048576) : '200'} MB. Open this page again after preparation to use ACRA offline.</p>}
        <div className="flex flex-wrap gap-3">
          {!ready && <Button onClick={prepare} disabled={!!busy || !manifest}><Download size={16} />Prepare offline use</Button>}
          {!ready && <Link to="/" className="text-primary underline self-center text-sm">Sign in</Link>}
          {ready && <Button variant="secondary" disabled={!!busy} onClick={async () => {
            try { worker.current?.terminate(); worker.current = null; await removeEngine(); setReady(false); setStatus('Offline engine removed') }
            catch (err) { setError(err.message) }
          }}>Remove offline engine</Button>}
          {busy && <Button variant="secondary" onClick={cancel}><X size={16} />Cancel</Button>}
        </div>
        {busy && <progress className="w-full accent-primary" value={progress} max="100" aria-label={status} />}
        {error && <p role="alert" className="text-orange-300 text-sm break-words">{error}</p>}
      </section>
      <section aria-label="Process an image" className="space-y-5">
        <h2 className="text-xl font-semibold">Analyze an image</h2>
        <label className="block text-sm">Image file
          <input className="block mt-2 max-w-full text-sm file:mr-3 file:rounded file:border file:border-border-default file:bg-bg-elevated file:px-4 file:py-3 file:text-text-primary" type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/bmp,image/tiff" disabled={!!busy} onChange={e => {
            const chosen = e.target.files?.[0]
            if (chosen?.size > 10 * 1024 * 1024) { setError('Choose an image under 10 MB.'); setFile(null); return }
            setFile(chosen || null); setError('')
          }} />
        </label>
        <label className="block text-sm max-w-sm">Deutan severity · {Math.round(severity * 100)}%
          <input className="block w-full mt-3 accent-primary" type="range" min="0" max="1" step="0.05" value={severity} disabled={!!busy} onChange={e => setSeverity(Number(e.target.value))} />
        </label>
        <Button onClick={process} disabled={!ready || !file || !!busy} loading={busy === 'process'}>Analyze on this device</Button>
      </section>
      {selected && <ResultView record={selected} />}
      <section aria-label="Device storage" className="space-y-4 border-t border-border-default pt-6">
        <div className="flex flex-wrap gap-3 justify-between items-center"><h2 className="text-xl font-semibold">Device storage</h2><Button variant="secondary" disabled={!!busy || !records.length} onClick={async () => {
          if (!window.confirm('Delete every result stored on this device?')) return
          try { await clearResults(); setRecords([]); setSelected(null) } catch (err) { setError(err.message) }
        }}>Delete all results</Button></div>
        <p className="text-sm text-text-secondary">Results expire after 24 hours and are removed when ACRA next checks storage. Download images you want to keep. Clearing browser data removes the engine and local results. This workspace uses device storage independently of your cloud account.</p>
        {!records.length && <p className="text-sm text-text-muted">Your processed images will appear here.</p>}
        <ul className="divide-y divide-border-default">{records.map(record => <li key={record.id} className="py-3 flex items-center justify-between gap-3">
          <button className="text-left min-w-0 text-sm hover:text-primary focus-visible:outline-primary" disabled={!!busy} onClick={() => setSelected(record)}><span className="block truncate max-w-[65vw] sm:max-w-md">{record.name}</span><span className="text-text-muted">{new Date(record.createdAt).toLocaleString()}</span></button>
          <Button variant="ghost" aria-label={`Delete ${record.name}`} disabled={!!busy} onClick={() => erase(record.id)}><Trash2 size={18} /></Button>
        </li>)}</ul>
      </section>
      <SiteFooter />
    </main>
  </div>
}
