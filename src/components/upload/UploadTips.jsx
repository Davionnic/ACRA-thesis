import React from 'react'

// Shown on both Single analyze and Batch, so the two pages can never promise
// different things. The "finds" list mirrors the annotation rules: roi-color
// is only clear red/green blocks, never scattered or irregular colour.
export function UploadTips({ className = '' }) {
  return (
    <ul className={`text-xs text-text-muted flex flex-col gap-1 list-disc pl-5 text-left ${className}`}>
      <li>Use public visual material: posters, signs, maps or infographics.</li>
      <li>Take the photo straight on, well lit, with the whole material in frame.</li>
      <li>Fixes red-green color blindness. Finds text, symbols, objects and solid red/green blocks; leaves people unchanged.</li>
      <li>It can't fix photos of people or scenery, scattered or oddly shaped color, or files over 10 MB.</li>
    </ul>
  )
}
