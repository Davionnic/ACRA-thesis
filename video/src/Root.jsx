import React from 'react'
import { Composition } from 'remotion'
import { FPS, TOTAL_FRAMES, Tutorial } from './Tutorial'

export function RemotionRoot() {
  return (
    <Composition
      id="Tutorial"
      component={Tutorial}
      durationInFrames={TOTAL_FRAMES}
      fps={FPS}
      width={1920}
      height={1080}
    />
  )
}
