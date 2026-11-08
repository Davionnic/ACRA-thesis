import React from 'react'
import { Slider } from '../ui/Slider'

const OPTIONS = [
  { id: 'deuteranomaly', label: 'Deuteranomaly', desc: 'Reduced green sensitivity. Severity is adjustable.' },
  { id: 'deuteranopia',  label: 'Deuteranopia',  desc: 'No green sensitivity. Full severity.' },
]

export function CVDControls({ values, onChange, disabled = false, showLabel = true }) {
  const { cvd_subtype = 'deuteranomaly', severity } = values
  const isDeutanopia = cvd_subtype === 'deuteranopia'

  function selectSubtype(subtype) {
    onChange({
      ...values,
      cvd_subtype: subtype,
      severity: subtype === 'deuteranopia' ? 1.0 : (severity >= 1.0 ? 0.8 : severity),
    })
  }

  return (
    <div className={`flex flex-col gap-5 ${disabled ? 'pointer-events-none opacity-50' : ''}`}>
      <div className="flex flex-col gap-2">
        {showLabel && (
          <p id="cvd-type-label" className="font-heading text-sm font-semibold text-text-primary">CVD type</p>
        )}
        <div
          role="radiogroup"
          aria-labelledby={showLabel ? 'cvd-type-label' : undefined}
          aria-label={showLabel ? undefined : 'CVD type'}
          className="grid gap-3 min-w-0"
          style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 15rem), 1fr))' }}
        >
          {OPTIONS.map(({ id, label, desc }) => {
            const selected = cvd_subtype === id
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => selectSubtype(id)}
                className={[
                  'group flex min-w-0 items-start gap-3 p-4 min-h-[44px] rounded-lg border text-left transition-colors',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60',
                  selected
                    ? 'border-primary bg-primary/10'
                    : 'border-border-default bg-bg-surface hover:border-border-strong hover:bg-bg-elevated',
                ].join(' ')}
              >
                <span
                  className={[
                    'mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2 transition-colors',
                    selected ? 'border-primary' : 'border-border-strong',
                  ].join(' ')}
                  aria-hidden="true"
                >
                  <span className={`h-2 w-2 rounded-full bg-primary transition-transform ${selected ? 'scale-100' : 'scale-0'}`} />
                </span>
                <span className="flex flex-col min-w-0">
                  <span className={`text-sm font-semibold break-words ${selected ? 'text-text-primary' : 'text-text-secondary group-hover:text-text-primary'}`}>
                    {label}
                  </span>
                  <span className="text-xs text-text-muted mt-1 leading-snug">{desc}</span>
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {!isDeutanopia && (
        <Slider
          label="Severity"
          min={0}
          max={1}
          step={0.01}
          value={severity}
          onChange={(v) => onChange({ ...values, severity: v })}
          helper="0 = mild anomaly, 1 = complete deuteranopia"
          formatValue={(v) => v.toFixed(2)}
        />
      )}
    </div>
  )
}
