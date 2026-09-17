// Tells the user whether their upload looks like public visual material,
// using only what the pipeline already returns: YOLO's boxes and the
// re-encoding metrics. No extra model runs.
//
// ponytail: fixed thresholds picked by hand; tune them against real uploads.
const LOW_CONF = 0.4

export function imageFeedback(result) {
  // No boxes field at all (an old or partial row) is not the same as YOLO
  // finding nothing, so stay quiet instead of warning wrongly.
  if (!result || !Array.isArray(result.boxes)) return null
  const boxes = result.boxes
  const content = boxes.filter((b) => b.class !== 'exclude-person')
  const conflicts = result.metrics?.conflicts_found

  if (boxes.length === 0) {
    return {
      level: 'warn',
      title: 'This may not be a public visual material',
      text: 'ACRA found no text, symbols or coloured areas. It works best on posters, signs, charts, maps and infographics.',
    }
  }
  if (content.length === 0) {
    return {
      level: 'warn',
      title: 'This looks like a photo of people',
      text: 'ACRA only found people, and it leaves people untouched. Try a poster, sign, chart or infographic.',
    }
  }
  const avgConf = content.reduce((s, b) => s + (b.conf ?? 1), 0) / content.length
  if (avgConf < LOW_CONF) {
    return {
      level: 'warn',
      title: 'ACRA is unsure about this image',
      text: 'The detections are low-confidence. A straight, well-lit, uncropped shot of the material gives better results.',
    }
  }
  if (conflicts === 0) {
    return {
      level: 'info',
      title: 'No red-green conflicts found',
      text: 'This image should already be readable for deutan viewers, so little or nothing was changed.',
    }
  }
  return null
}
