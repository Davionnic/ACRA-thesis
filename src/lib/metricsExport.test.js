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
})
