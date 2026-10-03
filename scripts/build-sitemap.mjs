// Builds public/sitemap.xml from the list below, and fails the build if a
// route in it no longer exists in src/App.jsx.
//
// WHY THE CHECK: a sitemap is a promise to Google that these URLs work. The
// usual way it rots is a route being renamed while the sitemap keeps pointing
// at the old path, which earns a pile of 404s in Search Console. Reading the
// router back means that mistake stops the build instead of shipping.
//
// Only PUBLIC pages belong here. Signed-in routes render nothing to a crawler,
// and listing them would ask Google to index a redirect.
//
//   node scripts/build-sitemap.mjs

import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const ORIGIN = 'https://acra-sandy.vercel.app'

// priority is a hint about relative importance within this site only. It does
// not raise ranking against anyone else's pages.
const PAGES = [
  { path: '/', changefreq: 'monthly', priority: '1.0' },
  { path: '/about', changefreq: 'monthly', priority: '0.8' },
  { path: '/privacy', changefreq: 'yearly', priority: '0.3' },
  { path: '/terms', changefreq: 'yearly', priority: '0.3' },
]

const app = readFileSync(join(ROOT, 'src/App.jsx'), 'utf8')
const declared = new Set([...app.matchAll(/<Route\s+path="([^"]+)"/g)].map((m) => m[1]))

const missing = PAGES.map((p) => p.path).filter((p) => !declared.has(p))
if (missing.length) {
  console.error(`sitemap: these paths are not routes in src/App.jsx: ${missing.join(', ')}`)
  process.exit(1)
}

// One date for the whole file. Per-page dates would need real edit times, and a
// lastmod that is not true is worse than none: Google learns to ignore it.
const today = new Date().toISOString().slice(0, 10)

const body = PAGES.map(
  ({ path, changefreq, priority }) => `  <url>
    <loc>${ORIGIN}${path}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>
  </url>`,
).join('\n')

const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${body}
</urlset>
`

writeFileSync(join(ROOT, 'public/sitemap.xml'), xml)
console.log(`sitemap: wrote ${PAGES.length} urls, all confirmed against src/App.jsx`)
