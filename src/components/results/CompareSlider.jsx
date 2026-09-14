import React, { useRef, useState, useCallback, useEffect } from 'react'
import { GripVertical } from 'lucide-react'
import { getCvdMatrix } from '../../lib/cvdSimulation'

// ── Physics (Apple, "Designing Fluid Interfaces", WWDC 2018) ─────────────
// The divider tracks the finger 1:1, resists progressively past the edges
// (rubber-banding), and on release continues at the finger's exact velocity,
// gliding to where the gesture was GOING (momentum projection) before
// settling on a spring. Grabbing it mid-flight just works: `pos` IS the
// on-screen value, so any interrupt starts from the presentation value and
// there is never a jump or a locked-out transition.

// Apple's own projection: exponential decay, NOT the textbook v²/2d form.
const DECELERATION_RATE = 0.998 // normal scroll feel
const FLICK_THRESHOLD = 40      // %/s -- below this a release is a drag, not a flick
const VELOCITY_WINDOW_MS = 120  // velocity comes from the last ~120ms of travel

function projectMomentum(velocity /* %/s */) {
  return (velocity / 1000) * (DECELERATION_RATE / (1 - DECELERATION_RATE))
}

// The further past the edge, the less the divider follows -- real things
// slow before they stop. A hard stop reads as "frozen"; this reads as
// "responsive, but there is nothing more here".
function rubberband(overshoot, dimension, constant = 0.55) {
  return (overshoot * dimension * constant) / (dimension + constant * Math.abs(overshoot))
}

// Apple's designer-facing spring parameters: response (roughly how fast it
// settles, seconds) and damping ratio (1.0 = no overshoot). A flick earns a
// little bounce (0.8) because the gesture itself carried momentum; a plain
// drag release stays critically damped.
function springParams(response, dampingRatio) {
  const omega = (2 * Math.PI) / response
  return { stiffness: omega * omega, damping: 2 * dampingRatio * omega }
}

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
  const posRef = useRef(50)        // source of truth; `pos` mirrors it for render
  const history = useRef([])       // recent { x, t } samples for release velocity
  const raf = useRef(null)
  const reducedMotion = useRef(false)
  const filterId = 'acra-compare-cvd'

  const effectiveSeverity = severity !== undefined ? Number(severity) : (cvdLabel === 'Deuteranopia' ? 1.0 : 0.8)
  const matrix = getCvdMatrix(effectiveSeverity, cvdType)
  const simulated = pair === 'cvd'

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => { reducedMotion.current = mq.matches }
    sync()
    mq.addEventListener?.('change', sync)
    return () => mq.removeEventListener?.('change', sync)
  }, [])

  useEffect(() => () => cancelAnimationFrame(raf.current), [])

  const setPosition = useCallback((p) => { posRef.current = p; setPos(p) }, [])

  const stopSpring = useCallback(() => {
    if (raf.current) { cancelAnimationFrame(raf.current); raf.current = null }
  }, [])

  const setFromClientX = useCallback((clientX) => {
    const el = boxRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const raw = ((clientX - rect.left) / rect.width) * 100
    const now = performance.now()
    history.current.push({ x: raw, t: now })
    while (history.current.length > 2 && now - history.current[0].t > VELOCITY_WINDOW_MS) {
      history.current.shift()
    }
    if (raw < 0) setPosition(-rubberband(-raw, 100))
    else if (raw > 100) setPosition(100 + rubberband(raw - 100, 100))
    else setPosition(raw)
  }, [setPosition])

  function onPointerDown(e) {
    stopSpring() // grab mid-flight: the gesture wins instantly, from the live value
    dragging.current = true
    history.current = []
    e.currentTarget.setPointerCapture?.(e.pointerId)
    setFromClientX(e.clientX)
  }

  function onPointerMove(e) {
    if (!dragging.current) return
    setFromClientX(e.clientX)
  }

  function onPointerUp() {
    if (!dragging.current) return
    dragging.current = false

    if (reducedMotion.current) {
      // Reduced motion: no momentum glide -- the divider simply rests where
      // it is (clamped inside the edges).
      setPosition(Math.min(100, Math.max(0, posRef.current)))
      return
    }

    // Release velocity from the last ~120ms of finger travel.
    const h = history.current
    let v = 0
    if (h.length >= 2) {
      const first = h[0]
      const last = h[h.length - 1]
      const dt = last.t - first.t
      if (dt > 0) v = ((last.x - first.x) / dt) * 1000
    }
    history.current = []

    const current = posRef.current
    // Animate to where the gesture is GOING, not where it stopped.
    const target = Math.min(100, Math.max(0, current + projectMomentum(v)))
    if (Math.abs(target - current) < 0.02 && Math.abs(v) < 1.5) return

    // Velocity handoff: the spring starts at the finger's exact velocity, so
    // there is no seam between dragging and animating.
    const { stiffness, damping } = springParams(0.4, Math.abs(v) > FLICK_THRESHOLD ? 0.8 : 1.0)
    const state = { x: current, v }
    let prevT = performance.now()

    const tick = (now) => {
      const dt = Math.min((now - prevT) / 1000, 1 / 30) // clamp hitch frames
      prevT = now
      const accel = -stiffness * (state.x - target) - damping * state.v
      state.v += accel * dt
      state.x += state.v * dt
      if (Math.abs(state.x - target) < 0.02 && Math.abs(state.v) < 1.5) {
        setPosition(target)
        raf.current = null
        return
      }
      setPosition(state.x)
      raf.current = requestAnimationFrame(tick)
    }
    raf.current = requestAnimationFrame(tick)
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
                'pressable px-2.5 py-1 rounded-md text-xs font-medium',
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
        className="relative w-full overflow-hidden rounded-lg border border-border-default bg-bg-elevated select-none touch-none cursor-ew-resize"
        style={{ aspectRatio: '16 / 10' }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        role="slider"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(Math.min(100, Math.max(0, pos)))}
        aria-label={`Compare ${beforeLabel} and ${afterLabel}`}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
          stopSpring() // keyboard input is an interrupt too
          const step = e.key === 'ArrowLeft' ? -2 : 2
          setPosition(Math.min(100, Math.max(0, posRef.current + step)))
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
