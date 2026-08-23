import { describe, expect, it } from 'vitest'
import { PROCESS_DEFAULTS, toProcessArgs } from './processDefaults'

describe('toProcessArgs', () => {
  it('sends deutan with shared process defaults', () => {
    const file = { name: 'a.png' }
    const args = toProcessArgs(file, { cvd_subtype: 'deuteranomaly', severity: 0.7 })
    expect(args).toEqual({
      file,
      cvd_type: 'deutan',
      severity: 0.7,
      ...PROCESS_DEFAULTS,
    })
  })

  it('forces severity 1.0 for deuteranopia', () => {
    const args = toProcessArgs({}, { cvd_subtype: 'deuteranopia', severity: 0.4 })
    expect(args.severity).toBe(1.0)
    expect(args.cvd_type).toBe('deutan')
  })
})
