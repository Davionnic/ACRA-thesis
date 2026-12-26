import { describe, expect, it } from 'vitest'
import { deviceMetricRow, metricsCsv } from './metricsExport'

describe('device metrics export', () => {
  it('retains a failing result and a no-conflict result with the same export columns', () => {
    const failed = deviceMetricRow({ job_id: 'device-fail', metrics: { conflicts_found: 4,
      conflict_resolution_rate: 0.5, pass_resolution_rate: false,
      conflict_diagnostics: { resolved_pairs: [[0, 1]], new_pairs: [[2, 3]], unresolved_pairs: [[4, 5]] } } })
    const clear = deviceMetricRow({ job_id: 'device-clear', metrics: { conflicts_found: 0, pass_resolution_rate: true } })
    expect(failed).toMatchObject({ no_conflict: false, pass_resolution: false, new_conflict_pairs: '2-3', unresolved_pairs: '4-5' })
    expect(clear).toMatchObject({ no_conflict: true, pass_resolution: true })
    expect(metricsCsv([failed, clear]).split('\n')).toHaveLength(4)
  })
  it('quotes filenames and prevents spreadsheet formula execution while JSON remains unchanged', () => {
    const row = deviceMetricRow({ job_id: 'device-test', filename: '=HYPERLINK("example")', metrics: {} })
    expect(metricsCsv([row])).toContain('"\'=HYPERLINK(""example"")"')
    expect(row.filename).toBe('=HYPERLINK("example")')
    expect(metricsCsv([{ filename: 'line\nbreak,photo.png' }])).toContain('"line\nbreak,photo.png"')
  })
  it('checks pass flags strictly and sanitizes boolean or non-finite conflict counts', () => {
    const row = deviceMetricRow({
      job_id: 'device-odd',
      metrics: {
        conflicts_found: Number.NaN,
        n_conflicts_resolved: true,
        pass_resolution_rate: 0.5,
        pass_de_improvement: 1,
        pass_naturalness: true,
      },
    })
    expect(row).toMatchObject({
      conflicts_found: 0,
      conflicts_resolved: 0,
      no_conflict: true,
      pass_resolution: false,
      pass_de: false,
      pass_naturalness: true,
    })
    const infRow = deviceMetricRow({
      job_id: 'device-inf',
      metrics: { conflicts_found: Number.POSITIVE_INFINITY, n_conflicts_resolved: Number.NEGATIVE_INFINITY },
    })
    expect(infRow).toMatchObject({ conflicts_found: 0, conflicts_resolved: 0, no_conflict: true })
  })
  it('prefixes standalone control-prefix filenames and honors explicit null pass flags', () => {
    const nullOverride = deviceMetricRow({
      job_id: 'device-null',
      pass_de: true,
      pass_resolution: true,
      pass_naturalness: true,
      metrics: { pass_de_improvement: null, pass_resolution_rate: null, pass_naturalness: null },
    })
    expect(nullOverride).toMatchObject({ pass_de: false, pass_resolution: false, pass_naturalness: false })
    for (const prefix of ['\t', '\r', '\n', '\x0b', '\x0c']) {
      const csv = metricsCsv([{ filename: `${prefix}photo.png` }])
      expect(csv).toContain(`'${prefix}photo.png`)
    }
  })
})
