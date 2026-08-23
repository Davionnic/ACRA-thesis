export const DEFAULT_CVD_SETTINGS = { cvd_subtype: 'deuteranomaly', severity: 0.8 }

export const PROCESS_DEFAULTS = { conf_threshold: 0.30, seg_soft: 8.0 }

export function toProcessArgs(file, settings) {
  const severity = settings.cvd_subtype === 'deuteranopia' ? 1.0 : settings.severity
  return {
    file,
    cvd_type: 'deutan',
    severity,
    ...PROCESS_DEFAULTS,
  }
}
