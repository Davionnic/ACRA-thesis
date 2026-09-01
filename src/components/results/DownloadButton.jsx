import React, { useState, useRef, useEffect } from 'react'
import { Download, ChevronDown, Check } from 'lucide-react'
import { Button } from '../ui/Button'
import { downloadFile } from '../../lib/downloadFile'
import { CVD_FILTERS, renderSimulatedBlob } from '../../lib/cvdSimulation'
import { useToast } from '../ui/Toast'

// The two simulated panels are the ORIGINAL and CORRECTED images with an SVG
// colour matrix applied at paint time -- no such file exists on the server,
// which is why only the two real images could be downloaded before. Those two
// entries re-render the effect onto a canvas and save the result.
const VIEWS = [
  { key: 'original',      label: 'Original',                     sim: false, from: 'original' },
  { key: 'corrected',     label: 'Re-encoded',                   sim: false, from: 'corrected' },
  { key: 'original-sim',  label: 'Original — CVD view',          sim: true,  from: 'original' },
  { key: 'corrected-sim', label: 'Re-encoded — CVD view',        sim: true,  from: 'corrected' },
]

export function DownloadButton({ correctedUrl, originalUrl, cvdType = 'deutan', disabled = false }) {
  const [loading, setLoading] = useState(false)
  const [busyKey, setBusyKey] = useState(null)
  const [open, setOpen] = useState(false)
  const wrapRef = useRef(null)
  const toast = useToast()

  useEffect(() => {
    if (!open) return
    function onDown(e) { if (!wrapRef.current?.contains(e.target)) setOpen(false) }
    function onKey(e) { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const urlFor = (from) => (from === 'corrected' ? correctedUrl : originalUrl)

  async function handleDownload() {
    if (!correctedUrl || disabled) return
    setLoading(true)
    try {
      await downloadFile(correctedUrl, 'acra-corrected.jpg')
    } catch (err) {
      toast(err.message || 'Download failed.', 'error')
    } finally {
      setLoading(false)
    }
  }

  async function handleView(view) {
    const url = urlFor(view.from)
    if (!url) return
    setBusyKey(view.key)
    try {
      if (!view.sim) {
        await downloadFile(url, `acra-${view.from}.jpg`)
      } else {
        const matrix = CVD_FILTERS[cvdType] ?? CVD_FILTERS.deutan
        const blob = await renderSimulatedBlob(url, matrix)
        const objectUrl = URL.createObjectURL(blob)
        try {
          const a = document.createElement('a')
          a.href = objectUrl
          a.download = `acra-${view.from}-${cvdType}.png`
          a.rel = 'noopener'
          document.body.appendChild(a); a.click(); a.remove()
        } finally {
          setTimeout(() => URL.revokeObjectURL(objectUrl), 1000)
        }
      }
      setOpen(false)
    } catch (err) {
      toast(err.message || 'Could not prepare that image.', 'error')
    } finally {
      setBusyKey(null)
    }
  }

  return (
    <div className="relative inline-flex items-stretch gap-px" ref={wrapRef}>
      <Button
        variant="primary"
        onClick={handleDownload}
        loading={loading}
        disabled={disabled || !correctedUrl}
        aria-label="Download corrected image"
      >
        <Download size={16} aria-hidden="true" />
        Download Corrected Image
      </Button>

      <Button
        variant="primary"
        onClick={() => setOpen((v) => !v)}
        disabled={disabled || (!correctedUrl && !originalUrl)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Choose which view to download"
        className="px-2"
      >
        <ChevronDown size={16} aria-hidden="true" />
      </Button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full mt-2 z-30 min-w-[16rem] rounded-lg overflow-hidden shadow-card"
          style={{
            background: 'var(--menu-bg, #111c33)',
            border: '1px solid var(--menu-border, rgba(255,255,255,0.12))',
          }}
        >
          <p className="px-3 pt-2 pb-1 text-xs text-text-muted">Download</p>
          {VIEWS.map((v) => {
            const available = !!urlFor(v.from)
            return (
              <button
                key={v.key}
                role="menuitem"
                type="button"
                disabled={!available || busyKey !== null}
                onClick={() => handleView(v)}
                className="w-full text-left px-3 py-2 text-sm text-text-primary hover:bg-white/10
                           disabled:opacity-50 disabled:hover:bg-transparent flex items-center justify-between gap-3"
              >
                <span>{v.label}</span>
                {busyKey === v.key
                  ? <span className="text-xs text-text-muted">Preparing…</span>
                  : <Check size={14} className="opacity-0" aria-hidden="true" />}
              </button>
            )
          })}
          <p className="px-3 pb-2 pt-1 text-[11px] text-text-muted leading-snug">
            CVD views are rendered in your browser as PNG.
          </p>
        </div>
      )}
    </div>
  )
}
