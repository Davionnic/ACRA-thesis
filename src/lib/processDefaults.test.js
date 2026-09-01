import { describe, expect, it } from 'vitest'
import { PROCESS_DEFAULTS, toProcessArgs, cvdSubtypeOf } from './processDefaults'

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

// Storage lists the two subtypes separately, but the backend stores both as
// cvd_type 'deutan' -- the only thing that tells them apart is the severity
// toProcessArgs wrote. If these two ever disagree, jobs land in the wrong
// filter and the list looks empty.
describe('cvdSubtypeOf', () => {
  it('reads back what toProcessArgs wrote, for both subtypes', () => {
    for (const subtype of ['deuteranomaly', 'deuteranopia']) {
      const args = toProcessArgs({}, { cvd_subtype: subtype, severity: 0.8 })
      expect(cvdSubtypeOf(args)).toBe(subtype)
    }
  })

  it('treats a below-1 severity as deuteranomaly', () => {
    expect(cvdSubtypeOf({ cvd_type: 'deutan', severity: 0.4 })).toBe('deuteranomaly')
    expect(cvdSubtypeOf({ cvd_type: 'deutan', severity: 0.99 })).toBe('deuteranomaly')
  })

  it('leaves a genuinely different cvd_type alone', () => {
    expect(cvdSubtypeOf({ cvd_type: 'protan', severity: 1.0 })).toBe('protan')
  })
})
