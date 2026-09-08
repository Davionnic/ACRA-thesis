import React from 'react'
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion'
import { C, FONT } from './theme'

// Fade + rise. `delay` is in frames, so at 30fps delay={15} is half a second.
// A spring rather than a linear fade because linear motion is what makes an
// animation look like a slideshow.
export function Rise({ delay = 0, children, style }) {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()
  const s = spring({ frame: frame - delay, fps, config: { damping: 200 } })
  return (
    <div
      style={{
        opacity: s,
        transform: `translateY(${interpolate(s, [0, 1], [24, 0])}px)`,
        ...style,
      }}
    >
      {children}
    </div>
  )
}

// The three-dot brand mark from the sign-in page.
export function Dots({ size = 22 }) {
  const dot = (color, d, blur) => (
    <span
      style={{
        width: d,
        height: d,
        borderRadius: '50%',
        background: color,
        filter: blur ? 'blur(1px)' : undefined,
      }}
    />
  )
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: size * 0.3 }}>
      {dot(C.orange, size * 0.85, true)}
      {dot(C.primary, size, false)}
      {dot(C.amber, size * 0.85, true)}
    </div>
  )
}

export function StepLabel({ n, text, delay = 0 }) {
  return (
    <Rise delay={delay} style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
      <div
        style={{
          width: 56,
          height: 56,
          borderRadius: 16,
          background: C.primary,
          color: '#fff',
          fontFamily: FONT,
          fontSize: 28,
          fontWeight: 700,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {n}
      </div>
      <div style={{ fontFamily: FONT, fontSize: 44, fontWeight: 700, color: C.text }}>
        {text}
      </div>
    </Rise>
  )
}

// A stand-in for one of the app's cards. Not a screenshot -- a screenshot goes
// stale the first time a margin changes, and this re-renders from the tokens.
export function Panel({ children, style }) {
  return (
    <div
      style={{
        background: C.surface,
        border: `1px solid ${C.border}`,
        borderRadius: 18,
        overflow: 'hidden',
        ...style,
      }}
    >
      <div
        style={{
          height: 4,
          background: `linear-gradient(90deg, ${C.orange}, ${C.primary}, ${C.amber})`,
        }}
      />
      <div style={{ padding: 32 }}>{children}</div>
    </div>
  )
}
