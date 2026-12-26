// Same fields as the backend export, used for results retained in Offline mode.
export const METRIC_COLUMNS = [
  'source', 'id', 'filename', 'created_at', 'cvd_type', 'severity',
  'de_before', 'de_after', 'de_improvement', 'conflicts_found', 'conflicts_resolved',
  'conflict_resolution_rate', 'new_conflicts', 'unresolved_conflicts',
  'new_conflict_pairs', 'unresolved_pairs', 'naturalness', 'no_conflict',
  'pass_de', 'pass_resolution', 'pass_naturalness',
]

export function deviceMetricRow(job) {
  const m = job.metrics || {}
  const d = m.conflict_diagnostics || {}
  const intOrZero = value => {
    if (value == null || value === '' || typeof value === 'boolean') return 0
    const parsed = Number(value)
    return Number.isFinite(parsed) ? Math.trunc(parsed) : 0
  }
  const found = intOrZero(m.conflicts_found ?? m.n_conflicts_total ?? 0)
  const resolved = intOrZero(m.n_conflicts_resolved ?? d.resolved_pairs?.length ?? 0)
  const number = value => {
    if (value == null || value === '' || typeof value === 'boolean') return null
    const parsed = Number(value)
    return Number.isFinite(parsed) ? Math.round(parsed * 1e6) / 1e6 : null
  }
  const pairs = list => (list || []).map(pair => pair.join('-')).join(';')
  const passFlag = (metricsKey, rowKey) => (
    Object.hasOwn(m, metricsKey) ? m[metricsKey] === true : job[rowKey] === true
  )
  return {
    source: 'job', id: job.job_id, filename: job.filename || '', created_at: job.created_at,
    cvd_type: job.cvd_type, severity: number(job.severity),
    de_before: number(m.de_before_mean), de_after: number(m.de_after_mean),
    de_improvement: number(m.delta_e_improvement ?? m.de_improvement),
    conflicts_found: found, conflicts_resolved: resolved,
    conflict_resolution_rate: number(m.conflict_resolution_rate),
    new_conflicts: d.new_pairs?.length || 0, unresolved_conflicts: d.unresolved_pairs?.length || 0,
    new_conflict_pairs: pairs(d.new_pairs), unresolved_pairs: pairs(d.unresolved_pairs),
    naturalness: number(m.naturalness_preservation), no_conflict: Boolean(m.already_accessible) || found === 0,
    pass_de: passFlag('pass_de_improvement', 'pass_de'),
    pass_resolution: passFlag('pass_resolution_rate', 'pass_resolution'),
    pass_naturalness: passFlag('pass_naturalness', 'pass_naturalness'),
  }
}

export function metricsCsv(rows) {
  const cell = value => {
    let text = value == null ? '' : String(value)
    const startsWithControlPrefix = typeof value === 'string' && value.length > 0
      && '\t\r\n\v\f'.includes(value[0])
    if (typeof value === 'string' && (startsWithControlPrefix || /^\s*[=+@-]/.test(value))) text = "'" + text
    return /[",\r\n]/.test(text) ? '"' + text.replaceAll('"', '""') + '"' : text
  }
  return [METRIC_COLUMNS.join(','), ...rows.map(row => METRIC_COLUMNS.map(key => cell(row[key])).join(','))].join('\n') + '\n'
}
