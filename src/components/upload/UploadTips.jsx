import React from 'react'

// Shown on both Single analyze and Batch, so the two pages can never promise
// different things. Every "can't" here is a real limit listed in docs/ABOUT.md.
export function UploadTips({ className = '' }) {
  return (
    <ul className={`text-xs text-text-muted flex flex-col gap-1 list-disc pl-5 text-left ${className}`}>
      <li>Use public visual material: posters, signs, charts, maps or infographics.</li>
      <li>Take the photo straight on, well lit, with the whole material in frame.</li>
      <li>
        What ACRA can't do:
        <ul className="list-[circle] pl-5 mt-1 flex flex-col gap-1">
          <li>Photos of people or scenery have nothing for ACRA to fix.</li>
          <li>It only fixes red-green color blindness, not blue-yellow (tritan).</li>
          <li>People are always left unchanged, even if they wear red or green.</li>
          <li>It does not read, translate or rewrite text. It only changes colours.</li>
          <li>Blurry, dark, tilted or far-away photos can make it miss small text and symbols.</li>
          <li>Images only - no videos or PDFs. Files over 10 MB are rejected.</li>
          <li>Results are deleted after 24 hours, so download what you want to keep.</li>
          <li>The first run after a quiet spell can take ~30 seconds while the server wakes up.</li>
        </ul>
      </li>
    </ul>
  )
}
