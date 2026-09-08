import React from 'react'
import { AbsoluteFill, Sequence } from 'remotion'
import { C } from './theme'
import { Outro, StepPrivacy, StepResult, StepSignUp, StepUpload, Title } from './scenes'

// One entry per scene. Durations are in FRAMES, and the composition runs at
// 30fps, so 150 frames = 5 seconds. TOTAL_FRAMES below is derived from this
// list -- never type the total in twice, or the video ends mid-sentence the
// first time a scene gets longer.
export const SCENES = [
  { Comp: Title, seconds: 5 },
  { Comp: StepSignUp, seconds: 8 },
  { Comp: StepUpload, seconds: 7 },
  { Comp: StepResult, seconds: 9 },
  { Comp: StepPrivacy, seconds: 7 },
  { Comp: Outro, seconds: 5 },
]

export const FPS = 30
export const TOTAL_FRAMES = SCENES.reduce((n, s) => n + s.seconds * FPS, 0)

export function Tutorial() {
  let at = 0
  return (
    <AbsoluteFill style={{ backgroundColor: C.bg }}>
      {SCENES.map(({ Comp, seconds }, i) => {
        const from = at
        at += seconds * FPS
        return (
          <Sequence key={i} from={from} durationInFrames={seconds * FPS}>
            <Comp />
          </Sequence>
        )
      })}
    </AbsoluteFill>
  )
}
