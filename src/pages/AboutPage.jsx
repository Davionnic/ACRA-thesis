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

// Laid out after the team poster: portrait inside a thin outlined square, then
// the ROLE in small caps above the name, then the name. The poster lets the
// head break out above the frame -- that needs cut-out portraits with a
// transparent background, and these source photos have solid backdrops, so the
// portrait sits inside the frame instead. Same structure, honest materials.
function PersonCard({ name, role, email, photo }) {
  return (
    <li className="flex flex-col gap-3">
      {/* Capped rather than filling the grid cell: at full column width these
          render ~230px, which is bigger than a headshot needs and makes the
          section dominate the page. */}
      <div className="relative w-full max-w-[150px] border border-border-strong/70 p-1.5">
        <img
          src={photo}
          alt={`Portrait of ${name}`}
          width={400}
          height={400}
          loading="lazy"
          decoding="async"
          className="w-full aspect-square object-cover"
        />
      </div>

      <div className="flex flex-col gap-1">
        <p className="font-heading text-xs font-bold uppercase tracking-wide text-primary leading-tight text-balance">
          {role}
        </p>
        <p className="text-sm text-text-primary leading-snug">{name}</p>
        <a
          href={`mailto:${email}`}
          className="text-xs text-text-muted hover:text-primary underline underline-offset-2 break-all rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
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

      <section className="flex flex-col gap-5">
        <h2 className="font-heading text-4xl sm:text-5xl font-extrabold uppercase tracking-tight text-text-primary">
          Team ACRA
        </h2>
        <ul className="grid grid-cols-2 gap-x-5 gap-y-8 lg:grid-cols-4">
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
