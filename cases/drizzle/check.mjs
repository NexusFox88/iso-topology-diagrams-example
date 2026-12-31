// Simulate a saved coordinate, then verify it survived a fresh render.
import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { join } from 'node:path'

const [stage, dir] = process.argv.slice(2)
const load = name => JSON.parse(readFileSync(join(dir, name), 'utf-8'))
const diff = load('evidence.json')
assert.deepEqual([diff.before.tables, diff.after.tables, diff.netColumns], [74, 77, 47])
assert.deepEqual([diff.foreignKeysAdded, diff.foreignKeysRemoved, diff.pairs], [11, 0, 8])
const names = new Map(diff.tables.map(t => [t.id, t.name]))
const toUser = diff.relations.filter(k =>
  names.get(k.from) === 'escalation_run' && names.get(k.to) === 'user')
assert.deepEqual(toUser.map(k => k.left[0]).sort(), ['acknowledged_by', 'canceled_by', 'resolved_by'])
for (const rel of toUser) assert.deepEqual(rel.right, ['id'])

const key = 'columns-1.isotopo.json'
const project = load(key)
const source = JSON.parse(project.source)
const column = source.nodes.scene.parts.find(p => p.label === 'escalation_path\n.workspace_id')
if (stage === 'move') {
  assert.equal(column.offset.wx, 0)
  column.offset.wx = 18
  project.layout_state.positions[column.id].x = 18
  project.source = JSON.stringify(source, null, 2)
  writeFileSync(join(dir, key), JSON.stringify(project, null, 2) + '\n')
} else {
  assert.equal(stage, 'verify')
  assert.equal(column.offset.wx, 18)
  assert.equal(project.layout_state.positions[column.id].x, 18)
  console.log('Three separate user references. The saved x coordinate is still 18.')
}
