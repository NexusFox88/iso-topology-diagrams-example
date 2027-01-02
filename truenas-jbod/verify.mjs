import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('.', import.meta.url))
const tmp = mkdtempSync(join(tmpdir(), 'sas-fabric-'))
const files = ['fabric.isotopo.json', 'evidence.json', 'plan.svg', 'iso.svg', 'index.html']
try {
  for (const name of ['core', 'survey', 'scale']) {
    const snapshot = name === 'survey' ? 'core' : name
    const args = ['export.mjs', 'fixtures/' + snapshot + '.json', join(tmp, name)]
    if (name === 'survey') args.push('fixtures/example-survey.json')
    execFileSync(process.execPath, args, { cwd: root, stdio: 'inherit' })
    for (const file of files) {
      const expected = readFileSync(join(root, name, file))
      const actual = readFileSync(join(tmp, name, file))
      if (!expected.equals(actual)) throw Error('Export differs from ' + join(name, file))
    }
  }
  console.log('All 15 checked-in files reproduced byte for byte.')
} finally {
  rmSync(tmp, { recursive: true })
}
