import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { DOMParser } from '@xmldom/xmldom'
import { readFabric, lanes } from './fabric.mjs'
import { render } from './engine.mjs'
import { viewer, focus } from './viewer.mjs'
import { plate } from './artwork.mjs'
import { attachSurvey } from './survey.mjs'
const read = (name) =>
  JSON.parse(readFileSync(new URL('./fixtures/' + name + '.json', import.meta.url)))
const m = readFabric(read('core'))
const hops = m.edges.filter((e) => e.type === 'hop')
test('ordered cascade and exact affected members', () => {
  assert.equal(m.paths.length, 16)
  assert.deepEqual(m.gaps, [])
  assert.deepEqual(
    m.bad.map((p) => [p.slot, p.local, p.arm, p.state, p.hops.length]),
    [
      [2, '2', 1, 'fail', 1],
      [5, '1', 1, 'missing', 2],
    ],
  )
  assert.equal(m.common.length, 1)
  assert.equal(hops.find((h) => h.shared).paths.filter((p) => p.state === 'passive').length, 6)
  assert.equal(hops.length, 4)
  assert.equal(hops.flatMap((h) => h.lanes.pairs).length, 16)
  assert.ok(hops.every((h) => h.lanes.rate === 12))
  assert.deepEqual(hops[2].lanes.pairs, [
    [28, 0],
    [29, 1],
    [30, 2],
    [31, 3],
  ])
})
test('input order cannot flatten a cascade or swap domains', () => {
  const f = read('core')
  for (const k of ['nodes', 'links', 'traces']) f[k].reverse()
  assert.deepEqual(readFabric({ fabric: f }), m)
})
test('selected path includes intermediate expanders but excludes unrelated trays', () => {
  const a = focus(m, '5', '1')
  assert.equal(a.paths.length, 1)
  assert.equal(a.keep.size, 5)
  assert.deepEqual(
    a.edges.map((i) => m.edges[i].type),
    ['bus', 'hop', 'hop', 'member'],
  )
  assert.deepEqual(
    focus(m, '5', '0').paths.map((p) => p.state),
    ['active'],
  )
  assert.deepEqual(focus(m, 'faults', 'all').paths, m.bad)
  assert.deepEqual(focus(m, 'faults', '0').paths, [])
})
test('contradictory or incomplete trace blocks shared-hop inference', () => {
  const f = read('core')
  const t = f.traces.find((t) => t.id === 'bay:5')
  t.link_ids = t.link_ids.filter(
    (x) => !x.startsWith('mpr-enclosure-bay:mpr-enclosure:controller:mpr1'),
  )
  const g = readFabric(f)
  assert.equal(g.paths.length, 15)
  assert.equal(g.gaps[0].slot, 5)
  assert.deepEqual(g.common, [])
})
test('reject cycles, duplicate IDs and multiple parents', () => {
  const f = read('core')
  const h = f.links.find((l) => l.kind === 'expander-expander')
  f.links.push({ ...h })
  assert.throws(() => readFabric(f), /Ambiguous source/)
  f.links.at(-1).id = 'second'
  assert.throws(() => readFabric(f), /parent/)
  f.links.pop()
  h.source = h.target
  assert.throws(() => readFabric(f), /Cycle/)
})
test('unknown PHY evidence and inconsistent rates never produce a false mapping', () => {
  const r = read('core').links.find((e) => e.reported_lanes).reported_lanes
  assert.equal(lanes(null), null)
  assert.equal(lanes({ ...r, basis: 'guess' }), null)
  r.lanes[1].negotiated_rate_gbps = 6
  assert.equal(lanes(r).rate, null)
  r.lanes[1].source_phy = 0
  assert.equal(lanes(r), null)
})
test('SCALE has only parent-side PHY evidence', () => {
  const g = readFabric(read('scale'))
  assert.equal(g.edges.length, 3)
  assert.ok(g.edges.every((e) => e.lanes?.s.length === 4 && !e.lanes.pairs.length && !e.lanes.t.length))
  assert.equal(g.paths.length, 0)
  assert.throws(() => readFabric({ available: true, links: [], nodes: [] }), /No reported/)
})
test('operator patch list is optional, checked against pairs, cannot change the topology', () => {
  const s = read('example-survey')
  assert.equal(attachSurvey(m, s).survey.patches.length, 4)
  assert.equal(m.survey, undefined)
  const row = s.cables[0]
  row.pairs[0][1] = 66
  assert.throws(() => attachSurvey(m, s), /reciprocal/)
  row.pairs[0][1] = 32
  row.pairs.push(row.pairs[0])
  assert.throws(() => attachSurvey(m, s), /Overlapping/)
  row.pairs.pop()
  row.to = s.cables[1].to
  assert.throws(() => attachSurvey(m, s), /Duplicate/)
})
for (const name of ['core', 'scale'])
  test('SDK projections keep exact endpoints and bay identities / ' + name, async () => {
    const { m, project, views } = await render(read(name))
    const v = {}
    for (const [p, s] of Object.entries(views)) {
      v[p] = plate(m, s, p === 'iso')
      const nodes = Array.from(
        new DOMParser().parseFromString(v[p], 'image/svg+xml').getElementsByTagName('g'),
      )
      const ids = (k) =>
        nodes
          .filter((n) => n.hasAttribute(k))
          .map((n) => n.getAttribute(k))
          .sort()
      assert.deepEqual(ids('data-part-id'), m.devices.map((d) => d.id).sort())
      assert.deepEqual(ids('data-slot'), name === 'core' ? '01234567'.split('') : [])
      assert.deepEqual(
        nodes
          .filter((n) => n.hasAttribute('data-link'))
          .map((n) => [n.getAttribute('data-from'), n.getAttribute('data-to')]),
        m.edges.map((e) => [e.a, e.b]),
      )
      if (name === 'scale') assert.match(v[p], /↔ \?/)
    }
    assert.equal(JSON.parse(project.source).nodes.scene.connectors.length, m.edges.length)
    const html = viewer(m, v)
    assert.ok(html.includes("default-src 'none'"))
    assert.doesNotMatch(html, /<script[^>]+src=/)
    assert.doesNotMatch(html, /Example tags · B01/)
  })
test('count each member once per hop and distinguish passive from missing', () => {
  assert.deepEqual(hops.find((e) => e.shared).counts, { passive: 6, fail: 1, missing: 1 })
  assert.deepEqual(hops.filter((e) => e.arm === 1 && !e.shared)[0].counts, { passive: 3, missing: 1 })
  assert.equal(focus(m, 'faults', 'all').edges.length, 5)
  assert.equal(readFabric(read('scale')).edges[0].counts, undefined)
})
test('contradictory device names in the same observation leave the member unresolved', () => {
  const f = read('core')
  f.traces.find((t) => t.id === 'bay:5').metrics.path_states[1].device_name = 'da8'
  const g = readFabric(f)
  assert.equal(g.gaps.length, 1)
  assert.equal(g.common.length, 0)
})
test('survey text stays literal inside the embedded report', () => {
  const s = read('example-survey')
  s.cables[0].from = 'U24 & <port 0>'
  const html = viewer(attachSurvey(m, s), { top: '', iso: '' })
  assert.ok(html.includes('U24 &amp; &lt;port 0&gt;'))
  assert.ok(!html.includes('<port 0>'))
  assert.ok(html.includes('1 fail · 1 missing · 6 passive'))
})
