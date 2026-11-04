import { readdir, readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'

const root = new URL('../', import.meta.url)
const dist = new URL('../dist/', import.meta.url)
const assets = (await readdir(new URL('assets/', dist)))
  .filter((name) => /\.(js|css|woff2?)$/.test(name))
  .map((name) => `/assets/${name}`)
const files = ['/', '/favicon.svg', '/favicon.png', '/favicon-32.png', '/device/manifest.json', '/device/worker.js', '/device/bridge.py', '/device/licenses.txt', ...assets].sort()
const template = await readFile(new URL('scripts/service-worker.template.js', root), 'utf8')
const hash = createHash('sha256')
hash.update(template)
for (const path of files) hash.update(await readFile(new URL(path === '/' ? 'index.html' : path.slice(1), dist)))
const version = hash.digest('hex').slice(0, 16)
await writeFile(new URL('sw.js', dist), `const VERSION = ${JSON.stringify(version)};\nconst APP_ASSETS = ${JSON.stringify(files)};\n${template}`)
console.log(`Public offline cache ${version}: ${files.length} app assets; no API or user images.`)
