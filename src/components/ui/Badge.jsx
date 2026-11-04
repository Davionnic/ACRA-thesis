import React from 'react'

const variants = {
  pass: 'bg-pass/10 text-pass border-pass/30',
  fail: 'bg-fail/10 text-fail border-fail/30',
  warning: 'bg-warning/10 text-warning border-warning/30',
  neutral: 'bg-neutral/10 text-neutral border-neutral/30',
  deutan: 'bg-deutan/10 text-deutan border-deutan/30',
  info: 'bg-info/10 text-info border-info/30',
}

const sizes = {
  sm: 'text-xs px-2 py-0.5',
  md: 'text-sm px-3 py-1',
}

export function Badge({ variant = 'neutral', size = 'sm', className = '', children }) {
  return (
    <span
      className={[
        'inline-flex items-center rounded-full border font-medium',
        variants[variant] ?? variants.neutral,
        sizes[size] ?? sizes.sm,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {children}
    </span>
  )
}
