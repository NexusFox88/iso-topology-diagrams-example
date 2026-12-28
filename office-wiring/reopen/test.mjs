// Run only on a fresh, disposable C17 extraction in CI.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(process.argv[2])
const office = join(root, 'Office')
const shared = join(office, 'Network', 'office.isotopo.json')
const draft = join(office, 'Network', 'office-draft.isotopo.json')
const checker = fileURLToPath(new URL('./check.mjs', import.meta.url))
assert(!existsSync(office), 'Run the test in a fresh extraction only')
function run(expected, ...args) {
  const { status, stdout, stderr } = spawnSync(process.execPath, args, { cwd: root, encoding: 'utf8' })
  assert.equal(status, expected, stdout + stderr)
  return stdout + stderr
}
const step = cmd => run(0, 'office.mjs', cmd)
function check(label, name = 'office.isotopo.json') {
  const file = join(office, 'Network', name)
  const before = readFileSync(file)
  const text = run(0, checker, root, name)
  assert.ok(text.includes(label), text)
  assert.match(text, /top matches: [0-9a-f]{64}/)
  assert.match(text, /iso matches: [0-9a-f]{64}/)
  assert.deepEqual(readFileSync(file), before)
  console.log(text)
}

step('start')
const a08 = readFileSync(shared)
check('Original A08')
step('propose')
assert.match(run(1, 'office.mjs', 'mistake'), /Ticket: violation/)
assert.deepEqual(readFileSync(shared), a08)
step('review')
step('accept')
check('Approved B08')
const b08 = readFileSync(shared)
const renamed = a08.toString().replace('Build 02', 'Build 03')
assert.notEqual(renamed, a08.toString())
writeFileSync(draft, renamed, { flag: 'wx' })
check('Custom snapshot', 'office-draft.isotopo.json')
assert.match(run(1, checker, root, '../office.isotopo.json'), /Usage:/)
assert.match(run(1, checker, root, 'office-draft-2.isotopo.json'), /ENOENT/)
assert.deepEqual(readFileSync(shared), b08)
step('rollback')
assert.deepEqual(readFileSync(shared), a08)
assert.equal(readFileSync(draft, 'utf8'), renamed)
check('Original A08')
console.log('Reopened A08, B08 and a separate draft. Rollback preserved the draft.')
