import React from 'react'
import { Shell, Section, P } from '../components/layout/PublicPage'
import { CONTACT_EMAIL } from '../lib/siteInfo'
import { useSeo } from '../hooks/useSeo'

import andreiPhoto from '../assets/team/andrei.webp'
import davePhoto from '../assets/team/dave.webp'
import maryPhoto from '../assets/team/mary.webp'
import karyllePhoto from '../assets/team/karylle.webp'

// Photos are imported rather than referenced by path so Vite fingerprints them
// and the browser can cache them forever. They were re-encoded from the source
// PNGs in about-info/ (1.8 MB total) down to 400px WebP (28 KB total) -- they
// are shown at roughly 200px, so the originals were ~64x more bytes than the
// page could ever use.
//
// Deliberately NO phone numbers and NO home addresses, though the CVs carry
// both. Three of these belong to other people, a public page is permanent once
// indexed, and an email is enough to reach anyone here.
// Order is deliberate and set by the team: project manager first, then the
// engineering roles, then data. Do not re-sort this alphabetically.
const TEAM = [
  {
    name: 'Karylle G. Torres',
    role: 'Project Manager / Documentation Lead',
    email: 'karyllegt@gmail.com',
    photo: karyllePhoto,
  },
  {
    name: 'John Andrei Martinez',
    role: 'Machine Learning Engineer / Full Stack Developer',
    email: 'martinezjandrei8425@gmail.com',
    photo: andreiPhoto,
  },
  {
    name: 'Dave Andrei Gallo',
    role: 'Re-Encoding Lead & Full Stack Developer',
    email: 'gallodave.cs@gmail.com',
    photo: davePhoto,
  },
  {
    name: 'Mary Rose Balcarse',
    role: 'Data Acquisition / Annotation Lead',
    email: 'marybalcarse13@gmail.com',
    photo: maryPhoto,
  },
]

function PersonCard({ name, role, email, photo }) {
  return (
    <li className="flex flex-col items-center rounded-xl border border-border-default bg-bg-surface px-5 py-7 text-center shadow-sm">
      <div className="h-24 w-24 shrink-0 overflow-hidden rounded-full border border-border-default bg-bg-elevated">
        <img
          src={photo}
          alt={`Portrait of ${name}`}
          width={400}
          height={400}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover"
        />
      </div>

      <div className="mt-5 flex flex-1 flex-col items-center gap-2">
        <h3 className="font-heading text-base font-semibold text-text-primary leading-snug">{name}</h3>
        <p className="text-xs text-text-muted leading-relaxed text-balance">{role}</p>
        <a
          href={`mailto:${email}`}
          className="mt-auto pt-3 text-xs text-link hover:underline underline-offset-4 break-all rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          {email}
        </a>
      </div>
    </li>
  )
}

export default function AboutPage() {
  useSeo({
    title: 'How it works and who built it',
    description:
      'How ACRA detects red-green colour conflicts, measures them in CIEDE2000, and re-encodes them. Built as an undergraduate thesis at Our Lady of Fatima University.',
    path: '/about',
  })

  return (
    <Shell
      title="About ACRA"
      subtitle="Who built this, and what it is for."
      wide
    >
      <Section heading="What ACRA does">
        <P>
          Colour is often the only thing carrying meaning in a chart, a hazard map, or
          a safety poster - a red line against a green one, a warning picked out in
          orange. If you cannot tell those colours apart, the information simply is not
          there for you. ACRA finds the regions where that happens and re-encodes their
          colours so the distinction survives.
        </P>
        <P>
          It runs on a detection model trained on Philippine disaster-preparedness
          material: PHIVOLCS posters, evacuation maps, infographics and the like. Those
          documents matter most to get right, because the cost of misreading one is not
          an inconvenience.
        </P>
      </Section>

      <Section heading="Why it exists">
        <P>
          ACRA is an undergraduate thesis project in Computer Science. Roughly 1 in 12
          men and 1 in 200 women have some form of colour vision deficiency, and public
          safety material is rarely designed with them in mind. The aim was a tool that
          fixes the material rather than asking the reader to compensate.
        </P>
      </Section>

      <section className="flex flex-col gap-5" aria-labelledby="team-heading">
        <div>
          <h2 id="team-heading" className="font-heading text-xl font-bold text-text-primary">The team behind ACRA</h2>
          <p className="mt-2 text-sm text-text-muted">Computer Science students, Our Lady of Fatima University</p>
        </div>
        <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {TEAM.map((p) => <PersonCard key={p.email} {...p} />)}
        </ul>
      </section>

      <Section heading="Contact">
        <P>
          For anything about the project as a whole - questions, problems with the
          site, or a request about your data - write to{' '}
          <a
            className="text-link hover:opacity-80 underline underline-offset-2"
            href={`mailto:${CONTACT_EMAIL}`}
          >
            {CONTACT_EMAIL}
          </a>
          . You can also reach any of us directly at the addresses above.
        </P>
        <P>
          ACRA is a free research project, not a company. There is no support desk, and
          replies come from students around coursework - so please allow a few days.
        </P>
      </Section>
    </Shell>
  )
}
