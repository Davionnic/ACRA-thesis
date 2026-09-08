export const DEFAULT_CVD_SETTINGS = { cvd_subtype: 'deuteranomaly', severity: 0.8 }

export const PROCESS_DEFAULTS = { conf_threshold: 0.30, seg_soft: 8.0 }

// The severity the backend will actually be sent. Deuteranopia means "no green
// cone at all", which is severity 1.0 by definition -- the subtype buttons are
// a shortcut for the two ends of the same dial, not two separate conditions.
//
// Use this anywhere the UI draws a simulation, so the picture on screen is
// computed at the same severity as the numbers beside it.
export function effectiveSeverity(settings) {
  return settings?.cvd_subtype === 'deuteranopia' ? 1.0 : settings?.severity
}

export function toProcessArgs(file, settings) {
  const severity = effectiveSeverity(settings)
  return {
    file,
    cvd_type: 'deutan',
    severity,
    ...PROCESS_DEFAULTS,
  }
}

// Both subtypes are processed as cvd_type 'deutan'; what separates them is the
// severity, which toProcessArgs pins to 1.0 for deuteranopia (no green
// sensitivity at all) and leaves below 1 for deuteranomaly (reduced green
// sensitivity). So a stored job carries the distinction in its severity, not in
// a field of its own -- read it back the same way it was written.
export function cvdSubtypeOf(job) {
  if (job?.cvd_type && job.cvd_type !== 'deutan') return job.cvd_type
  return Number(job?.severity) >= 1 ? 'deuteranopia' : 'deuteranomaly'
}
