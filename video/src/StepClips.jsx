import React from 'react'
import { AbsoluteFill, useCurrentFrame } from 'remotion'
import { C, FONT } from './theme'
import { ramp, In, Pop, OUT, INOUT } from './motion'

// Five short SILENT loops, one per step of the "How it works" walkthrough in
// the app. Not a video -- each is about three seconds and plays inside its own
// step of the modal, so the reader controls the pace with Next and Back.
//
// Deliberately small (960x540) and drawn from theme tokens rather than
// screenshots. A screenshot goes stale the first time a margin changes; this
// re-renders from the same colours the site uses.
//
// No audio track at all. The narrated clip still exists as Tutorial/HowTo in
// this same project for anyone who wants it.
export const FPS = 30
export const CLIP_FRAMES = 90        // 3 seconds

const STEP_TITLES = {
  1: 'Upload a picture',
  2: 'Say how you see colour',
  3: 'Press Analyze',
  4: 'Compare the panels',
  5: 'Check and save',
}

// ── shared furniture ─────────────────────────────────────────────────────────

function Stage({ step, children }) {
  return (
    <AbsoluteFill style={{ background: C.bg, fontFamily: FONT }}>
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center' }}>
        {children}
      </AbsoluteFill>
      <div style={{ position: 'absolute', left: 40, bottom: 34, display: 'flex', alignItems: 'center', gap: 14 }}>
        <div style={{
          width: 34, height: 34, borderRadius: 10, background: C.primary, color: '#fff',
          fontSize: 17, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>{step}</div>
        <div style={{ fontSize: 21, fontWeight: 600, color: C.text }}>{STEP_TITLES[step]}</div>
      </div>
    </AbsoluteFill>
  )
}

/** A stand-in poster: coloured blocks and text bars, no real image needed. */
function Poster({ fixed = false, w = 250 }) {
  const h = w * 1.25
  // The whole point of ACRA in one graphic: a red block and a green block that
  // a deutan viewer cannot separate. When `fixed`, the green swings toward
  // blue -- which is what the re-encoder actually does in CIELAB.
  const red = '#d4483b'
  const green = fixed ? '#1d9bd1' : '#4f9e4a'
  return (
    <div style={{
      width: w, height: h, borderRadius: 12, background: C.surface,
      border: `1px solid ${C.border}`, padding: 16, display: 'flex',
      flexDirection: 'column', gap: 10, boxShadow: '0 18px 50px rgba(0,0,0,.5)',
    }}>
      <div style={{ height: 14, width: '70%', borderRadius: 4, background: C.dim }} />
      <div style={{ display: 'flex', gap: 10 }}>
        <div style={{ flex: 1, height: 58, borderRadius: 8, background: red }} />
        <div style={{ flex: 1, height: 58, borderRadius: 8, background: green, transition: 'none' }} />
      </div>
      <div style={{ height: 9, width: '90%', borderRadius: 4, background: C.dim, opacity: .7 }} />
      <div style={{ height: 9, width: '80%', borderRadius: 4, background: C.dim, opacity: .7 }} />
      <div style={{ height: 9, width: '85%', borderRadius: 4, background: C.dim, opacity: .7 }} />
      <div style={{ marginTop: 'auto', display: 'flex', gap: 8, alignItems: 'center' }}>
        <div style={{ width: 26, height: 26, borderRadius: '50%', background: C.amber }} />
        <div style={{ height: 9, width: 70, borderRadius: 4, background: C.dim, opacity: .7 }} />
      </div>
    </div>
  )
}

// ── step 1: a file drops into the upload zone ────────────────────────────────

function Step1() {
  const f = useCurrentFrame()
  const drop = ramp(f, 12, 26, OUT)          // travels down into the zone
  const landed = f > 38
  const glow = ramp(f, 38, 10)
  return (
    <Stage step={1}>
      <div style={{
        width: 470, height: 300, borderRadius: 18,
        border: `3px dashed ${landed ? C.primary : C.border}`,
        background: landed ? `rgba(6,148,185,${0.06 + glow * 0.06})` : 'transparent',
        display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative',
      }}>
        {!landed && (
          <div style={{ position: 'absolute', fontSize: 20, color: C.muted, opacity: 1 - drop }}>
            Drop an image here
          </div>
        )}
        <div style={{ transform: `translateY(${-210 + drop * 210}px) scale(${0.82 + drop * 0.18})`, opacity: ramp(f, 8, 8) }}>
          <Poster w={165} />
        </div>
      </div>
      <In at={46} style={{ marginTop: 22, fontSize: 18, color: C.muted }}>
        Posters, signs, maps, infographics
      </In>
    </Stage>
  )
}

// ── step 2: pick the type, then nudge the severity slider ────────────────────

function Step2() {
  const f = useCurrentFrame()
  const pick = f > 24
  const knob = ramp(f, 44, 30, INOUT)
  const pct = Math.round((0.55 + knob * 0.25) * 100)
  return (
    <Stage step={2}>
      <div style={{ width: 470, display: 'flex', flexDirection: 'column', gap: 26 }}>
        <div style={{ display: 'flex', gap: 14 }}>
          {['Deuteranomaly', 'Deuteranopia'].map((label, i) => {
            const on = i === 0 && pick
            return (
              <Pop key={label} at={6 + i * 5} style={{ flex: 1 }}>
                <div style={{
                  padding: '16px 14px', borderRadius: 12, textAlign: 'center',
                  border: `2px solid ${on ? C.primary : C.border}`,
                  background: on ? 'rgba(6,148,185,.14)' : C.surface,
                  color: on ? C.text : C.muted, fontSize: 17, fontWeight: 600,
                }}>{label}</div>
              </Pop>
            )
          })}
        </div>

        <In at={38} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 16, color: C.muted }}>
            <span>Severity</span><span style={{ color: C.text }}>{(pct / 100).toFixed(2)}</span>
          </div>
          <div style={{ height: 8, borderRadius: 4, background: C.elevated, position: 'relative' }}>
            <div style={{ position: 'absolute', inset: 0, width: `${pct}%`, borderRadius: 4, background: C.primary }} />
            <div style={{
              position: 'absolute', top: -7, left: `calc(${pct}% - 11px)`,
              width: 22, height: 22, borderRadius: '50%', background: '#fff',
              boxShadow: '0 2px 8px rgba(0,0,0,.6)',
            }} />
          </div>
        </In>
      </div>
    </Stage>
  )
}

// ── step 3: detection boxes pop on, one by one ───────────────────────────────

// Coordinates DERIVED from <Poster w={250} />, not eyeballed -- the first pass
// guessed and the boxes floated off the blocks they were supposed to be on.
// Poster is 250 x 312.5 with 16px padding and 10px gaps, so the content column
// runs x 16..234 (218 wide):
//   title bar   y 16..30   (70% of 218 = 152 wide)
//   blocks row  y 40..98   two flex children, (218-10)/2 = 104 each
//   bottom row  y 270..296 (marginTop:auto pins it 16 above the base)
// If Poster's padding or gaps change, redo this arithmetic.
const BOXES = [
  { x: 16, y: 16, w: 152, h: 14, label: 'text', at: 20, side: 'right' },
  { x: 16, y: 40, w: 104, h: 58, label: 'color', at: 32 },
  { x: 130, y: 40, w: 104, h: 58, label: 'color', at: 42 },
  { x: 16, y: 270, w: 26, h: 26, label: 'person', at: 54, keep: true },
]

function Step3() {
  const f = useCurrentFrame()
  return (
    <Stage step={3}>
      <div style={{ position: 'relative' }}>
        <Poster w={250} />
        {BOXES.map((b) => {
          const t = ramp(f, b.at, 9)
          if (t === 0) return null
          const col = b.keep ? C.amber : C.primary
          return (
            <div key={b.label + b.x} style={{
              position: 'absolute', left: b.x, top: b.y, width: b.w, height: b.h,
              border: `2px solid ${col}`, borderRadius: 4,
              opacity: t, transform: `scale(${0.9 + t * 0.1})`,
            }}>
              {/* Above the box normally; beside it for the title bar, whose
                  label would otherwise sit off the top edge of the poster. */}
              <span style={{
                position: 'absolute', fontSize: 10, fontWeight: 700,
                ...(b.side === 'right'
                  ? { left: b.w + 5, top: 0 }
                  : { top: -17, left: -2 }),
                color: '#04141a', background: col, padding: '1px 5px', borderRadius: 3,
                whiteSpace: 'nowrap',
              }}>{b.label}</span>
            </div>
          )
        })}
      </div>
      <In at={66} style={{ marginTop: 22, fontSize: 17, color: C.muted, display: 'flex', gap: 8, alignItems: 'center' }}>
        <span style={{ width: 10, height: 10, borderRadius: 2, background: C.amber }} />
        people are found and left unchanged
      </In>
    </Stage>
  )
}

// ── step 4: the before/after wipe ────────────────────────────────────────────

function Step4() {
  const f = useCurrentFrame()
  const wipe = ramp(f, 18, 46, INOUT)
  return (
    <Stage step={4}>
      <div style={{ position: 'relative', width: 250, height: 312, borderRadius: 12, overflow: 'hidden' }}>
        <div style={{ position: 'absolute', inset: 0 }}><Poster w={250} /></div>
        {/* The fixed copy is revealed by growing its clip, which is exactly
            what the compare slider on the results page does. */}
        <div style={{ position: 'absolute', inset: 0, clipPath: `inset(0 0 0 ${(1 - wipe) * 100}%)` }}>
          <Poster w={250} fixed />
        </div>
        <div style={{
          position: 'absolute', top: 0, bottom: 0, left: `${(1 - wipe) * 100}%`,
          width: 3, background: '#fff', boxShadow: '0 0 10px rgba(0,0,0,.8)',
        }} />
      </div>
      <In at={70} style={{ marginTop: 20, fontSize: 17, color: C.muted }}>
        before · after, and both as you see them
      </In>
    </Stage>
  )
}

// ── step 5: the number climbs, then the file saves ───────────────────────────

function Step5() {
  const f = useCurrentFrame()
  const climb = ramp(f, 10, 38, OUT)
  const de = (climb * 21.4).toFixed(1)
  const save = ramp(f, 58, 12)
  return (
    <Stage step={5}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 26 }}>
        <Pop at={4} style={{
          padding: '26px 46px', borderRadius: 16, background: C.surface,
          border: `1px solid ${C.border}`, textAlign: 'center',
        }}>
          <div style={{ fontSize: 15, color: C.muted, letterSpacing: 1, textTransform: 'uppercase' }}>
            colour separation gained
          </div>
          <div style={{ fontSize: 62, fontWeight: 700, color: C.pass, lineHeight: 1.1 }}>
            +{de}
          </div>
          <div style={{ fontSize: 14, color: C.dim }}>ΔE, higher is easier to tell apart</div>
        </Pop>

        <div style={{
          display: 'flex', alignItems: 'center', gap: 10, padding: '12px 22px',
          borderRadius: 10, background: C.primary, color: '#fff', fontSize: 17, fontWeight: 600,
          transform: `scale(${1 + save * 0.05})`, opacity: ramp(f, 52, 8),
        }}>
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.4"
               strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="7 10 12 15 17 10" />
            <line x1="12" y1="15" x2="12" y2="3" />
          </svg>
          Download
        </div>
      </div>
    </Stage>
  )
}

const CLIPS = { 1: Step1, 2: Step2, 3: Step3, 4: Step4, 5: Step5 }

export function StepClip({ step = 1 }) {
  const Clip = CLIPS[step] ?? Step1
  return <Clip />
}
