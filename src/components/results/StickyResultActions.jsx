import React from 'react'

/** Pins primary result actions to the bottom on small screens. */
export function StickyResultActions({ children }) {
  return (
    <>
      <div className="hidden sm:flex flex-wrap items-center gap-2">
        {children}
      </div>
      <div
        className="sm:hidden fixed bottom-16 left-0 right-0 z-40 px-3 pb-[env(safe-area-inset-bottom)]"
        style={{ pointerEvents: 'none' }}
      >
        <div
          className="flex flex-wrap items-center justify-center gap-2 p-2 rounded-xl border border-border-default bg-bg-surface/95 backdrop-blur shadow-card"
          style={{ pointerEvents: 'auto' }}
        >
          {children}
        </div>
      </div>
      {/* spacer so content isn’t hidden behind the bar */}
      <div className="sm:hidden h-16" aria-hidden="true" />
    </>
  )
}
