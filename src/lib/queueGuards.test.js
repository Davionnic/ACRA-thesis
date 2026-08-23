import { describe, expect, it } from 'vitest'
import { canRunTestQueue } from './queueGuards'

describe('canRunTestQueue', () => {
  it('enables when there are pending images, a subtype, and the API is configured', () => {
    expect(canRunTestQueue({ pending: 2, cvdSubtype: 'deuteranomaly', apiConfigured: true })).toBe(true)
  })

  it('stays disabled without pending images', () => {
    expect(canRunTestQueue({ pending: 0, cvdSubtype: 'deuteranomaly', apiConfigured: true })).toBe(false)
  })

  it('stays disabled without a CVD subtype', () => {
    expect(canRunTestQueue({ pending: 1, cvdSubtype: undefined, apiConfigured: true })).toBe(false)
  })

  it('stays disabled when the backend is offline', () => {
    expect(canRunTestQueue({ pending: 1, cvdSubtype: 'deuteranomaly', apiConfigured: false })).toBe(false)
  })
})
