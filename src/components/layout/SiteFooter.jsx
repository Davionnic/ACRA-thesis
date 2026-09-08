import React from 'react'
import { Link } from 'react-router-dom'
import { CONTACT_EMAIL } from '../../pages/LegalPages'
import { useAuth } from '../../hooks/useAuth'

// One footer, used by the signed-in shell and by the public sign-in / register
// pages. Kept in a single component so the two can never drift apart -- a
// footer that says different things on different pages is the usual way these
// links rot.
//
// It lives at the BOTTOM OF THE CONTENT, not in the sidebar. That is simply
// where people look for legal links, and a visitor deciding whether to sign up
// has to be able to reach the terms before handing over an email address.
export function SiteFooter({ className = '' }) {
  const { session } = useAuth()
  const link =
    'text-text-muted hover:text-text-secondary transition-colors rounded ' +
    'focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-0'

  return (
    <footer
      className={
        'mt-12 border-t border-border-subtle pt-5 text-xs text-text-muted ' + className
      }
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <nav className="flex flex-wrap items-center gap-x-5 gap-y-2" aria-label="Legal">
          <Link to="/about" className={link}>About</Link>
          {session && <Link to="/account" className={link}>Account</Link>}
          <Link to="/privacy" className={link}>Privacy</Link>
          <Link to="/terms" className={link}>Terms</Link>
          <a href={`mailto:${CONTACT_EMAIL}`} className={link}>Contact</a>
        </nav>
      </div>

      {/* The one disclaimer worth repeating on every page rather than burying
          in the terms: this is not a diagnostic tool. */}
      <p className="mt-3 max-w-prose">
        ACRA adjusts image colours for readability. It is not a medical device and does
        not diagnose or test for colour blindness.
      </p>
    </footer>
  )
}

export default SiteFooter
