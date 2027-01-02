import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { flowDetail, readDelegations } from './adapters.mjs'
const load = (f) => JSON.parse(readFileSync(f, 'utf8'))
const graph = load('understand-anything/domain-graph.json')
const logic = load('understand-anything/logic.json')
const snapshot = (i = 2) => load('agent-panorama/frame-' + i + '.json')
test('weight orders the inspector, parallelize defines the four outgoing edges', () => {
  const model = flowDetail(graph, logic, 'flow:parallel')
  assert.deepEqual(
    model.edges.map(([from]) => from),
    Array(4).fill('batch'),
  )
  assert.deepEqual(
    model.nodes.map((n) => n.focus),
    [182, 183, 186, 187, 189],
  )
  assert.ok(model.nodes[1].url.endsWith('#L183-L185'))
  assert.equal(model.nodes[1].child, 'refund')
})
test('the zero-balance branch skips refund', () => {
  assert.deepEqual(flowDetail(graph, logic, 'flow:refund').edges.slice(-2), [
    ['check', 'send', 'Yes'],
    ['check', 'empty', 'No'],
  ])
})
test('missing, stale or dangling detail leaves the caller with the summary', () => {
  for (const meta of [
    null,
    { ...logic, revision: 'older' },
    { revision: logic.revision },
    { ...logic, layers: { parallel: [['batch', 'unknown']] } },
  ])
    assert.equal(flowDetail(graph, meta, 'flow:parallel'), null)
})
test('the four snapshots preserve the difference between a question and a handoff', () => {
  const frames = [0, 1, 2, 3].map((i) => readDelegations(snapshot(i)))
  assert.deepEqual(
    frames.map((f) => f.edges.length),
    [2, 4, 5, 5],
  )
  assert.deepEqual(
    frames.map((f) => f.nodes.filter((n) => n.ask).length),
    [0, 0, 1, 0],
  )
  assert.deepEqual(frames[0].edges, [
    ['b-coord', 'b-fe', 'handoff'],
    ['b-coord', 'b-be', 'question'],
  ])
  assert.equal(
    frames[2].nodes.find((n) => n.id === 'worker-smoke').branch,
    'test/smoke',
  )
})
test('inactive or unmatched relations cannot be recovered by display name', () => {
  for (const patch of [
    { active: false },
    { parentChatId: 'missing' },
    { targetChatId: 'missing' },
    { parentBotId: 'b-fe' },
  ]) {
    const s = snapshot()
    s.bots[1].name = s.bots[2].name
    Object.assign(s.bots[1].delegation, patch)
    assert.ok(!readDelegations(s).edges.some(([, b]) => b === 'b-fe'))
  }
})
test('deduplicate within one chat and reject ambiguous ownership', () => {
  const s = snapshot(),
    w = s.bots[2].chats[0].workers
  w.push({ ...w[0] })
  assert.equal(readDelegations(s).nodes.length, 6)
  s.bots[1].chats[0].workers.push(w[0])
  assert.throws(() => readDelegations(s), /ownership/)
})
test('a second chat on the same bot is not part of the selected path', () => {
  const s = snapshot()
  s.bots[1].delegation.parentChatId = s.bots[0].chats[1].id
  assert.throws(() => readDelegations(s), /another chat/)
})
test('cycles cannot form a trace', () => {
  const s = snapshot()
  s.bots[0].delegation = {
    active: true,
    kind: 'handoff',
    parentBotId: 'b-fe',
    parentChatId: s.bots[1].chats[0].id,
    targetChatId: s.bots[0].chats[0].id,
  }
  assert.throws(() => readDelegations(s), /Cyclic/)
})
