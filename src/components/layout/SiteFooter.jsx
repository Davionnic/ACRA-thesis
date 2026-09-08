import React from 'react'
import { Link } from 'react-router-dom'
import { CONTACT_EMAIL } from '../../pages/LegalPages'

// One footer, used by the signed-in shell and by the public sign-in / register
// pages. Kept in a single component so the two can never drift apart -- a
// footer that says different things on different pages is the usual way these
// links rot.
//
// It lives at the BOTTOM OF THE CONTENT, not in the sidebar. That is simply
// where people look for legal links, and a visitor deciding whether to sign up
// has to be able to reach the terms before handing over an email address.
//
// No Account link here: account settings live under your own email in the top
// right, which is where every other app puts them.
export function SiteFooter({ className = '' }) {
  const link =
    'text-text-muted hover:text-text-secondary transition-colors rounded ' +
    'focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-0'

  return (
    <footer
      className={
        'mt-12 border-t border-border-subtle pt-5 text-xs text-text-muted ' + className
      }
    >
      {/* Disclaimer left, links right, both on one line. It wraps to two rows
          below `sm` rather than squeezing the sentence into a column.

          The disclaimer keeps its place in the DOM ahead of the links, so a
          screen reader and the keyboard tab order still meet it first; only the
          visual order swaps. */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {/* The one disclaimer worth repeating on every page rather than
            burying in the terms: this is not a diagnostic tool. */}
        <p>
          ACRA adjusts image colours for readability - not a medical device, and it
          does not diagnose colour blindness.
        </p>

        <nav
          className="flex flex-wrap items-center gap-x-5 gap-y-2 sm:justify-end sm:shrink-0"
          aria-label="Legal"
        >
          <Link to="/about" className={link}>About</Link>
          <Link to="/privacy" className={link}>Privacy</Link>
          <Link to="/terms" className={link}>Terms</Link>
          <a href={`mailto:${CONTACT_EMAIL}`} className={link}>Contact</a>
        </nav>
      </div>
    </footer>
  )
}

export default SiteFooter
