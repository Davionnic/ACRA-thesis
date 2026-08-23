export function canRunTestQueue({ pending, cvdSubtype, apiConfigured }) {
  return pending > 0 && Boolean(cvdSubtype) && Boolean(apiConfigured)
}
