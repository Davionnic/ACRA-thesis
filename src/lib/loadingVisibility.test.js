import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { ProcessingStatus } from '../components/upload/ProcessingStatus'
import { SkeletonCard } from '../components/ui/Skeleton'
import { StatsPanel } from '../components/dashboard/Panels'
import { Button } from '../components/ui/Button'
import { annotationTextColor, CLASS_COLORS } from './annotationColors'

describe('processing and loading visibility', () => {
  it('preserves the overview structure before its jobs arrive', () => {
    const html = renderToStaticMarkup(React.createElement(StatsPanel, {jobs: [], loading: true}))
    expect(html).toContain('Overview')
    expect(html).toContain('Total Analyses')
    expect(html).toContain('shimmer')
    expect(renderToStaticMarkup(React.createElement(StatsPanel, {jobs: []}))).toBe('')
  })
  it.each([0, 42, 99])('shows measured offline preparation progress at %s percent', progress => {
    const html = renderToStaticMarkup(React.createElement(ProcessingStatus, {
      preparationProgress: progress, onCancel: () => {},
    }))
    expect(html).toContain('Preparing offline mode')
    expect(html).toContain('aria-label="Offline preparation"')
    expect(html).toContain(`aria-valuenow="${progress}"`)
    expect(html).toContain(`${progress}% ready`)
    expect(html).toContain('aria-label="Cancel download"')
    expect(html).not.toContain('until your result appears')
  })
  it('shows actual device progress including zero', () => {
    const html = renderToStaticMarkup(React.createElement(ProcessingStatus, {
      deviceProgress: { percent: 0, title: 'Loading the device engine' }, elapsed: 1100,
    }))
    expect(html).toContain('aria-valuenow="0"')
    expect(html).toContain('Loading the device engine')
    expect(html).not.toContain('remaining')
  })
  it('keeps server processing indeterminate after upload completion', () => {
    const html = renderToStaticMarkup(React.createElement(ProcessingStatus, { upload: { percent: 100 } }))
    expect(html).toContain('processing-indeterminate')
    expect(html).not.toContain('aria-valuenow')
    expect(html).not.toContain('100% processed')
  })
  it('keeps the upload progress and cancel control visible', () => {
    const html = renderToStaticMarkup(React.createElement(ProcessingStatus, { upload: { percent: 56 }, onCancel: () => {} }))
    expect(html).toContain('aria-valuenow="56"')
    expect(html).toContain('56% uploaded')
    expect(html).toContain('Cancel processing')
  })
  it('uses animated structured skeletons without exposing placeholder text', () => {
    const html = renderToStaticMarkup(React.createElement(SkeletonCard))
    expect(html).toContain('h-36')
      expect(html).toContain('p-3 flex flex-col gap-2')
      expect(html).not.toContain('mb-4')
    expect(html).toContain('aria-hidden="true"')
  })
  it('retains the primary button background while loading', () => {
    const html = renderToStaticMarkup(React.createElement(Button, { loading: true }, 'Loading'))
    expect(html).toContain('var(--button-primary)')
  })
  it.each(Object.entries(CLASS_COLORS))('uses readable text on the %s annotation chip', (name, background) => {
    const color = annotationTextColor(background)
    const channels = background.slice(1).match(/../g).map(value => {
      const channel = parseInt(value, 16) / 255
      return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
    })
    const luminance = channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722
    const ratio = color === '#000000' ? (luminance + 0.05) / 0.05 : 1.05 / (luminance + 0.05)
    expect(ratio).toBeGreaterThanOrEqual(4.5)
  })
})
