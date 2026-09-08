import React, { useRef, useState, useCallback } from 'react'
import { GripVertical } from 'lucide-react'
import { CVD_FILTERS, getCvdMatrix } from '../../lib/cvdSimulation'

/**
 * Drag-compare for ONE pair of images (not all four panels).
 * Typical pairs: Original ↔ Re-encoded, or CVD-sim of each.
 */
export function CompareSlider({
  beforeSrc,
  afterSrc,
  beforeLabel = 'Original',
  afterLabel = 'Re-encoded',
  cvdLabel = 'Deuteranomaly',
  cvdType = 'deutan',
  severity,
}) {
  const [pos, setPos] = useState(50)
  const [pair, setPair] = useState('natural') // natural | cvd
  const dragging = useRef(false)
  const boxRef = useRef(null)
  const filterId = 'acra-compare-cvd'

  const effectiveSeverity = severity !== undefined ? Number(severity) : (cvdLabel === 'Deuteranopia' ? 1.0 : 0.8)
  const matrix = getCvdMatrix(effectiveSeverity, cvdType)
  const simulated = pair === 'cvd'

  const setFromClientX = useCallback((clientX) => {
    const el = boxRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const x = Math.min(Math.max(clientX - rect.left, 0), rect.width)
    setPos((x / rect.width) * 100)
  }, [])

  function onPointerDown(e) {
    dragging.current = true
    e.currentTarget.setPointerCapture?.(e.pointerId)
    setFromClientX(e.clientX)
  }

  function onPointerMove(e) {
    if (!dragging.current) return
    setFromClientX(e.clientX)
  }

  function onPointerUp() {
    dragging.current = false
  }

  if (!beforeSrc || !afterSrc) return null

  const filterStyle = simulated ? { filter: `url(#${filterId})` } : undefined

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <p className="text-sm font-medium text-text-primary">Drag compare</p>
          <p className="text-xs text-text-muted">
            Slide across one pair - the four-panel grid still shows all four views.
          </p>
        </div>
        <div className="flex gap-1 p-1 rounded-lg bg-bg-elevated border border-border-default" role="group" aria-label="Compare pair">
          {[
            { id: 'natural', label: 'Natural' },
            { id: 'cvd', label: `${cvdLabel} view` },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setPair(opt.id)}
              aria-pressed={pair === opt.id}
              className={[
                'px-2.5 py-1 rounded-md text-xs font-medium transition-colors',
                pair === opt.id
                  ? 'bg-primary/15 text-primary'
                  : 'text-text-muted hover:text-text-primary',
              ].join(' ')}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <svg width="0" height="0" aria-hidden="true" style={{ position: 'absolute' }}>
        <defs>
          <filter id={filterId} colorInterpolationFilters="linearRGB">
            <feColorMatrix type="matrix" values={matrix} />
          </filter>
        </defs>
      </svg>

      <div
        ref={boxRef}
        className="relative w-full overflow-hidden rounded-lg border border-border-default bg-bg-elevated select-none touch-none"
        style={{ aspectRatio: '16 / 10' }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        role="slider"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(pos)}
        aria-label={`Compare ${beforeLabel} and ${afterLabel}`}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') setPos((p) => Math.max(0, p - 2))
          if (e.key === 'ArrowRight') setPos((p) => Math.min(100, p + 2))
        }}
      >
        <img
          src={afterSrc}
          alt={afterLabel}
          draggable={false}
          className="absolute inset-0 w-full h-full object-contain"
          style={filterStyle}
        />

        <div
          className="absolute inset-0"
          style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}
        >
          <img
            src={beforeSrc}
            alt={beforeLabel}
            draggable={false}
            className="absolute inset-0 w-full h-full object-contain"
            style={filterStyle}
          />
        </div>

        <div
          className="absolute top-0 bottom-0 w-0.5 bg-white/90 shadow"
          style={{ left: `${pos}%`, transform: 'translateX(-50%)' }}
        >
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white text-bg-base flex items-center justify-center shadow-md">
            <GripVertical size={16} aria-hidden="true" />
          </div>
        </div>

        <span className="absolute top-2 left-2 px-1.5 py-0.5 rounded bg-black/60 text-[10px] text-white/80 font-mono pointer-events-none">
          {beforeLabel}{simulated ? ' · CVD' : ''}
        </span>
        <span className="absolute top-2 right-2 px-1.5 py-0.5 rounded bg-black/60 text-[10px] text-white/80 font-mono pointer-events-none">
          {afterLabel}{simulated ? ' · CVD' : ''}
        </span>
      </div>
    </div>
  )
}
