import React, { useState, useRef, useEffect } from 'react'
import { Eye, EyeOff, LayoutGrid, SlidersHorizontal } from 'lucide-react'
import { Skeleton } from '../ui/Skeleton'
import { BoundingBoxCanvas } from './BoundingBoxCanvas'
import { ImageViewer } from '../ui/ImageViewer'
import { CompareSlider } from './CompareSlider'
import { getCvdMatrix } from '../../lib/cvdSimulation'

function ImagePanel({ label, src, boxes, showBoxes, expired, simulated, filterId, cvdMatrix }) {
  const [loaded, setLoaded] = useState(false)
  const [useCors, setUseCors] = useState(true)
  const imgRef = useRef(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => { setLoaded(false); setFailed(false); setUseCors(true) }, [src])

  function bindImg(node) {
    imgRef.current = node
    if (node?.complete && node.naturalWidth > 0) setLoaded(true)
  }

  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-xs font-medium text-text-secondary truncate px-0.5">{label}</span>

      <ImageViewer
        src={(!expired && src) ? src : null}
        boxes={simulated ? [] : boxes}
        showBoxes={!simulated && showBoxes}
        showLabels={true}
        showConf={false}
        simulated={simulated}
        filterId={filterId}
        cvdMatrix={cvdMatrix}
      >
        <div
          className={[
            'relative rounded-lg overflow-hidden bg-bg-elevated border border-border-default',
            expired ? 'opacity-40 grayscale' : '',
          ].join(' ')}
          style={{ aspectRatio: '4/3' }}
        >
          {!loaded && !failed && !expired && <Skeleton className="absolute inset-0 w-full h-full" />}

          {src && !expired && !failed ? (
            <img
              ref={bindImg}
              key={useCors ? 'cors' : 'plain'}
              src={src}
              alt={label}
              crossOrigin={useCors ? 'anonymous' : undefined}
              onLoad={() => setLoaded(true)}
              onError={() => {
                if (useCors) {
                  setUseCors(false)
                  setLoaded(false)
                  return
                }
                setFailed(true)
              }}
              className={`w-full h-full object-contain transition-opacity duration-300 ${loaded ? 'opacity-100' : 'opacity-0'}`}
              style={simulated ? { filter: `url(#${filterId})` } : undefined}
            />
          ) : (expired || src === null || failed) ? (
            <div className="absolute inset-0 flex items-center justify-center text-text-muted text-sm">
              {expired ? 'Image expired' : 'Image unavailable'}
            </div>
          ) : null}

          {!simulated && showBoxes && boxes?.length > 0 && loaded && (
            <BoundingBoxCanvas boxes={boxes} imgRef={imgRef} showLabels={true} showConf={false} />
          )}

          {simulated && loaded && (
            <div className="absolute top-2 right-2 px-1.5 py-0.5 rounded bg-black/60 text-[10px] text-white/90 font-mono pointer-events-none">
              CVD sim
            </div>
          )}
        </div>
      </ImageViewer>
    </div>
  )
}

export function ImageComparison({
  originalUrl,
  correctedUrl,
  boxes = [],
  expired = false,
  cvdType = 'deutan',
  severity = 1.0,
}) {
  const [viewMode,  setViewMode]  = useState('grid') // 'grid' | 'slider'
  const [showBoxes, setShowBoxes] = useState(true)
  const hasBoxes = boxes.length > 0

  const isDeutan = cvdType === 'deutan'
  const isDichromat = Number(severity) >= 1.0
  const cvdLabel = isDeutan
    ? (isDichromat ? 'Deuteranopia' : `Deuteranomaly (${Math.round(severity * 100)}%)`)
    : (isDichromat ? 'Protanopia' : `Protanomaly (${Math.round(severity * 100)}%)`)

  const filterId = 'acra-ic-cvd-sim'
  const matrix   = getCvdMatrix(severity, cvdType)

  return (
    <div className="flex flex-col gap-3">

      {/* Shared CVD filter */}
      <svg width="0" height="0" aria-hidden="true" style={{ position: 'absolute', pointerEvents: 'none' }}>
        <defs>
          <filter id={filterId} colorInterpolationFilters="linearRGB">
            <feColorMatrix type="matrix" values={matrix} />
          </filter>
        </defs>
      </svg>

      {/* Clean toolbar */}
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
        {!expired && originalUrl && correctedUrl && (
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
        )}
      </div>

      {/* Main comparison content */}
      {viewMode === 'grid' || expired ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <ImagePanel
            label="Original"
            src={originalUrl}
            boxes={boxes}
            showBoxes={showBoxes}
            expired={expired}
            simulated={false}
            filterId={null}
            cvdMatrix={null}
          />
          <ImagePanel
            label={`Original (${cvdLabel})`}
            src={originalUrl}
            boxes={[]}
            showBoxes={false}
            expired={expired}
            simulated={true}
            filterId={filterId}
            cvdMatrix={matrix}
          />
          <ImagePanel
            label="Corrected"
            src={correctedUrl}
            boxes={boxes}
            showBoxes={showBoxes}
            expired={expired}
            simulated={false}
            filterId={null}
            cvdMatrix={null}
          />
          <ImagePanel
            label={`Corrected (${cvdLabel})`}
            src={correctedUrl}
            boxes={[]}
            showBoxes={false}
            expired={expired}
            simulated={true}
            filterId={filterId}
            cvdMatrix={matrix}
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
