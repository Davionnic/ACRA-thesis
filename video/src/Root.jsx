import React from 'react'
import { Composition } from 'remotion'
import { FPS, TOTAL_FRAMES, Tutorial } from './Tutorial'
import { FPS as HOWTO_FPS, TOTAL_FRAMES as HOWTO_FRAMES, HowTo } from './HowTo'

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
    </>
  )
}
