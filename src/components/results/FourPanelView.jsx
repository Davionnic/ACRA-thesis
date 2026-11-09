import React, { useState, useRef, useEffect } from 'react'
import { Eye, EyeOff, LayoutGrid, SlidersHorizontal } from 'lucide-react'
import { Skeleton } from '../ui/Skeleton'
import { BoundingBoxCanvas } from './BoundingBoxCanvas'
import { ImageViewer } from '../ui/ImageViewer'
import { CompareSlider } from './CompareSlider'
import { getCvdMatrix, parseMatrix } from '../../lib/cvdSimulation'

// ── Dominant color extraction from image via canvas ──────────────────────────
function extractColors(imgEl, n = 8, cvdMatrix = null) {
  try {
    const MAX = 80
    const scale = Math.min(MAX / imgEl.naturalWidth, MAX / imgEl.naturalHeight, 1)
    const w = Math.max(1, Math.round(imgEl.naturalWidth  * scale))
    const h = Math.max(1, Math.round(imgEl.naturalHeight * scale))
    const canvas = document.createElement('canvas')
    canvas.width  = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    ctx.drawImage(imgEl, 0, 0, w, h)
    const { data } = ctx.getImageData(0, 0, w, h)
    const m = cvdMatrix ? parseMatrix(cvdMatrix) : null
    const freq = {}
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 128) continue
      let r = data[i], g = data[i + 1], b = data[i + 2]
      if (m) {
        const nr = Math.round(Math.min(255, Math.max(0, m[0]*r + m[1]*g + m[2]*b)) / 40) * 40
        const ng = Math.round(Math.min(255, Math.max(0, m[5]*r + m[6]*g + m[7]*b)) / 40) * 40
        const nb = Math.round(Math.min(255, Math.max(0, m[10]*r + m[11]*g + m[12]*b)) / 40) * 40
        r = nr; g = ng; b = nb
      } else {
        r = Math.round(r / 40) * 40
        g = Math.round(g / 40) * 40
        b = Math.round(b / 40) * 40
      }
      const k = `${r},${g},${b}`
      freq[k] = (freq[k] ?? 0) + 1
    }
    return Object.entries(freq)
      .sort((a, b) => b[1] - a[1])
      .slice(0, n)
      .map(([k]) => { const [r, g, b] = k.split(','); return `rgb(${r},${g},${b})` })
  } catch {
    return []
  }
}

// ── Single image panel ────────────────────────────────────────────────────────
function Panel({ label, src, boxes, showBoxes, simulated, cvdMatrix, filterId }) {
  const [loaded,  setLoaded]  = useState(false)
  const [colors,  setColors]  = useState([])
  const [hovered, setHovered] = useState(false)
  const [useCors, setUseCors] = useState(true)
  const imgRef = useRef(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => { setLoaded(false); setFailed(false); setUseCors(true); setColors([]) }, [src])

  function revealColors() {
    setHovered(true)
    if (colors.length === 0 && imgRef.current?.complete && useCors) {
      setColors(extractColors(imgRef.current, 8, cvdMatrix))
    }
  }

  function hideColors() {
    setHovered(false)
  }

  function bindImg(node) {
    imgRef.current = node
    if (node?.complete && node.naturalWidth > 0) setLoaded(true)
  }

  function handleLoad() {
    setLoaded(true)
    if (hovered && useCors) setColors(extractColors(imgRef.current, 8, cvdMatrix))
  }

  function handleError() {
    if (useCors) {
      setUseCors(false)
      setLoaded(false)
      return
    }
    setFailed(true)
  }

  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-xs font-medium text-text-secondary truncate px-0.5">{label}</span>

      <ImageViewer
        src={src}
        alt={label}
        boxes={boxes}
        showBoxes={showBoxes}
        showLabels={true}
        showConf={false}
        simulated={simulated}
        filterId={filterId}
        cvdMatrix={cvdMatrix}
      >
        <div
          className="relative rounded-lg overflow-hidden bg-bg-elevated border border-border-default"
          style={{ aspectRatio: '4/3' }}
          onMouseEnter={revealColors}
          onMouseLeave={hideColors}
          onClick={(e) => {
            if (window.matchMedia('(hover: none)').matches) {
              e.stopPropagation()
              if (hovered) hideColors()
              else revealColors()
            }
          }}
        >
          {!loaded && !failed && src !== null && <Skeleton className="absolute inset-0 w-full h-full" />}

          {src && !failed && (
            <img
              ref={bindImg}
              key={useCors ? 'cors' : 'plain'}
              src={src}
              alt={label}
              crossOrigin={useCors ? 'anonymous' : undefined}
              onLoad={handleLoad}
              onError={handleError}
              className={`w-full h-full object-contain transition-opacity duration-300 ${loaded ? 'opacity-100' : 'opacity-0'}`}
              style={simulated && filterId ? { filter: `url(#${filterId})` } : undefined}
            />
          )}

          {(src === null || failed) && <div className="absolute inset-0 flex items-center justify-center text-text-muted text-sm">Image unavailable</div>}

          {/* Bounding boxes - non-simulated panels only */}
          {!simulated && showBoxes && boxes?.length > 0 && loaded && (
            <BoundingBoxCanvas boxes={boxes} imgRef={imgRef} showLabels={true} showConf={false} />
          )}

          {/* CVD sim corner badge */}
          {simulated && loaded && (
            <div className="absolute top-2 right-2 px-1.5 py-0.5 rounded bg-black/60 text-[10px] text-white/90 font-mono pointer-events-none">
              CVD sim
            </div>
          )}

          {/* FCM color cluster overlay on hover */}
          {hovered && loaded && colors.length > 0 && (
            <div className="absolute bottom-0 left-0 right-0 px-2 py-1.5 bg-black/80 backdrop-blur-sm flex items-center gap-1.5 flex-wrap pointer-events-none">
              <span className="text-[10px] text-text-muted font-mono shrink-0">clusters</span>
              {colors.map((c, i) => (
                <div
                  key={i}
                  className="w-3.5 h-3.5 rounded-sm border border-white/20 shrink-0"
                  style={{ background: c }}
                  title={c}
                />
              ))}
            </div>
          )}
        </div>
      </ImageViewer>
    </div>
  )
}

// ── Main component ───────────────────────────────────────────────────────────
export function FourPanelView({
  originalUrl,
  correctedUrl,
  cvdType = 'deutan',
  cvdLabel = 'Deuteranomaly',
  severity,
  boxes = [],
}) {
  const [viewMode,  setViewMode]  = useState('grid') // 'grid' | 'slider'
  const [showBoxes, setShowBoxes] = useState(true)
  const hasBoxes = boxes.length > 0

  const filterId = 'acra-cvd-sim'
  const effectiveSeverity = severity !== undefined ? Number(severity) : (cvdLabel === 'Deuteranopia' ? 1.0 : 0.8)
  const matrix = getCvdMatrix(effectiveSeverity, cvdType)

  return (
    <div className="flex flex-col gap-3">

      {/* Shared CVD simulation filter */}
      <svg width="0" height="0" aria-hidden="true" style={{ position: 'absolute', pointerEvents: 'none' }}>
        <defs>
          <filter id={filterId} colorInterpolationFilters="linearRGB">
            <feColorMatrix type="matrix" values={matrix} />
          </filter>
        </defs>
      </svg>

      {/* Clean, quiet toolbar */}
      <div className="flex min-w-0 flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          {hasBoxes && viewMode === 'grid' && (
            <button
              type="button"
              onClick={() => setShowBoxes((v) => !v)}
              className={[
                'flex w-fit items-center gap-1.5 whitespace-nowrap px-2.5 py-1 rounded-md text-xs font-medium transition-colors border',
                showBoxes
                  ? 'bg-primary/10 border-primary/30 text-link'
                  : 'bg-bg-surface border-border-default text-text-muted hover:text-text-primary',
              ].join(' ')}
              aria-pressed={showBoxes}
            >
              {showBoxes ? <Eye size={13} aria-hidden="true" /> : <EyeOff size={13} aria-hidden="true" />}
              <span>{showBoxes ? 'Hide regions' : 'Show regions'}</span>
            </button>
          )}
        </div>

        {/* View mode switcher */}
        <div
          role="tablist"
          aria-label="View mode"
          className="grid w-full min-w-0 grid-cols-2 items-center rounded-lg border border-border-default bg-bg-surface p-0.5 text-xs sm:ml-auto sm:w-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'grid'}
            onClick={() => setViewMode('grid')}
            className={[
              'flex min-w-0 items-center justify-center gap-1.5 px-2 py-1.5 rounded-md font-medium transition-all sm:px-3',
              viewMode === 'grid'
                ? 'bg-primary/20 text-link'
                : 'text-text-muted hover:text-text-primary',
            ].join(' ')}
          >
            <LayoutGrid size={13} aria-hidden="true" />
            <span>4-Panel Grid</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'slider'}
            onClick={() => setViewMode('slider')}
            className={[
              'flex min-w-0 items-center justify-center gap-1.5 px-2 py-1.5 rounded-md font-medium transition-all sm:px-3',
              viewMode === 'slider'
                ? 'bg-primary/20 text-link'
                : 'text-text-muted hover:text-text-primary',
            ].join(' ')}
          >
            <SlidersHorizontal size={13} aria-hidden="true" />
            <span>Split Slider</span>
          </button>
        </div>
      </div>

      {/* Comparison display */}
      {viewMode === 'grid' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Panel
            label="Original"
            src={originalUrl}
            boxes={boxes}
            showBoxes={showBoxes}
            simulated={false}
            cvdMatrix={null}
            filterId={null}
          />
          <Panel
            label={`Original (${cvdLabel})`}
            src={originalUrl}
            boxes={[]}
            showBoxes={false}
            simulated={true}
            cvdMatrix={matrix}
            filterId={filterId}
          />
          <Panel
            label="Corrected"
            src={correctedUrl}
            boxes={boxes}
            showBoxes={showBoxes}
            simulated={false}
            cvdMatrix={null}
            filterId={null}
          />
          <Panel
            label={`Corrected (${cvdLabel})`}
            src={correctedUrl}
            boxes={[]}
            showBoxes={false}
            simulated={true}
            cvdMatrix={matrix}
            filterId={filterId}
          />
        </div>
      ) : (
        <div className="rounded-lg overflow-hidden border border-border-default bg-bg-surface p-3">
          <CompareSlider
            beforeSrc={originalUrl}
            afterSrc={correctedUrl}
            cvdLabel={cvdLabel}
            cvdType={cvdType}
            severity={severity}
          />
        </div>
      )}
    </div>
  )
}
