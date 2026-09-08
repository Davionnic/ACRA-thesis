import React from 'react'
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion'
import { C, FONT } from './theme'
import { Bar, Cursor, In, Pop, ramp, INOUT, OUT } from './motion'

const page = {
  backgroundColor: C.bg,
  fontFamily: FONT,
  color: C.text,
  padding: '70px 90px',
}

function Glow({ opacity = 1 }) {
  return (
    <AbsoluteFill
      style={{
        opacity,
        background:
          'radial-gradient(ellipse 70% 55% at 50% 0%, rgba(6,148,185,0.18) 0%, transparent 70%)',
      }}
    />
  )
}

/** The heading that sits at the top of each how-to scene. */
function Head({ kicker, title }) {
  return (
    <div style={{ marginBottom: 34 }}>
      <In at={0} len={10} from="right">
        <div
          style={{
            fontSize: 20,
            letterSpacing: '0.18em',
            textTransform: 'uppercase',
            color: C.primary,
            fontWeight: 700,
          }}
        >
          {kicker}
        </div>
      </In>
      <In at={3} len={12}>
        <div style={{ fontSize: 52, fontWeight: 700, marginTop: 10 }}>{title}</div>
      </In>
      <In at={6} len={12} from="left">
        <div
          style={{
            width: 130,
            height: 4,
            marginTop: 14,
            borderRadius: 2,
            background: `linear-gradient(90deg, ${C.orange}, ${C.primary}, ${C.amber})`,
          }}
        />
      </In>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// 1. What the tool is for. Two colours slide together until they are the same
//    colour -- that IS red-green colour blindness, shown rather than described.
// ─────────────────────────────────────────────────────────────────────────────
export function ColdOpen() {
  const frame = useCurrentFrame()

  // 0 -> 1 = normal vision -> red-green colour blindness.
  const t = ramp(frame, 22, 40, INOUT)
  const red = interpolateColor(t, [209, 73, 63], [138, 129, 56])
  const green = interpolateColor(t, [63, 156, 74], [143, 138, 61])
  const gap = interpolate(t, [0, 1], [40, 0])

  return (
    <AbsoluteFill style={{ ...page, alignItems: 'center', justifyContent: 'center' }}>
      <Glow />
      <In at={0} len={14}>
        <div style={{ fontSize: 62, fontWeight: 700, textAlign: 'center' }}>
          Red and green stop being different colours.
        </div>
      </In>

      <div style={{ display: 'flex', gap, marginTop: 60 }}>
        <Pop at={12} len={14}>
          <div style={{ width: 380, height: 220, borderRadius: 16, background: red }} />
        </Pop>
        <Pop at={16} len={14}>
          <div style={{ width: 380, height: 220, borderRadius: 16, background: green }} />
        </Pop>
      </div>

      <In at={62} len={14}>
        <div style={{ fontSize: 30, color: C.muted, marginTop: 46, textAlign: 'center', maxWidth: 1100 }}>
          That is deuteranomaly - the common form of red-green colour blindness,
          about 1 in 12 men. ACRA rebuilds the colours so the difference survives.
        </div>
      </In>
    </AbsoluteFill>
  )
}

/** Blend two rgb triples and return a css colour. Kept local; used once. */
function interpolateColor(t, a, b) {
  const c = a.map((v, i) => Math.round(v + (b[i] - v) * t))
  return `rgb(${c[0]},${c[1]},${c[2]})`
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. Single Image: drop a file.
// ─────────────────────────────────────────────────────────────────────────────
export function SingleDrop() {
  const frame = useCurrentFrame()
  const dropped = frame > 44
  const glow = interpolate(Math.sin(frame / 6), [-1, 1], [0.4, 1])

  return (
    <AbsoluteFill style={page}>
      <Glow />
      <Head kicker="Single Image Analysis" title="One image, all the controls" />

      <In at={10} len={14}>
        <div
          style={{
            width: 900,
            height: 300,
            border: dropped
              ? `3px solid ${C.primary}`
              : `3px dashed rgba(6,148,185,${glow})`,
            background: dropped ? 'rgba(6,148,185,0.12)' : 'rgba(6,148,185,0.05)',
            borderRadius: 18,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 14,
          }}
        >
          {dropped ? (
            <Pop at={46} len={10}>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 46 }}>🖼</div>
                <div style={{ fontSize: 30, fontWeight: 600, marginTop: 10 }}>
                  bar-chart.png
                </div>
                <div style={{ fontSize: 22, color: C.dim, marginTop: 6 }}>1.4 MB · ready</div>
              </div>
            </Pop>
          ) : (
            <>
              <div style={{ fontSize: 58 }}>⬆</div>
              <div style={{ fontSize: 30, fontWeight: 600 }}>Drag an image here</div>
              <div style={{ fontSize: 22, color: C.dim }}>JPEG or PNG, up to 10 MB</div>
            </>
          )}
        </div>
      </In>

      <In at={24} len={14} style={{ marginTop: 34, fontSize: 30, color: C.muted, maxWidth: 900 }}>
        Drag it in, click to browse, or shoot it with your phone camera.
      </In>

      <Cursor
        path={[
          { x: 1500, y: 820, at: 14 },
          { x: 620, y: 340, at: 42 },
        ]}
        clicks={[44]}
      />
    </AbsoluteFill>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// 3. Single Image: pick the type of colour blindness, then run it.
// ─────────────────────────────────────────────────────────────────────────────
function Choice({ label, desc, selected, at }) {
  return (
    <In at={at} len={12} from="up">
      <div
        style={{
          width: 420,
          padding: '22px 24px',
          borderRadius: 14,
          border: `2px solid ${selected ? C.primary : C.border}`,
          background: selected ? 'rgba(6,148,185,0.12)' : C.surface,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div
            style={{
              width: 22,
              height: 22,
              borderRadius: '50%',
              border: `2px solid ${selected ? C.primary : C.dim}`,
              background: selected ? C.primary : 'transparent',
            }}
          />
          <div style={{ fontSize: 28, fontWeight: 600 }}>{label}</div>
        </div>
        <div style={{ fontSize: 21, color: C.muted, marginTop: 10, paddingLeft: 36 }}>{desc}</div>
      </div>
    </In>
  )
}

export function SingleSettings() {
  const frame = useCurrentFrame()
  const picked = frame > 40
  // The severity slider is dragged between frames 52 and 76.
  const sev = interpolate(frame, [52, 76], [0.5, 0.85], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: OUT,
  })

  return (
    <AbsoluteFill style={page}>
      <Glow />
      <Head kicker="Step 2" title="Say which kind, and how strong" />

      <div style={{ display: 'flex', gap: 30 }}>
        <Choice label="Deuteranomaly" desc="Reduced green sensitivity" selected={picked} at={12} />
        <Choice label="Deuteranopia" desc="No green sensitivity · max" selected={false} at={16} />
      </div>

      <In at={44} len={14} style={{ marginTop: 44, width: 870 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 24, color: C.muted }}>
          <span>Severity</span>
          <span style={{ color: C.text, fontVariantNumeric: 'tabular-nums' }}>{sev.toFixed(2)}</span>
        </div>
        <div
          style={{
            marginTop: 14,
            height: 10,
            borderRadius: 5,
            background: C.elevated,
            position: 'relative',
          }}
        >
          <div
            style={{
              height: '100%',
              width: `${sev * 100}%`,
              borderRadius: 5,
              background: C.primary,
            }}
          />
          <div
            style={{
              position: 'absolute',
              top: -9,
              left: `calc(${sev * 100}% - 14px)`,
              width: 28,
              height: 28,
              borderRadius: '50%',
              background: '#fff',
              border: `3px solid ${C.primary}`,
            }}
          />
        </div>
      </In>

      <In at={30} len={16} from="right"
        style={{ position: 'absolute', right: 90, top: 210, width: 700 }}
      >
        <div style={{ fontSize: 30, lineHeight: 1.65, color: C.muted }}>
          <strong style={{ color: C.text }}>Deuteranomaly</strong> is the mild,
          common form - green is weak but still there.
          <strong style={{ color: C.text }}> Deuteranopia</strong> is the full
          version, no green at all, so the strength slider disappears.
        </div>
        <div style={{ fontSize: 26, lineHeight: 1.65, color: C.dim, marginTop: 26 }}>
          Not sure? Leave it on Deuteranomaly at 0.8. That is the setting most
          red-green colour blindness sits near.
        </div>
      </In>

      <In at={84} len={12} style={{ marginTop: 46 }}>
        <div
          style={{
            width: 870,
            background: C.primary,
            borderRadius: 12,
            padding: '20px 0',
            textAlign: 'center',
            fontSize: 28,
            fontWeight: 700,
          }}
        >
          Analyze Image
        </div>
      </In>

      {/* Coordinates read off a rendered still, not guessed -- the first
          attempt put the click 180px below the button. */}
      <Cursor
        path={[
          { x: 1500, y: 900, at: 8 },
          { x: 300, y: 292, at: 38 },
          { x: 525, y: 446, at: 52 },
          { x: 829, y: 446, at: 76 },
          { x: 525, y: 541, at: 96 },
        ]}
        clicks={[40, 98]}
      />
    </AbsoluteFill>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// 4. Single Image: the result.
// ─────────────────────────────────────────────────────────────────────────────
function Metric({ name, value, at }) {
  return (
    <Pop at={at} len={12}>
      <div
        style={{
          background: C.surface,
          border: `1px solid ${C.border}`,
          borderRadius: 14,
          padding: '20px 26px',
          minWidth: 300,
        }}
      >
        <div style={{ fontSize: 21, color: C.muted }}>{name}</div>
        <div
          style={{
            fontSize: 40,
            fontWeight: 700,
            color: C.pass,
            marginTop: 6,
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {value}
        </div>
      </div>
    </Pop>
  )
}

function MiniPanel({ colors, caption, at, boxes = false }) {
  return (
    <In at={at} len={14} from="up">
      <div
        style={{
          width: 360,
          height: 200,
          borderRadius: 12,
          border: `1px solid ${C.border}`,
          display: 'flex',
          overflow: 'hidden',
          position: 'relative',
        }}
      >
        {colors.map((c, i) => (
          <div key={i} style={{ flex: 1, background: c }} />
        ))}
        {boxes && (
          <div
            style={{
              position: 'absolute',
              left: 40,
              top: 40,
              width: 170,
              height: 110,
              border: `3px solid ${C.amber}`,
              borderRadius: 6,
            }}
          />
        )}
      </div>
      <div style={{ fontSize: 21, color: C.muted, marginTop: 10, textAlign: 'center' }}>
        {caption}
      </div>
    </In>
  )
}

export function SingleResult() {
  return (
    <AbsoluteFill style={page}>
      <Glow />
      <Head kicker="Step 3" title="Four panels, then the numbers" />

      <div style={{ display: 'flex', gap: 26 }}>
        <MiniPanel colors={['#d1493f', '#3f9c4a']} caption="Original" at={10} />
        <MiniPanel colors={['#8a8138', '#8f8a3d']} caption="Simulated" at={16} />
        <MiniPanel colors={['#c9552b', '#2f7fb8']} caption="Re-encoded" at={22} boxes />
        <MiniPanel colors={['#c9552b', '#2f7fb8']} caption="Re-encoded, simulated" at={28} />
      </div>

      <div style={{ display: 'flex', gap: 24, marginTop: 40 }}>
        <Metric name="ΔE Improvement" value="18.4" at={44} />
        <Metric name="Conflicts Resolved" value="92%" at={50} />
        <Metric name="Naturalness (ΔE₀₀)" value="6.1" at={56} />
      </div>

      <In at={70} len={14} style={{ marginTop: 36, fontSize: 28, color: C.muted, maxWidth: 1400 }}>
        Green ticks mean the fix cleared the thresholds. Download it, re-run with
        different settings, or start another image.
      </In>
    </AbsoluteFill>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// 5. Bulk: the queue.
// ─────────────────────────────────────────────────────────────────────────────
const ROWS = [
  'bar-chart.png',
  'heatmap.jpg',
  'metro-map.png',
  'survey-results.png',
  'risk-matrix.jpg',
  'poster-draft.png',
]

function Row({ name, i, frame }) {
  // Each row starts 9 frames after the one above and takes 24 frames to finish.
  const start = 34 + i * 9
  const done = frame > start + 24
  const running = frame > start && !done
  const status = done ? 'Done' : running ? 'Processing' : 'Pending'
  const colour = done ? C.pass : running ? C.primary : C.dim
  const prog = interpolate(frame, [start, start + 24], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: INOUT,
  })

  return (
    <In at={i * 3} len={10} from="up">
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 24,
          background: C.surface,
          border: `1px solid ${done ? 'rgba(34,197,94,0.4)' : C.border}`,
          borderRadius: 12,
          padding: '16px 24px',
          width: 1560,
        }}
      >
        <div style={{ width: 44, height: 44, borderRadius: 8, background: C.elevated }} />
        <div style={{ flex: 1, fontSize: 25 }}>{name}</div>
        <div style={{ width: 320, height: 8, borderRadius: 4, background: C.elevated }}>
          <div
            style={{ height: '100%', width: `${prog * 100}%`, borderRadius: 4, background: colour }}
          />
        </div>
        <div
          style={{
            fontSize: 20,
            fontWeight: 600,
            color: colour,
            width: 130,
            textAlign: 'right',
          }}
        >
          {status}
        </div>
      </div>
    </In>
  )
}

export function BulkQueue() {
  const frame = useCurrentFrame()
  return (
    <AbsoluteFill style={page}>
      <Glow />
      <Head kicker="Bulk Processing" title="Up to 50 images in one go" />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {ROWS.map((name, i) => (
          <Row key={name} name={name} i={i} frame={frame} />
        ))}
      </div>
      <In at={112} len={14} style={{ marginTop: 32 }}>
        <Bar at={112} len={26} width={1560} label="Batch complete" />
      </In>
    </AbsoluteFill>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// 6. Which one to use, and the outro.
// ─────────────────────────────────────────────────────────────────────────────
export function WhichOne() {
  return (
    <AbsoluteFill style={page}>
      <Glow />
      <Head kicker="Which one" title="Single to tune it, Bulk to clear a pile" />
      <div style={{ display: 'flex', gap: 40, marginTop: 10 }}>
        {[
          {
            t: 'Single Image',
            at: 12,
            lines: [
              'Change the settings and re-run.',
              'Read every metric in full.',
              'Best when the image matters.',
            ],
          },
          {
            t: 'Bulk',
            at: 20,
            lines: [
              'Drop up to 50 files at once.',
              'One setting for the whole batch.',
              'Download them as they finish.',
            ],
          },
        ].map(({ t, at, lines }) => (
          <In key={t} at={at} len={14} from="up">
            <div
              style={{
                width: 700,
                background: C.surface,
                border: `1px solid ${C.border}`,
                borderRadius: 18,
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  height: 4,
                  background: `linear-gradient(90deg, ${C.orange}, ${C.primary}, ${C.amber})`,
                }}
              />
              <div style={{ padding: 32 }}>
                <div style={{ fontSize: 36, fontWeight: 700 }}>{t}</div>
                {lines.map((l, i) => (
                  <In key={l} at={at + 8 + i * 4} len={10} from="left">
                    <div style={{ fontSize: 26, color: C.muted, marginTop: 16 }}>• {l}</div>
                  </In>
                ))}
              </div>
            </div>
          </In>
        ))}
      </div>
      <In at={60} len={14} style={{ marginTop: 46 }}>
        <div style={{ fontSize: 30, color: C.dim }}>
          Either way, your images are deleted automatically after 24 hours.
        </div>
      </In>
    </AbsoluteFill>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// 7. Where the images actually go. People ask this before they upload a chart
//    from work, and "trust us" is not an answer -- so this shows the clock.
// ─────────────────────────────────────────────────────────────────────────────
export function Storage() {
  const frame = useCurrentFrame()
  // A 24-hour dial that sweeps round once, then the file card fades out.
  const sweep = ramp(frame, 26, 60, INOUT)
  const gone = ramp(frame, 88, 18)

  const R = 92
  const CIRC = 2 * Math.PI * R

  return (
    <AbsoluteFill style={page}>
      <Glow />
      <Head kicker="Your files" title="Deleted after 24 hours, on their own" />

      <div style={{ display: 'flex', gap: 70, alignItems: 'center', marginTop: 10 }}>
        <In at={10} len={14}>
          <div style={{ position: 'relative', width: 220, height: 220 }}>
            <svg width="220" height="220" style={{ transform: 'rotate(-90deg)' }}>
              <circle cx="110" cy="110" r={R} fill="none" stroke={C.elevated} strokeWidth="14" />
              <circle
                cx="110"
                cy="110"
                r={R}
                fill="none"
                stroke={sweep > 0.98 ? C.pass : C.primary}
                strokeWidth="14"
                strokeLinecap="round"
                strokeDasharray={CIRC}
                strokeDashoffset={CIRC * (1 - sweep)}
              />
            </svg>
            <div
              style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <div style={{ fontSize: 44, fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                {Math.round(sweep * 24)}h
              </div>
              <div style={{ fontSize: 19, color: C.dim, marginTop: 2 }}>
                {sweep > 0.98 ? 'deleted' : 'stored'}
              </div>
            </div>
          </div>
        </In>

        <div style={{ flex: 1 }}>
          <In at={16} len={14} from="right">
            <div
              style={{
                opacity: 1 - gone,
                transform: `scale(${1 - gone * 0.06})`,
                display: 'flex',
                alignItems: 'center',
                gap: 22,
                background: C.surface,
                border: `1px solid ${C.border}`,
                borderRadius: 14,
                padding: '20px 26px',
                width: 780,
              }}
            >
              <div style={{ fontSize: 34 }}>🖼</div>
              <div>
                <div style={{ fontSize: 26, fontWeight: 600 }}>bar-chart.png</div>
                <div style={{ fontSize: 20, color: C.dim, marginTop: 4 }}>
                  original + re-encoded copy
                </div>
              </div>
            </div>
          </In>

          <In at={96} len={16} from="up">
            <div style={{ fontSize: 30, lineHeight: 1.65, color: C.muted, marginTop: 34, width: 820 }}>
              Nothing is kept for training and nothing is shared. Do not want to
              wait the 24 hours? Delete one result from its page, or wipe the lot
              from <strong style={{ color: C.text }}>Account settings</strong>,
              under your email in the top-right corner.
            </div>
          </In>
        </div>
      </div>
    </AbsoluteFill>
  )
}
