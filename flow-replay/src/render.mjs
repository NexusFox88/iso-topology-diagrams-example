import fs from 'node:fs'
import assert from 'node:assert/strict'
import { createNativeEngine } from '@nexusfox88/iso-topology-sdk/node'

const read = (f) => fs.readFileSync(f, 'utf8'),
  get = (f) => JSON.parse(read(f)),
  write = (f, d) =>
    fs.writeFileSync(f, typeof d === 'string' ? d : JSON.stringify(d, null, 2))
import { readDelegations, flowDetail } from './adapters.mjs'
fs.mkdirSync('.build', { recursive: true })
const models = {}
const positions = {
  order: [
    [0, 2],
    [0, 1],
    [1, 1],
    [1, 0],
    [2, 0],
  ],
  parallel: [
    [1, 1],
    [0, 1],
    [1, 0],
    [1, 2],
    [2, 1],
  ],
  refund: [
    [0, 2],
    [0, 1],
    [1, 1],
    [1, 0],
    [2, 1],
  ],
}

const graph = get('understand-anything/domain-graph.json'),
  logic = get('understand-anything/logic.json')
for (const [key, slots] of Object.entries(positions)) {
  const model = flowDetail(graph, logic, 'flow:' + key)
  assert.ok(model, 'Expected matching flow details for ' + key)
  assert.equal(model.nodes.length, slots.length)
  model.nodes.forEach((n, i) => (n.xy = slots[i]))
  models[key] = model
}
// The three-bot replay has reserved slots. Refuse layouts that would conceal nodes.
for (let i = 0; i < 4; i++) {
  const { nodes, edges } = readDelegations(
    get('agent-panorama/frame-' + i + '.json'),
  )
  assert.equal(
    edges.length,
    nodes.length - 1,
    'Expected a single connected tree',
  )
  const root = nodes.find((n) => !edges.some((e) => e[1] === n.id))
  assert.ok(root, 'No root')
  root.xy = [0, 0]
  const children = edges
    .filter((e) => e[0] === root.id)
    .map((e) => e[1])
    .sort()
  if (children.length > 2)
    throw Error('This prototype displays at most two branches')
  children.forEach((child, i) => {
    nodes.find((n) => n.id === child).xy = i ? [1, 0] : [0, 1]
    edges
      .filter((e) => e[0] === child)
      .forEach(([, id], j) => {
        nodes.find((n) => n.id === id).xy = j ? [1, 1] : i ? [2, 0] : [0, 2]
      })
  })
  if (
    nodes.some((n) => !n.xy) ||
    new Set(nodes.map((n) => n.xy.join())).size !== nodes.length
  )
    throw Error('Unmapped topology: unsupported host snapshot')

  models['o' + i] = { nodes, edges, title: 'Web release' }
}
const engine = await createNativeEngine({ binary: process.env.CLI })
try {
  for (const [key, m] of Object.entries(models)) {
    const orca = /^o[0-3]$/.test(key)
    const pos = (id) => m.nodes.find((n) => n.id === id).xy
    const parts = m.nodes.map((n, i) => {
      const focal = orca ? !n.worker : key === 'parallel' ? !i : i === 2
      const color = orca
        ? n.ask
          ? '#ffbf54'
          : n.worker
            ? '#fcfdff'
            : '#3769ee'
        : focal
          ? '#f6bb74'
          : '#342b24'
      n.w = orca ? 208 : 240
      n.d = orca ? 168 : 170
      n.h = 44
      return {
        id: n.id,
        label: n.label,
        shape: 'rectangle',
        geom: { w: n.w, d: n.d, h: n.h },
        offset: {
          wx: n.xy[0] * (orca ? 420 : 415) - n.w / 2,
          wy: n.xy[1] * (orca ? 420 : 415) - n.d / 2,
          wz: 0,
        },
        style: {
          palette: {
            top: color,
            left: orca
              ? n.ask
                ? '#e2802e'
                : n.worker
                  ? '#d1dbee'
                  : '#1b51d0'
              : focal
                ? '#c07938'
                : '#221c19',
            right: orca
              ? n.ask
                ? '#b35519'
                : n.worker
                  ? '#98afd0'
                  : '#153a9d'
              : focal
                ? '#854520'
                : '#1c1816',
          },
          stroke: {
            width: 1.6,
            color: orca
              ? n.ask
                ? '#c67c1c'
                : n.worker
                  ? '#859ec5'
                  : '#204fc9'
              : focal
                ? '#ffd399'
                : '#a97b53',
          },
          text: {
            color: orca
              ? n.worker || n.ask
                ? '#112646'
                : '#ffffff'
              : focal
                ? '#261909'
                : '#fff4dc',
            size: 24,
            weight: '600',
          },
        },
      }
    })
    const connectors = m.edges.map(([a, b]) => {
      const [x, y] = pos(a),
        [u, v] = pos(b)
      const [f, t] =
        u > x
          ? ['right', 'left']
          : u < x
            ? ['left', 'right']
            : v > y
              ? ['front', 'back']
              : ['back', 'front']
      assert.equal(Math.abs(u - x) + Math.abs(v - y), 1)
      return {
        from: a + '.port-' + f,
        to: b + '.port-' + t,
        routing: 'orthogonal2',
        arrow: 'triangle',
        stroke: { color: orca ? '#3468ed' : '#efb678', width: 4 },
      }
    })
    const project = {
      version: 1,
      format: 'json',
      source: JSON.stringify(
        {
          canvas: {
            background: orca ? '#f5f8fe' : '#111010',
            aspectRatio: -1,
            padding: 45,
          },
          nodes: { scene: { shape: 'composite', parts, connectors } },
        },
        null,
        2,
      ),
      layout_state: { version: 1 },
    }
    m.project = JSON.stringify(project)
    write(
      (orca ? 'agent-panorama/' : 'understand-anything/') +
        key +
        '.isotopo.json',
      m.project,
    )
    const doc = engine.open(m.project)
    for (const projection of ['iso', 'top']) {
      const { svg, issues } = await engine.render(doc, { projection })
      assert.deepEqual(issues ?? [], [], key)
      write('.build/' + key + '-' + projection + '.svg', svg)
      m[projection] = svg.replace(/<style[^]*?<\/style>/g, '')
      assert.equal((svg.match(/data-part-id=/g) || []).length, m.nodes.length)
      assert.equal(
        (
          svg.match(
            projection === 'iso' ? /data-connector=/g : /marker-end=/g,
          ) || []
        ).length,
        m.edges.length,
      )
    }
  }
} finally {
  engine.dispose()
}
write('.build/data.json', models)
