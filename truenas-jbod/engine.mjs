import { createNativeEngine } from '@nexusfox88/iso-topology-sdk/node'
import { readFabric } from './fabric.mjs'
export function model(m) {
  const parts = m.devices.map((n) => {
    const { id, x, y, w, d, type, arm, level } = n
    const dark = type === 'host' || type === 'shelf'
    const palette = dark
      ? { top: '#203043', left: '#131f2d', right: '#0b1522' }
      : { top: '#e3ebf1', left: '#9caebe', right: '#70879d' }
    const label =
      type === 'host'
        ? 'HOST'
        : type === 'controller'
          ? n.name
          : type === 'shelf'
            ? 'Bays ' + n.bays.map((b) => b.slot).join('  ')
            : 'L' + level + ' / ' + n.name.slice(-6)
    return {
      id,
      label,
      shape: 'rectangle',
      offset: { wx: x, wy: y, wz: 0 },
      geom: { w, d, h: 48 },
      style: {
        palette,
        stroke: { color: dark ? '#111f30' : '#526b83', width: 1.3 },
        text: {
          family: 'Source Sans Pro',
          color: dark ? '#ffffff' : '#0e2236',
          weight: '600',
          size: 26,
        },
      },
    }
  })
  const connectors = m.edges.map((e) => ({
    from: e.a + '.port-' + e.from,
    to: e.b + '.port-' + e.to,
    routing: 'orthogonal2',
    arrow: 'none',
    stroke: {
      color: e.type === 'bus' ? '#798899' : m.colors[e.arm % m.colors.length],
      width: e.type === 'hop' ? 7 : 3,
      ...(e.type === 'member' ? { dash: '6 6' } : {}),
    },
    ...(e.type === 'hop'
      ? {
          label: e.lanes ? '×' + e.lanes.n + ' PHY' : 'No PHY data',
          labelFontSize: 18,
          labelBg: '#f5f8fa',
        }
      : {}),
  }))
  return {
    canvas: { iconMode: 'face', padding: 60, background: '#f5f8fa', aspectRatio: -1 },
    nodes: { scene: { shape: 'composite', parts, connectors } },
  }
}
export async function render(input) {
  const m = readFabric(input)
  const project = {
    version: 1,
    format: 'json',
    source: JSON.stringify(model(m), null, 2),
    layout_state: { version: 1 },
  }
  const engine = await createNativeEngine()
  try {
    const doc = engine.open(JSON.stringify(project))
    const views = {}
    for (const projection of ['top', 'iso']) {
      const { svg, issues } = await engine.render(doc, { projection })
      if (issues?.length) console.error(issues)
      views[projection] = svg
    }
    return { m, project, views, version: engine.version }
  } finally {
    engine.dispose()
  }
}
