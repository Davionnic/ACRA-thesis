export const CLASS_COLORS = {
  'roi-object': '#3B82F6',
  'roi-text': '#F59E0B',
  'roi-color': '#EF4444',
  'roi-symbol': '#22C55E',
  'exclude-person': '#6B7280',
}

export function annotationTextColor(hex) {
  const channels = [1, 3, 5].map(offset => {
    const value = parseInt(hex.slice(offset, offset + 2), 16) / 255
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  })
  const luminance = channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722
  return luminance > 0.179 ? '#000000' : '#ffffff'
}
