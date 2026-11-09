import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, it, expect } from 'vitest'
import { MetricsPanel } from './MetricsPanel'
const metrics = { delta_e_improvement: 12, conflict_resolution_rate: 1, naturalness_preservation: .3, boxes_detected: 25, conflicts_found: 7, pass_de_improvement: true, pass_resolution_rate: true, pass_naturalness: true }
describe('metric summary limitations', () => {
  it('surfaces newly introduced conflicts even when original-pair metrics pass', () => {
    const html = renderToStaticMarkup(React.createElement(MetricsPanel, {metrics:{...metrics,conflict_diagnostics:{new_pairs:[[3,15]]}}}))
    expect(html).toContain('1 new color conflict')
    expect(html).not.toContain('All accessibility targets passed')
  })
  it('does not call an image accessible when no regions or conflicts were found', () => {
    const html = renderToStaticMarkup(React.createElement(MetricsPanel, {metrics:{...metrics,boxes_detected:0,conflicts_found:0,delta_e_improvement:0,naturalness_preservation:0}}))
    expect(html).toContain('No regions detected')
    expect(html).toContain('Not assessed')
    expect(html).not.toContain('safe for colorblind viewers')
  })
})
