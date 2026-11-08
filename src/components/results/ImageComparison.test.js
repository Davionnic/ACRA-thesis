import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it, vi } from 'vitest'
import { ImageComparison } from './ImageComparison'
import { JobCard } from '../history/JobCard'

vi.mock('../../lib/imageAccess', () => ({ isPrivateImage: url => Boolean(url?.includes('/images/')), fetchImage: vi.fn() }))

describe('image loading presentation', () => {
  it('does not announce pending protected images as unavailable', () => {
    const html = renderToStaticMarkup(React.createElement(ImageComparison, {}))
    expect(html).not.toContain('Image unavailable')
    expect(html).toContain('shimmer')
    expect(html).not.toContain('<img')
  })
  it('shows an honest terminal state for failed images', () => {
    const html = renderToStaticMarkup(React.createElement(ImageComparison, { originalUrl: null, correctedUrl: null }))
    expect(html.match(/Image unavailable/g)).toHaveLength(4)
  })
  it('does not render a thumbnail with an absent source during authenticated loading', () => {
    const job = { job_id: 'pending', corrected_url: 'https://acra-thesis-acra-backend.hf.space/images/jobs/pending/corrected.jpg', expires_at: new Date(Date.now()+60000).toISOString() }
    const html = renderToStaticMarkup(React.createElement(MemoryRouter, null, React.createElement(JobCard, {job})))
    expect(html).not.toContain('<img')
    expect(html).toContain('Loading image')
  })
})
