import React from 'react'
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame } from 'remotion'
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
import timing from './timing.json'

export const FPS = 30

// Scenes overlap by this many frames and cross-fade through the gap. Hard cuts
// between full-screen scenes read as a slideshow; a 12-frame dissolve (under
// half a second) is what makes it feel like one continuous piece.
const OVERLAP = 12

// Silence after each narration line before the next scene begins, so sentences
// do not run into each other.
const TAIL = 0.65

// The voice starts a few frames in, once the cross-fade has finished. Starting
// it at frame 0 means the first word plays over the tail of the previous scene.
const AUDIO_IN = 10

// Every scene names its narration file. The LENGTH comes from timing.json,
// which narrate.py writes by measuring the finished MP3 -- so a scene is
// exactly as long as the sentence it has to say, plus a breath. Type a length
// in by hand and the first rewrite of a line clips the audio mid-word.
export const SCENES = [
  { Comp: ColdOpen,       audio: '01-cold-open' },
  { Comp: SingleDrop,     audio: '02-drop' },
  { Comp: SingleSettings, audio: '03-settings' },
  { Comp: SingleResult,   audio: '04-result' },
  { Comp: BulkQueue,      audio: '05-bulk' },
  { Comp: Storage,        audio: '06-storage' },
  { Comp: WhichOne,       audio: '07-which' },
  { Comp: Outro,          audio: '08-outro' },
].map((s) => ({
  ...s,
  frames: Math.ceil((timing[s.audio] + TAIL) * FPS) + AUDIO_IN,
}))

// Each scene after the first starts OVERLAP frames early, so the total is the
// sum minus one overlap per join. Derived, never typed twice.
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
      {SCENES.map(({ Comp, frames, audio }, i) => {
        const from = at
        at += frames - OVERLAP
        return (
          <Sequence key={i} from={from} durationInFrames={frames}>
            <Dissolve frames={frames}>
              <Comp />
            </Dissolve>
            {/* staticFile() resolves against video/public, which is where
                narrate.py writes. The nested Sequence is what delays the
                voice past the cross-fade. */}
            <Sequence from={AUDIO_IN}>
              <Audio src={staticFile(`narration/${audio}.mp3`)} />
            </Sequence>
          </Sequence>
        )
      })}
    </AbsoluteFill>
  )
}
