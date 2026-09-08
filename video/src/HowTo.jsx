import React from 'react'
import { AbsoluteFill, Sequence, interpolate, useCurrentFrame } from 'remotion'
import { C } from './theme'
import { Outro } from './scenes'
import {
  BulkQueue,
  ColdOpen,
  SingleDrop,
  SingleResult,
  SingleSettings,
  Storage,
  WhichOne,
} from './howToScenes'

export const FPS = 30

// Scenes overlap by this many frames and cross-fade through the gap. Hard cuts
// between full-screen scenes read as a slideshow; a 12-frame dissolve (under
// half a second) is what makes it feel like one continuous piece.
const OVERLAP = 12

// Durations in FRAMES. 30 = one second.
export const SCENES = [
  { Comp: ColdOpen, frames: 95 },
  { Comp: SingleDrop, frames: 80 },
  { Comp: SingleSettings, frames: 128 },
  { Comp: SingleResult, frames: 108 },
  { Comp: BulkQueue, frames: 155 },
  { Comp: Storage, frames: 145 },
  { Comp: WhichOne, frames: 100 },
  { Comp: Outro, frames: 72 },
]

// Each scene after the first starts OVERLAP frames early, so the total is the
// sum minus one overlap per join. Derived, never typed twice -- hardcode a
// total and the video cuts off the first time a scene grows.
export const TOTAL_FRAMES =
  SCENES.reduce((n, s) => n + s.frames, 0) - OVERLAP * (SCENES.length - 1)

/** Fades a scene in at its start and out at its end, over OVERLAP frames. */
function Dissolve({ frames, children }) {
  const f = useCurrentFrame()
  const opacity = Math.min(
    interpolate(f, [0, OVERLAP], [0, 1], { extrapolateRight: 'clamp' }),
    interpolate(f, [frames - OVERLAP, frames], [1, 0], { extrapolateLeft: 'clamp' })
  )
  return <AbsoluteFill style={{ opacity }}>{children}</AbsoluteFill>
}

export function HowTo() {
  let at = 0
  return (
    <AbsoluteFill style={{ backgroundColor: C.bg }}>
      {SCENES.map(({ Comp, frames }, i) => {
        const from = at
        at += frames - OVERLAP
        return (
          <Sequence key={i} from={from} durationInFrames={frames}>
            <Dissolve frames={frames}>
              <Comp />
            </Dissolve>
          </Sequence>
        )
      })}
    </AbsoluteFill>
  )
}
