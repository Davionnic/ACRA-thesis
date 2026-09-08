import React, { useState, useRef, useEffect } from 'react'
import { Download, ChevronDown, Check } from 'lucide-react'
import { Button } from '../ui/Button'
import { downloadFile } from '../../lib/downloadFile'
import { VIEWS, saveView } from '../../lib/downloadViews'
import { useToast } from '../ui/Toast'

export function DownloadButton({ correctedUrl, originalUrl, cvdType = 'deutan', severity = 1.0, disabled = false }) {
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
    setBusyKey(view.key)
    try {
      await saveView(view, { originalUrl, correctedUrl, cvdType, severity })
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
            background: 'var(--menu-bg)',
            border: '1px solid var(--menu-border)',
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
                className="menu-item w-full text-left px-3 py-2 text-sm text-text-primary
                           disabled:opacity-50 flex items-center justify-between gap-3"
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
