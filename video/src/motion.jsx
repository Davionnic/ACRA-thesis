import React from 'react'
import { Easing, interpolate, useCurrentFrame } from 'remotion'
import { C, FONT } from './theme'

// ── Timing helpers ───────────────────────────────────────────────────────────
// Everything below takes frames. At 30fps, 30 frames = 1 second.
//
// `Easing.out(Easing.cubic)` means "start fast, settle slow". That is what
// makes motion read as smooth rather than mechanical -- nothing in the real
// world starts and stops at a constant speed.

export const OUT = Easing.out(Easing.cubic)
export const INOUT = Easing.inOut(Easing.cubic)

/** 0 -> 1 over `len` frames starting at `at`, eased, and clamped at both ends. */
export function ramp(frame, at, len, easing = OUT) {
  return interpolate(frame, [at, at + len], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing,
  })
}

// ── Entrances ────────────────────────────────────────────────────────────────

/** Fade in while sliding from a direction. Fast by default: 12 frames. */
export function In({ at = 0, len = 12, from = 'up', dist = 28, children, style }) {
  const t = ramp(useCurrentFrame(), at, len)
  const off = (1 - t) * dist
  const axis = {
    up: `translateY(${off}px)`,
    down: `translateY(${-off}px)`,
    left: `translateX(${off}px)`,
    right: `translateX(${-off}px)`,
    none: 'none',
  }[from]
  return <div style={{ opacity: t, transform: axis, ...style }}>{children}</div>
}

/** Scale up from 0.9 with a fade. Reads as "this just appeared", not "slid in". */
export function Pop({ at = 0, len = 12, children, style }) {
  const t = ramp(useCurrentFrame(), at, len)
  return (
    <div style={{ opacity: t, transform: `scale(${0.9 + t * 0.1})`, ...style }}>
      {children}
    </div>
  )
}

// ── The fake cursor ──────────────────────────────────────────────────────────
// A pointer that travels between coordinates and flashes on click. It is what
// turns a set of static mockups into something that reads as "somebody is
// using this". `path` is a list of {x, y, at} in pixels and frames; the cursor
// eases from one to the next. `clicks` is a list of frame numbers.

export function Cursor({ path, clicks = [] }) {
  const frame = useCurrentFrame()

  // Find the segment we are inside, then ease across it.
  let x = path[0].x
  let y = path[0].y
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i]
    const b = path[i + 1]
    if (frame >= b.at) {
      x = b.x
      y = b.y
    } else if (frame >= a.at) {
      const t = interpolate(frame, [a.at, b.at], [0, 1], { easing: INOUT })
      x = a.x + (b.x - a.x) * t
      y = a.y + (b.y - a.y) * t
      break
    }
  }

  // A ring that expands and fades over 14 frames after each click.
  const click = clicks.find((c) => frame >= c && frame < c + 14)
  const ct = click === undefined ? null : (frame - click) / 14

  const visible = ramp(frame, path[0].at, 8)

  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        opacity: visible,
        pointerEvents: 'none',
      }}
    >
      {ct !== null && (
        <div
          style={{
            position: 'absolute',
            left: -30,
            top: -30,
            width: 60,
            height: 60,
            borderRadius: '50%',
            border: `3px solid ${C.primary}`,
            transform: `scale(${0.3 + ct * 1.1})`,
            opacity: 1 - ct,
          }}
        />
      )}
      {/* Plain arrow, drawn rather than an image so it stays crisp at 1080p. */}
      <svg width="34" height="42" viewBox="0 0 24 30" style={{ filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.6))' }}>
        <path d="M2 2 L2 22 L7.5 17 L11 25 L15 23 L11.5 15.5 L19 15 Z" fill="#fff" stroke="#0b171d" strokeWidth="1.5" />
      </svg>
    </div>
  )
}

// ── Progress bar ─────────────────────────────────────────────────────────────

export function Bar({ at, len, width = 620, label }) {
  const t = ramp(useCurrentFrame(), at, len, INOUT)
  return (
    <div style={{ width }}>
      {label && (
        <div style={{ fontFamily: FONT, fontSize: 22, color: C.muted, marginBottom: 10 }}>
          {label} {Math.round(t * 100)}%
        </div>
      )}
      <div style={{ height: 10, borderRadius: 5, background: C.elevated, overflow: 'hidden' }}>
        <div
          style={{
            height: '100%',
            width: `${t * 100}%`,
            background: `linear-gradient(90deg, ${C.primary}, ${C.amber})`,
          }}
        />
      </div>
    </div>
  )
}
