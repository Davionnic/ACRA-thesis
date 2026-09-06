import React, { useState } from 'react'
import { Link2, Check } from 'lucide-react'
import { Button } from '../ui/Button'

export function ResultMeta({ fileName, settings, jobId }) {
  const subtype = settings?.cvd_subtype === 'deuteranopia' ? 'Deuteranopia' : 'Deuteranomaly'
  const sev = settings?.cvd_subtype === 'deuteranopia'
    ? null
    : settings?.severity != null
      ? Number(settings.severity).toFixed(2)
      : null

  return (
    <div className="flex flex-wrap items-center gap-2 text-xs">
      {fileName && (
        <span className="font-mono px-2 py-1 rounded-md bg-bg-elevated border border-border-default text-text-secondary truncate max-w-[14rem]" title={fileName}>
          {fileName}
        </span>
      )}
      <span className="px-2 py-1 rounded-md bg-primary/10 border border-primary/20 text-primary">
        {subtype}{sev != null ? ` · ${sev}` : ''}
      </span>
      {jobId && <CopyShareLink jobId={jobId} />}
    </div>
  )
}

export function CopyShareLink({ jobId, size = 'sm' }) {
  const [copied, setCopied] = useState(false)

  async function copy() {
    const url = `${window.location.origin}/results/${jobId}`
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    } catch {
      // fallback
      window.prompt('Copy share link:', url)
    }
  }

  return (
    <Button variant="ghost" size={size} onClick={copy} title="Copy shareable result link">
      {copied ? <Check size={14} aria-hidden="true" /> : <Link2 size={14} aria-hidden="true" />}
      {copied ? 'Copied' : 'Copy link'}
    </Button>
  )
}

export function MetricDeltaBanner({ delta }) {
  if (!delta) return null
  const items = [
    { key: 'de', label: 'ΔE gain', value: delta.de, digits: 1 },
    { key: 'cr', label: 'Conflicts', value: delta.cr * 100, digits: 0, suffix: ' pts' },
    { key: 'nat', label: 'Naturalness', value: delta.nat, digits: 1 },
  ]
  return (
    <div className="flex flex-wrap items-center gap-2 px-3 py-2 rounded-lg bg-primary/5 border border-primary/20 text-xs">
      <span className="font-medium text-text-primary">vs previous run</span>
      {items.map(({ key, label, value, digits, suffix = '' }) => {
        const sign = value > 0.0005 ? '+' : value < -0.0005 ? '' : '±'
        const color = value > 0.0005 ? 'text-emerald-400' : value < -0.0005 ? 'text-orange-300' : 'text-text-muted'
        return (
          <span key={key} className={`font-mono ${color}`}>
            {label} {sign}{Math.abs(value).toFixed(digits)}{suffix}
          </span>
        )
      })}
    </div>
  )
}
