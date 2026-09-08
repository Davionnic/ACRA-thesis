import React from 'react'
import { Link } from 'react-router-dom'
import { AmbientBackground } from '../components/layout/AppShell'

// ─────────────────────────────────────────────────────────────────────────────
// FILL THESE IN. They are the only two facts in this file that are not already
// true of the running system, so they live here rather than being buried in the
// prose. A policy that names no contact point fails the "right to be informed"
// under the Data Privacy Act, so do not ship with the placeholder.
export const CONTACT_EMAIL = 'dnic55939@gmail.com'
export const OPERATOR      = 'the ACRA project team'
// ─────────────────────────────────────────────────────────────────────────────

// Everything below is written from what the code ACTUALLY does, checked in
// code/main.py on 2026-09-08:
//   - JOB_EXPIRY_HOURS defaults to 24 and PURGE_INTERVAL_SECONDS to 3600, and
//     _purge_expired() deletes the stored FILES before the rows -- so "deleted
//     within about 25 hours" is true, where "24 hours" alone would not be.
//   - There are no cookies and no analytics scripts; the session token is kept
//     in localStorage.
// If any of that changes, this page changes with it. A policy that describes
// behaviour the software does not have is worse than no policy.
const LAST_UPDATED = '8 September 2026'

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
          className="inline-block text-sm text-primary hover:text-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded"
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

function List({ items }) {
  return (
    <ul className="flex flex-col gap-2 pl-5 list-disc marker:text-text-muted">
      {items.map((t, i) => <li key={i} className="leading-relaxed">{t}</li>)}
    </ul>
  )
}

// A callout for the two things a reader must not miss.
function Callout({ children }) {
  return (
    <div className="rounded-lg border border-warning/40 bg-warning/10 px-4 py-3 text-text-primary leading-relaxed">
      {children}
    </div>
  )
}

export function PrivacyPage() {
  return (
    <Shell
      title="Privacy Policy"
      updated={LAST_UPDATED}
      subtitle="What ACRA collects, how long it keeps it, and how to get rid of it."
    >
      <Section heading="The short version">
        <P>
          ACRA needs an email address so you can have an account, and it needs the
          pictures you upload so it can process them. That is all it asks for.
          Your images are deleted automatically about a day after you upload them.
          There are no cookies, no advertising, and no tracking scripts of any kind.
        </P>
      </Section>

      <Section heading="What is collected">
        <List items={[
          'Your email address and a password, so you can sign in. The password is stored by our authentication provider as a cryptographic hash — a scrambled form that cannot be turned back into your password. Nobody on the team can read it.',
          'The images you upload, plus the processed versions ACRA generates from them.',
          'Basic technical records that any web server keeps, such as the time of a request, so the service can be kept running and abuse can be stopped.',
        ]} />
        <P>
          ACRA does not ask for your name, address, phone number, date of birth, or
          payment details, because it does not need them.
        </P>
      </Section>

      <Section heading="How long it is kept">
        <List items={[
          'Uploaded and processed images expire 24 hours after upload. A cleanup job runs every hour and permanently deletes the expired files and their database records, so in the worst case an image exists for about 25 hours.',
          'Your account details stay until you ask for the account to be deleted.',
        ]} />
        <P>
          Deletion here means the files are removed from storage, not merely hidden
          from you.
        </P>
      </Section>

      <Section heading="Who else can see it">
        <P>
          ACRA is a student research project and does not sell, rent, or share your
          data with anyone for marketing. Two service providers process data so the
          site can function:
        </P>
        <List items={[
          'Supabase — handles sign-in and stores your images.',
          'Hugging Face — runs the server that processes your images.',
        ]} />
        <P>
          Both operate servers outside the Philippines, so your data is processed
          abroad. Nothing else is loaded from a third party — the fonts and every
          other asset are served from this site, so no outside company sees your
          visit.
        </P>
      </Section>

      <Section heading="Your rights">
        <P>
          Under the Philippine Data Privacy Act of 2012 (Republic Act 10173) you may
          ask what data is held about you, correct it, object to how it is used, ask
          for it to be erased, and receive a copy of it. Write to{' '}
          <a className="text-primary hover:text-primary-hover underline underline-offset-2" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>{' '}
          and we will respond. If you are not satisfied, you may complain to the
          National Privacy Commission at privacy.gov.ph.
        </P>
      </Section>

      <Section heading="Children">
        <P>
          ACRA is not intended for children under 13, and we do not knowingly collect
          their data. If you believe a child has created an account, write to us and
          we will remove it.
        </P>
      </Section>

      <Section heading="Security, honestly stated">
        <P>
          Traffic is encrypted, pages are locked down against common web attacks, and
          you can only reach your own uploads. No system is perfectly secure, and this
          one is built by students rather than a security team. Please do not upload
          anything you would be harmed by losing or exposing.
        </P>
      </Section>

      <Section heading="Changes">
        <P>
          If this policy changes, the date at the top changes with it. Continuing to
          use ACRA after a change means you accept the updated policy.
        </P>
      </Section>

      <Section heading="Contact">
        <P>
          {OPERATOR} operates ACRA. Reach us at{' '}
          <a className="text-primary hover:text-primary-hover underline underline-offset-2" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
        </P>
      </Section>
    </Shell>
  )
}

export function TermsPage() {
  return (
    <Shell
      title="Terms of Use"
      updated={LAST_UPDATED}
      subtitle="The rules for using ACRA, in plain language."
    >
      <Callout>
        <strong className="font-semibold">ACRA is not a medical device.</strong>{' '}
        It is a research tool that re-colours images to make them easier to read for
        people with colour vision deficiency. It does not diagnose, test for, treat,
        or screen for colour blindness or any other condition. Never use it as a
        substitute for an eye examination or advice from a qualified professional.
      </Callout>

      <Section heading="What ACRA is">
        <P>
          ACRA is a free student research project that adjusts the colours in an image
          so information carried by colour alone stays readable to people with colour
          vision deficiency. It is provided for study and personal use.
        </P>
      </Section>

      <Section heading="Using it responsibly">
        <P>By using ACRA you agree not to:</P>
        <List items={[
          'Upload images you have no right to use, including other people’s private photos or documents.',
          'Upload anything unlawful, or material that sexualises children.',
          'Try to break, overload, or gain unauthorised access to the service or other people’s accounts.',
          'Use automated tools to send large volumes of requests. Requests are rate limited and excessive use will be blocked.',
        ]} />
      </Section>

      <Section heading="Your account">
        <P>
          You are responsible for keeping your password to yourself and for what
          happens under your account. Tell us if you think someone else is using it.
          We may suspend an account that breaks these terms.
        </P>
      </Section>

      <Section heading="Your images stay yours">
        <P>
          You keep all rights to the images you upload. You give us permission to
          store and process them only so far as it takes to give you a result, and
          only until they are deleted about a day later. We do not use your images to
          train models and we do not publish them.
        </P>
      </Section>

      <Section heading="Provided as-is">
        <P>
          ACRA is offered free and as-is, with no warranty of any kind. The results
          may be wrong or incomplete, colours may be adjusted imperfectly, and regions
          of an image may be missed. Check anything important yourself.
        </P>
        <P>
          The service may be slow, unavailable, or discontinued without notice. It
          runs on free hosting that sleeps when unused, so the first request after a
          quiet period can take a while. Do not rely on ACRA as your only copy of
          anything — uploads are deleted automatically.
        </P>
      </Section>

      <Section heading="Limits of responsibility">
        <P>
          To the fullest extent the law allows, {OPERATOR} is not liable for any loss
          or damage arising from your use of ACRA, including lost data or decisions
          made on the basis of its output. Nothing here removes rights you have under
          Philippine consumer law that cannot be waived.
        </P>
      </Section>

      <Section heading="Governing law">
        <P>
          These terms are governed by the laws of the Republic of the Philippines.
        </P>
      </Section>

      <Section heading="Changes">
        <P>
          We may update these terms; the date at the top will change when we do.
          Continuing to use ACRA means you accept the new version. Questions go to{' '}
          <a className="text-primary hover:text-primary-hover underline underline-offset-2" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
        </P>
      </Section>
    </Shell>
  )
}
