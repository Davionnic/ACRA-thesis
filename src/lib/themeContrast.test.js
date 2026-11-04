import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const css = readFileSync(new URL('../index.css', import.meta.url), 'utf8')
const root = css.match(/:root\s*\{([\s\S]*?)\}/)[1]
const light = css.match(/\.light\s*\{([\s\S]*?)\}/)[1]
const tokens = text => Object.fromEntries([...text.matchAll(/--([\w-]+):\s*(\d+)\s+(\d+)\s+(\d+)\s*;/g)]
  .map(match => [match[1], match.slice(2).map(Number)]))
const darkTheme = tokens(root)
const lightTheme = { ...darkTheme, ...tokens(light) }

function luminance(rgb) {
  const linear = rgb.map(value => {
    const channel = value / 255
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  })
  return linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722
}

function contrast(foreground, background) {
  const values = [luminance(foreground), luminance(background)].sort((a, b) => b - a)
  return (values[0] + 0.05) / (values[1] + 0.05)
}

describe.each([['dark', darkTheme], ['light', lightTheme]])('%s theme contrast', (name, theme) => {
  it.each(['warning', 'fail', 'pass', 'info', 'neutral', 'deutan', 'positive'])('%s labels remain readable on tinted panels', tone => {
    expect(theme[tone], `${name} ${tone} must have a theme token`).toBeDefined()
    for (const background of ['bg-base', 'bg-surface', 'bg-elevated']) {
      const tinted = theme[background].map((channel, index) => channel * 0.8 + theme[tone][index] * 0.2)
      expect(contrast(theme[tone], tinted), `${tone} on ${background}`).toBeGreaterThanOrEqual(4.5)
    }
  })
  it('keeps small helper text readable on panels', () => {
    for (const foreground of ['text-muted', 'text-disabled', 'link']) {
      for (const background of ['bg-base', 'bg-surface', 'bg-elevated']) {
        expect(contrast(theme[foreground], theme[background]), `${foreground} on ${background}`).toBeGreaterThanOrEqual(4.5)
      }
    }
  })
  it('keeps selected control labels readable on a teal tint', () => {
    for (const background of ['bg-base', 'bg-surface', 'bg-elevated']) {
      const tinted = theme[background].map((channel, index) => channel * 0.8 + theme.primary[index] * 0.2)
      expect(contrast(theme.link, tinted)).toBeGreaterThanOrEqual(4.5)
    }
  })
})
