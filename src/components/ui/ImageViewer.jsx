import React, { useState, useEffect, useRef, useId, useMemo } from 'react'
import { createPortal } from 'react-dom'
import { Maximize2, X, ZoomIn, ZoomOut, RotateCcw } from 'lucide-react'
import { CLASS_COLORS, annotationTextColor } from '../../lib/annotationColors'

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
  const [dragging, setDragging] = useState(false)
  // Distance travelled during a drag. A drag that ends on the backdrop still
  // fires a click, which would close the viewer mid-pan -- so ignore the click
  // when the pointer actually moved.
  const dragMoved             = useRef(0)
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

  // Wheel zoom has to be a native listener with { passive: false }. React's own
  // onWheel is registered as passive, where preventDefault() is ignored and the
  // browser scrolls the page instead of letting us zoom.
  useEffect(() => {
    const el = scrollRef.current
    if (!open || !el) return undefined
    const onWheel = (e) => {
      e.preventDefault()
      // Keep the pixel under the cursor roughly under the cursor after zooming,
      // so scrolling in on a detection box doesn't fling it off screen.
      const rect = el.getBoundingClientRect()
      const px = (el.scrollLeft + e.clientX - rect.left)
      const py = (el.scrollTop + e.clientY - rect.top)
      setZoom((z) => {
        const next = Math.min(5, Math.max(0.25, z * (e.deltaY < 0 ? 1.12 : 1 / 1.12)))
        const k = next / z
        requestAnimationFrame(() => {
          el.scrollLeft = px * k - (e.clientX - rect.left)
          el.scrollTop  = py * k - (e.clientY - rect.top)
        })
        return next
      })
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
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

  // Click-and-drag panning. The container is already scrollable, so panning is
  // just moving its scroll position by however far the pointer travelled --
  // no transform maths, and the scrollbars stay honest.
  const onPointerDown = (e) => {
    if (e.button !== 0) return
    const el = scrollRef.current
    if (!el) return
    dragMoved.current = 0
    setDragging(true)
    let lastX = e.clientX
    let lastY = e.clientY
    const move = (ev) => {
      const dx = ev.clientX - lastX
      const dy = ev.clientY - lastY
      lastX = ev.clientX
      lastY = ev.clientY
      dragMoved.current += Math.abs(dx) + Math.abs(dy)
      el.scrollLeft -= dx
      el.scrollTop  -= dy
    }
    const up = () => {
      setDragging(false)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
  }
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
            <filter id={fsFilterId} colorInterpolationFilters="linearRGB">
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
            className="p-2.5 sm:p-1.5 rounded-lg pressable pressable-icon bg-white/10 hover:bg-white/20 text-white touch-manipulation"
            aria-label="Zoom out"
          >
            <ZoomOut size={18} />
          </button>
          <span className="font-mono text-xs text-white w-12 text-center select-none tabular-nums">
            {(zoom * 100).toFixed(0)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(z + 0.25, 5))}
            className="p-2.5 sm:p-1.5 rounded-lg pressable pressable-icon bg-white/10 hover:bg-white/20 text-white touch-manipulation"
            aria-label="Zoom in"
          >
            <ZoomIn size={18} />
          </button>
          <button
            type="button"
            onClick={() => setZoom(1)}
            className="p-2.5 sm:p-1.5 rounded-lg pressable pressable-icon bg-white/10 hover:bg-white/20 text-white ml-0.5 touch-manipulation"
            aria-label="Reset zoom"
            title="Reset zoom"
          >
            <RotateCcw size={16} />
          </button>
          {simulated && (
            <span className="text-[10px] font-mono text-white ml-1.5 truncate">CVD sim</span>
          )}
          <span className="text-xs text-white ml-2 hidden sm:inline">scroll to zoom · drag to pan · Esc to close</span>
        </div>
        <button
          type="button"
          onClick={close}
          className="p-2.5 sm:p-1.5 rounded-lg pressable pressable-icon bg-white/10 hover:bg-white/20 text-white shrink-0 touch-manipulation"
          aria-label="Close"
        >
          <X size={20} />
        </button>
      </div>

      {/* Image area - tap empty backdrop to close */}
      {/* `m-auto` on the child rather than justify/items-center here: a flex
          container that centres its child clips the overflow above and to the
          left, so once you zoomed past the window that part of the image was
          unreachable at any scroll position. */}
      <div
        ref={scrollRef}
        className={[
          'flex-1 min-h-0 overflow-auto flex p-3 sm:p-6',
          dragging ? 'cursor-grabbing select-none' : 'cursor-grab',
        ].join(' ')}
        onPointerDown={onPointerDown}
        onClick={(e) => {
          if (e.target === e.currentTarget && dragMoved.current < 5) close()
        }}
      >
        <div
          className="relative m-auto shrink-0 rounded-sm shadow-[0_8px_40px_rgba(0,0,0,0.55),0_0_0_1px_rgba(255,255,255,0.08)]"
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
            draggable={false}
            onLoad={(e) => setNatSize({ w: e.target.naturalWidth, h: e.target.naturalHeight })}
            className="select-none block w-full h-full object-contain"
            style={
              simulated && activeFilterId
                ? { filter: `url(#${activeFilterId})` }
                : undefined
            }
          />
          {/* Box overlay - SVG maps directly to original image pixel coords */}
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
                        fill={annotationTextColor(color)} fontSize={12}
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
