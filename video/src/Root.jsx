import React from 'react'
import { Composition } from 'remotion'
import { FPS, TOTAL_FRAMES, Tutorial } from './Tutorial'
import { FPS as HOWTO_FPS, TOTAL_FRAMES as HOWTO_FRAMES, HowTo } from './HowTo'
import { CLIP_FRAMES, FPS as CLIP_FPS, StepClip } from './StepClips'

export function RemotionRoot() {
  return (
    <>
      {/* The overall "what is ACRA" piece. */}
      <Composition
        id="Tutorial"
        component={Tutorial}
        durationInFrames={TOTAL_FRAMES}
        fps={FPS}
        width={1920}
        height={1080}
      />
      {/* The hands-on one: Single and Bulk, with a cursor driving the UI. */}
      <Composition
        id="HowTo"
        component={HowTo}
        durationInFrames={HOWTO_FRAMES}
        fps={HOWTO_FPS}
        width={1920}
        height={1080}
      />
      {/* One composition, five clips. `step` is passed with --props at render
          time rather than five near-identical compositions, so a change to the
          shared furniture cannot drift between them. Small and silent: these
          play inside the walkthrough modal, which the reader clicks through. */}
      <Composition
        id="StepClip"
        component={StepClip}
        durationInFrames={CLIP_FRAMES}
        fps={CLIP_FPS}
        width={960}
        height={540}
        defaultProps={{ step: 1 }}
      />
    </>
  )
}
