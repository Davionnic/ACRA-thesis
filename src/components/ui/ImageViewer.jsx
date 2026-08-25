import React, { useState, useEffect, useRef, useId, useMemo } from 'react'
import { createPortal } from 'react-dom'
import { Maximize2, X, ZoomIn, ZoomOut, RotateCcw } from 'lucide-react'
import { CLASS_COLORS } from '../../components/results/BoundingBoxCanvas'

function useViewportFit(natSize, open) {
  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 390,
    h: typeof window !== 'undefined' ? window.innerHeight : 844,
  }))

  useEffect(() => {
    if (!open) return
    const update = () => setViewport({ w: window.innerWidth, h: window.innerHeight })
    update()
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [open])

  return useMemo(() => {
    if (!natSize) return null
    const maxW = Math.max(120, viewport.w - 24)
    const maxH = Math.max(120, viewport.h - 88) // toolbar + safe padding
    const scale = Math.min(1, maxW / natSize.w, maxH / natSize.h)
    return { w: Math.round(natSize.w * scale), h: Math.round(natSize.h * scale) }
  }, [natSize, viewport])
}

export function ImageViewer({
  src,
  alt = '',
  className = '',
  style,
  children,
  boxes = [],
  showBoxes = false,
  showLabels = true,
  showConf = false,
  simulated = false,
  filterId = null,
  cvdMatrix = null,
}) {
  const [open, setOpen]       = useState(false)
  const [zoom, setZoom]       = useState(1)
  const [natSize, setNatSize] = useState(null)
  const scrollRef             = useRef(null)
  const reactId               = useId().replace(/:/g, '')
  const fsFilterId            = `acra-fs-cvd-${reactId}`
  const activeFilterId        = cvdMatrix ? fsFilterId : (filterId || null)
  const fitSize               = useViewportFit(natSize, open)

  useEffect(() => {
    if (!open) return
    const handler = (e) => {
      if (e.key === 'Escape') { setOpen(false); setZoom(1) }
      if (e.key === '+' || e.key === '=') setZoom((z) => Math.min(z + 0.25, 5))
      if (e.key === '-') setZoom((z) => Math.max(z - 0.25, 0.25))
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [open])

  useEffect(() => {
    if (open) document.body.style.overflow = 'hidden'
    else      document.body.style.overflow = ''
    return () => { document.body.style.overflow = '' }
  }, [open])

  // Reset zoom/size when opening a new view
  useEffect(() => {
    if (!open) {
      setZoom(1)
      setNatSize(null)
    }
  }, [open])

  if (!src) return children ?? null

  const close = () => { setOpen(false); setZoom(1) }
  const displayW = fitSize ? fitSize.w * zoom : undefined
  const displayH = fitSize ? fitSize.h * zoom : undefined

  const overlay = open && createPortal(
    <div
      className="fixed inset-0 z-[9999] flex flex-col"
      role="dialog"
      aria-modal="true"
      aria-label="Image fullscreen viewer"
      style={{
        paddingTop: 'env(safe-area-inset-top, 0px)',
        paddingBottom: 'env(safe-area-inset-bottom, 0px)',
      }}
    >
      {/* Depth: blur + darken the page behind the lightbox */}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-black/70 backdrop-blur-xl backdrop-saturate-50"
        style={{
          WebkitBackdropFilter: 'blur(24px) saturate(0.5)',
        }}
      />

      {/* Self-contained CVD filter so portal isn't coupled to page SVG defs */}
      {simulated && cvdMatrix && (
        <svg width="0" height="0" aria-hidden="true" className="absolute">
          <defs>
            <filter id={fsFilterId}>
              <feColorMatrix type="matrix" values={cvdMatrix} />
            </filter>
          </defs>
        </svg>
      )}

      {/* Toolbar */}
      <div className="shrink-0 flex items-center justify-between gap-2 px-3 sm:px-4 py-2.5 border-b border-white/10 bg-black/50 backdrop-blur-md">
        <div className="flex items-center gap-1 sm:gap-1.5 min-w-0">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(z - 0.25, 0.25))}
            className="p-2.5 sm:p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors touch-manipulation"
            aria-label="Zoom out"
          >
            <ZoomOut size={18} />
          </button>
          <span className="font-mono text-xs text-white/60 w-12 text-center select-none tabular-nums">
            {(zoom * 100).toFixed(0)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(z + 0.25, 5))}
            className="p-2.5 sm:p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors touch-manipulation"
            aria-label="Zoom in"
          >
            <ZoomIn size={18} />
          </button>
          <button
            type="button"
            onClick={() => setZoom(1)}
            className="p-2.5 sm:p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors ml-0.5 touch-manipulation"
            aria-label="Reset zoom"
            title="Reset zoom"
          >
            <RotateCcw size={16} />
          </button>
          {simulated && (
            <span className="text-[10px] font-mono text-white/40 ml-1.5 truncate">CVD sim</span>
          )}
          <span className="text-xs text-white/30 ml-2 hidden sm:inline">+/- keys · Esc to close</span>
        </div>
        <button
          type="button"
          onClick={close}
          className="p-2.5 sm:p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors shrink-0 touch-manipulation"
          aria-label="Close"
        >
          <X size={20} />
        </button>
      </div>

      {/* Image area — tap empty backdrop to close */}
      <div
        ref={scrollRef}
        className="flex-1 min-h-0 overflow-auto flex items-center justify-center p-3 sm:p-6 cursor-zoom-out"
        onClick={(e) => { if (e.target === e.currentTarget) close() }}
      >
        <div
          className="relative rounded-sm shadow-[0_8px_40px_rgba(0,0,0,0.55),0_0_0_1px_rgba(255,255,255,0.08)]"
          style={
            displayW && displayH
              ? { width: displayW, height: displayH }
              : { maxWidth: 'calc(100vw - 1.5rem)', maxHeight: 'calc(100dvh - 5.5rem)' }
          }
          onClick={(e) => e.stopPropagation()}
        >
          <img
            src={src}
            alt={alt}
            crossOrigin="anonymous"
            draggable={false}
            onLoad={(e) => setNatSize({ w: e.target.naturalWidth, h: e.target.naturalHeight })}
            className="select-none block w-full h-full object-contain"
            style={
              simulated && activeFilterId
                ? { filter: `url(#${activeFilterId})` }
                : undefined
            }
          />
          {/* Box overlay — SVG maps directly to original image pixel coords */}
          {!simulated && showBoxes && boxes.length > 0 && natSize && (
            <svg
              className="absolute inset-0 pointer-events-none w-full h-full"
              viewBox={`0 0 ${natSize.w} ${natSize.h}`}
              preserveAspectRatio="xMidYMid meet"
            >
              {boxes.map((box, i) => {
                const color   = CLASS_COLORS[box.class] ?? '#94A3B8'
                const bw      = box.x2 - box.x1
                const bh      = box.y2 - box.y1
                const conf    = showConf && box.conf != null ? ` ${Math.round(box.conf * 100)}%` : ''
                const label   = showLabels ? box.class + conf : null
                const chipY   = box.y1 > 20 ? box.y1 - 20 : box.y1 + bh
                return (
                  <g key={i}>
                    <rect
                      x={box.x1} y={box.y1} width={bw} height={bh}
                      fill={color + '1A'} stroke={color} strokeWidth={2}
                      strokeDasharray={box.class === 'exclude-person' ? '6 3' : undefined}
                    />
                    {label && (
                      <text
                        x={box.x1 + 4} y={chipY + 13}
                        fill="white" fontSize={12}
                        fontFamily='"Fira Code", monospace'
                        paintOrder="stroke"
                        stroke={color} strokeWidth={3} strokeLinejoin="round"
                      >
                        {label}
                      </text>
                    )}
                  </g>
                )
              })}
            </svg>
          )}
        </div>
      </div>
    </div>,
    document.body,
  )

  return (
    <>
      <div className={`relative group ${className}`} style={style}>
        {children ?? (
          <img src={src} alt={alt} className="w-full h-full object-contain" />
        )}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            setOpen(true)
          }}
          className="absolute top-2 right-2 p-2 sm:p-1.5 rounded-lg bg-black/60 border border-white/20 text-white opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity duration-150 hover:bg-black/80 z-10 touch-manipulation"
          aria-label="Open fullscreen"
          title="Fullscreen (Esc to close)"
        >
          <Maximize2 size={14} />
        </button>
      </div>

      {overlay}
    </>
  )
}
