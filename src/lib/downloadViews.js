// The four things a result can be saved as, and how to save one.
//
// Two of them are real files on the server. The other two -- the CVD views --
// only exist on screen: they are the original and corrected images with an SVG
// colour matrix applied at paint time, like looking through tinted glass. No
// file is ever created, which is why they could not be downloaded at all
// before. Those two are re-drawn onto a canvas here and saved as PNG.
//
// Shared by the results page and the storage list so both offer the same four.
import { downloadFile } from './downloadFile'
import { getCvdMatrix, renderSimulatedBlob } from './cvdSimulation'

export const VIEWS = [
  { key: 'original',      label: 'Original',              sim: false, from: 'original'  },
  { key: 'corrected',     label: 'Re-encoded',            sim: false, from: 'corrected' },
  { key: 'original-sim',  label: 'Original - CVD view',   sim: true,  from: 'original'  },
  { key: 'corrected-sim', label: 'Re-encoded - CVD view', sim: true,  from: 'corrected' },
]

export function viewByKey(key) {
  return VIEWS.find((v) => v.key === key) ?? VIEWS[1]
}

/**
 * Save one view of one result.
 *
 * @param {object} view    one entry from VIEWS
 * @param {object} opts    originalUrl, correctedUrl, cvdType, severity, prefix
 *                         `prefix` becomes the start of the filename, so a
 *                         batch save can keep each job distinguishable.
 */
export async function saveView(view, { originalUrl, correctedUrl, cvdType = 'deutan', severity = 1.0, prefix = 'acra' }) {
  const url = view.from === 'corrected' ? correctedUrl : originalUrl
  if (!url) throw new Error(`No ${view.from} image available.`)

  if (!view.sim) {
    await downloadFile(url, `${prefix}-${view.from}.jpg`)
    return
  }

  const s = severity !== undefined ? Number(severity) : 1.0
  const matrix = getCvdMatrix(s, cvdType)
  const blob = await renderSimulatedBlob(url, matrix)
  const objectUrl = URL.createObjectURL(blob)
  const sevTag = s < 1.0 ? `-sev${Math.round(s * 100)}` : ''
  try {
    const a = document.createElement('a')
    a.href = objectUrl
    a.download = `${prefix}-${view.from}-${cvdType}${sevTag}.png`
    a.rel = 'noopener'
    document.body.appendChild(a); a.click(); a.remove()
  } finally {
    // Revoking immediately can cancel the save in Firefox; give it a moment.
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1000)
  }
}

/** Download a stored job using the same CVD settings shown on its results page. */
export async function saveHistoryView(view, job) {
  const id = String(job.job_id)
  const short = id.startsWith('device-') ? `device-${id.slice(7, 15)}` : id.slice(0, 8)
  return saveView(view, {
    originalUrl: job.original_url,
    correctedUrl: job.corrected_url,
    cvdType: job.cvd_type ?? 'deutan',
    severity: job.severity ?? 1.0,
    prefix: `acra-${job.cvd_type ?? 'deutan'}-${short}`,
  })
}
