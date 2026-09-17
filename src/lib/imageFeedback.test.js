import { describe, it, expect } from 'vitest'
import { imageFeedback } from './imageFeedback'

const box = (cls, conf = 0.9) => ({ class: cls, conf })

describe('imageFeedback', () => {
  it('warns when nothing was detected', () => {
    expect(imageFeedback({ boxes: [], metrics: {} }).title).toMatch(/not be a public/)
  })
  it('warns when only people were detected', () => {
    expect(imageFeedback({ boxes: [box('exclude-person')] }).title).toMatch(/people/)
  })
  it('warns on low confidence', () => {
    expect(imageFeedback({ boxes: [box('roi-text', 0.2)] }).title).toMatch(/unsure/)
  })
  it('says info when there were no conflicts', () => {
    expect(imageFeedback({ boxes: [box('roi-text')], metrics: { conflicts_found: 0 } }).level).toBe('info')
  })
  it('stays quiet when boxes are missing', () => {
    expect(imageFeedback({ metrics: { conflicts_found: 0 } })).toBeNull()
  })
  it('stays quiet on a normal result', () => {
    expect(imageFeedback({ boxes: [box('roi-text')], metrics: { conflicts_found: 3 } })).toBeNull()
  })
})
