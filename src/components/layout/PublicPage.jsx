import React from 'react'
import { Link } from 'react-router-dom'
import { AmbientBackground } from '../layout/AppShell'
import { CONTACT_EMAIL } from '../../lib/siteInfo'

// Exported so the About page reuses this exact layout instead of a lookalike
// copy. `updated` is optional -- a policy needs a date, an About page does not.
export function Shell({ title, subtitle, updated, wide, children }) {
  return (
    <div
      className="min-h-dvh text-text-secondary relative overflow-hidden"
      style={{ background: 'rgb(var(--bg-base))' }}
    >
      {/* Same blobs + cursor glow the signed-in app uses, so a visitor does not
          fall off the design the moment they click a footer link. */}
      <AmbientBackground />

      <div
        className={
          'relative z-10 mx-auto w-full px-5 py-10 sm:py-14 ' +
          (wide ? 'max-w-5xl' : 'max-w-3xl')
        }
      >
        <Link
          to="/"
          className="inline-block text-sm text-link hover:opacity-80 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded"
        >
          ← Back to ACRA
        </Link>

        <h1 className="mt-6 font-heading text-3xl sm:text-4xl font-bold text-text-primary text-balance">
          {title}
        </h1>
        <p className="mt-2 text-sm text-text-muted">{subtitle}</p>
        {updated && <p className="mt-1 text-sm text-text-muted">Last updated {updated}.</p>}

        <div className="mt-9 flex flex-col gap-8">{children}</div>

        <footer className="mt-14 border-t border-border-subtle pt-6 text-sm text-text-muted">
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            <Link to="/privacy" className="hover:text-text-secondary rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-primary">Privacy Policy</Link>
            <Link to="/terms" className="hover:text-text-secondary rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-primary">Terms of Use</Link>
            <a href={`mailto:${CONTACT_EMAIL}`} className="hover:text-text-secondary rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-primary">Contact</a>
          </div>
        </footer>
      </div>
    </div>
  )
}

export function Section({ heading, children }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-heading text-xl font-semibold text-text-primary text-balance">{heading}</h2>
      {children}
    </section>
  )
}

// A plain paragraph. Kept short on purpose -- a policy nobody finishes reading
// protects nobody.
export function P({ children }) {
  return <p className="leading-relaxed">{children}</p>
}

