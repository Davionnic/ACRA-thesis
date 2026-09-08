import React from 'react'
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion'
import { C, FONT } from './theme'
import { Dots, Panel, Rise, StepLabel } from './ui'

const fill = {
  backgroundColor: C.bg,
  fontFamily: FONT,
  color: C.text,
  padding: 90,
  justifyContent: 'center',
}

// Decorative wash, the same radial glow the auth pages use.
function Glow() {
  return (
    <AbsoluteFill
      style={{
        background:
          'radial-gradient(ellipse 60% 50% at 50% 0%, rgba(6,148,185,0.16) 0%, transparent 70%)',
      }}
    />
  )
}

export function Title() {
  return (
    <AbsoluteFill style={{ ...fill, alignItems: 'center' }}>
      <Glow />
      <Rise style={{ display: 'flex', justifyContent: 'center', marginBottom: 28 }}>
        <Dots size={34} />
      </Rise>
      <Rise delay={6}>
        <h1 style={{ fontSize: 120, margin: 0, letterSpacing: '0.06em', textAlign: 'center' }}>
          ACRA
        </h1>
      </Rise>
      <Rise delay={14}>
        <p style={{ fontSize: 40, color: C.muted, margin: '18px 0 0', textAlign: 'center' }}>
          Making images readable when colour alone is not enough.
        </p>
      </Rise>
      <Rise delay={26}>
        <p style={{ fontSize: 28, color: C.dim, margin: '48px 0 0', textAlign: 'center' }}>
          Four steps, about a minute.
        </p>
      </Rise>
    </AbsoluteFill>
  )
}

function Field({ label, value, delay }) {
  return (
    <Rise delay={delay} style={{ marginBottom: 22 }}>
      <div style={{ fontSize: 22, color: C.muted, marginBottom: 10 }}>{label}</div>
      <div
        style={{
          background: C.elevated,
          border: `1px solid ${C.border}`,
          borderRadius: 10,
          padding: '18px 20px',
          fontSize: 26,
          color: C.text,
        }}
      >
        {value}
      </div>
    </Rise>
  )
}

const PW_RULES = [
  'At least 8 characters',
  'A lower-case letter',
  'An upper-case letter',
  'A number',
]

export function StepSignUp() {
  return (
    <AbsoluteFill style={fill}>
      <Glow />
      <StepLabel n="1" text="Create an account" />
      <div style={{ display: 'flex', gap: 60, marginTop: 48, alignItems: 'flex-start' }}>
        <Panel style={{ width: 620 }}>
          <Field label="Email" value="you@example.com" delay={10} />
          <Field label="Password" value="••••••••••" delay={16} />
          <Rise delay={22} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {PW_RULES.map((r) => (
              <div key={r} style={{ display: 'flex', gap: 12, fontSize: 22, color: C.pass }}>
                <span>✓</span>
                <span style={{ color: C.muted }}>{r}</span>
              </div>
            ))}
          </Rise>
          <Rise delay={32}>
            <div
              style={{
                marginTop: 28,
                background: C.primary,
                borderRadius: 10,
                padding: '18px 0',
                textAlign: 'center',
                fontSize: 26,
                fontWeight: 600,
              }}
            >
              Create account
            </div>
          </Rise>
        </Panel>
        <Rise delay={40} style={{ maxWidth: 620, fontSize: 30, lineHeight: 1.6, color: C.muted }}>
          The checklist ticks as you type, so nothing is rejected after you press
          the button. Confirm the link in your email, then sign in.
        </Rise>
      </div>
    </AbsoluteFill>
  )
}

export function StepUpload() {
  const frame = useCurrentFrame()
  // The dashed border pulses toward the accent, the same cue the real dropzone
  // gives while a file is dragged over it.
  const pulse = interpolate(Math.sin(frame / 8), [-1, 1], [0.35, 1])
  return (
    <AbsoluteFill style={fill}>
      <Glow />
      <StepLabel n="2" text="Drop in an image" />
      <div style={{ display: 'flex', gap: 60, marginTop: 48, alignItems: 'center' }}>
        <Rise delay={10}>
          <div
            style={{
              width: 620,
              height: 330,
              border: `3px dashed rgba(6,148,185,${pulse})`,
              borderRadius: 18,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 18,
              background: 'rgba(6,148,185,0.05)',
            }}
          >
            <div style={{ fontSize: 64 }}>⬆</div>
            <div style={{ fontSize: 30, fontWeight: 600 }}>Drag an image here</div>
            <div style={{ fontSize: 24, color: C.dim }}>JPEG or PNG, up to 10 MB</div>
          </div>
        </Rise>
        <Rise delay={26} style={{ maxWidth: 620, fontSize: 30, lineHeight: 1.6, color: C.muted }}>
          A chart, a map, a slide — anything where colour carries the meaning.
          On a phone you can shoot it with the camera instead.
        </Rise>
      </div>
    </AbsoluteFill>
  )
}

function Swatch({ colors, caption, delay }) {
  return (
    <Rise delay={delay}>
      <div
        style={{
          width: 520,
          height: 240,
          borderRadius: 14,
          border: `1px solid ${C.border}`,
          display: 'flex',
          overflow: 'hidden',
        }}
      >
        {colors.map((c, i) => (
          <div key={i} style={{ flex: 1, background: c }} />
        ))}
      </div>
      <div style={{ fontSize: 24, color: C.muted, marginTop: 14, textAlign: 'center' }}>
        {caption}
      </div>
    </Rise>
  )
}

export function StepResult() {
  return (
    <AbsoluteFill style={fill}>
      <Glow />
      <StepLabel n="3" text="Compare before and after" />
      <div style={{ display: 'flex', gap: 44, marginTop: 44, alignItems: 'flex-start' }}>
        {/* A red/green pair that collapses under deuteranopia, then the
            re-encoded pair that survives it. */}
        <Swatch colors={['#d1493f', '#3f9c4a']} caption="Original" delay={10} />
        <Swatch colors={['#8a8138', '#8f8a3d']} caption="What deuteranopia sees" delay={18} />
        <Swatch colors={['#c9552b', '#2f7fb8']} caption="After ACRA re-encodes it" delay={26} />
      </div>
      <Rise
        delay={38}
        style={{ marginTop: 44, fontSize: 30, lineHeight: 1.6, color: C.muted, maxWidth: 1300 }}
      >
        The middle panel is the problem: two colours that carried different
        meanings arrive as the same colour. ACRA pulls them apart and reports a
        contrast score, so you can see the fix rather than take it on trust.
      </Rise>
    </AbsoluteFill>
  )
}

export function StepPrivacy() {
  return (
    <AbsoluteFill style={fill}>
      <Glow />
      <StepLabel n="4" text="Your images do not stick around" />
      <Rise delay={12} style={{ marginTop: 48 }}>
        <Panel style={{ width: 1300 }}>
          <div style={{ fontSize: 34, lineHeight: 1.7, color: C.text }}>
            Every upload is deleted automatically after <strong>24 hours</strong>.
          </div>
          <div style={{ fontSize: 30, lineHeight: 1.7, color: C.muted, marginTop: 20 }}>
            Delete a single result whenever you like, or remove the whole account
            — images, history and login — from the menu under your email in the
            top-right corner.
          </div>
        </Panel>
      </Rise>
    </AbsoluteFill>
  )
}

export function Outro() {
  return (
    <AbsoluteFill style={{ ...fill, alignItems: 'center' }}>
      <Glow />
      <Rise style={{ display: 'flex', justifyContent: 'center', marginBottom: 24 }}>
        <Dots size={30} />
      </Rise>
      <Rise delay={6}>
        <h1 style={{ fontSize: 92, margin: 0, letterSpacing: '0.06em', textAlign: 'center' }}>
          Try it
        </h1>
      </Rise>
      <Rise delay={16}>
        <p style={{ fontSize: 36, color: C.primary, margin: '22px 0 0', textAlign: 'center' }}>
          acra-thesis.vercel.app
        </p>
      </Rise>
      <Rise delay={28}>
        <p style={{ fontSize: 24, color: C.dim, margin: '56px 0 0', textAlign: 'center' }}>
          A student research project. Not a medical device.
        </p>
      </Rise>
    </AbsoluteFill>
  )
}
