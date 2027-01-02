import fs from 'node:fs/promises'
import { join } from 'node:path'
import { render } from './engine.mjs'
import { plate } from './artwork.mjs'
import { viewer } from './viewer.mjs'

import { attachSurvey } from './survey.mjs'
const [file, dir, site] = process.argv.slice(2)
if (!file || !dir || process.argv.length > 5)
  throw Error('Usage: node export.mjs <snapshot.json> <new-output-directory> [survey.json]')
const { m: base, project, views, version } = await render(JSON.parse(await fs.readFile(file, 'utf8')))
const m = site ? attachSurvey(base, JSON.parse(await fs.readFile(site, 'utf8'))) : base
const images = Object.fromEntries(
  Object.entries(views).map(([view, s]) => [view, plate(m, s, view === 'iso')]),
)
const files = {
  'index.html': viewer(m, images),
  'plan.svg': images.top,
  'iso.svg': images.iso,
  'fabric.isotopo.json': JSON.stringify(project, null, 2),
  'evidence.json': JSON.stringify({ renderer: version, ...m }, null, 2),
  'sdk-plan.svg': views.top,
  'sdk-iso.svg': views.iso,
}
await fs.mkdir(dir, { recursive: false })
for (const [name, value] of Object.entries(files))
  await fs.writeFile(join(dir, name), value, { flag: 'wx' })
console.log(
  dir,
  version,
  m.core ? 'dual-domain' : 'backbone',
  m.devices.length,
  'devices,',
  m.paths.length,
  'mapped members,',
  m.bad.length,
  'affected,',
  m.gaps.length,
  'gaps',
)
