// A single upstream observation. Never join observations by a printed bay number.
import { createHash } from 'node:crypto'
const id = (name) => 'n' + createHash('sha256').update(name).digest('hex').slice(0, 12)
const sorted = (a) => [...a].sort((x, y) => (x.id < y.id ? -1 : x.id > y.id ? 1 : 0))
const unique = (a) => (a.length === 1 ? a[0] : undefined)
export function lanes(r) {
  if (!r || !Number.isInteger(r.lane_count) || r.lane_count < 1) return null
  const { source_phys: s, target_phys: t, lanes: p, lane_count: n } = r
  const valid = (a) =>
    Array.isArray(a) &&
    a.length === n &&
    new Set(a).size === n &&
    a.every((i) => Number.isInteger(i) && i >= 0)
  if (!valid(s)) return null
  const rate =
    Number.isFinite(r.negotiated_rate_gbps) && r.negotiated_rate_gbps > 0
      ? r.negotiated_rate_gbps
      : null
  if (r.basis === 'sysfs_parent_port_membership' && !t?.length && !p?.length)
    return { n, s, t: [], rate, pairs: [], basis: r.basis }
  if (
    r.basis !== 'reciprocal_reported_phy_rows' ||
    !valid(t) ||
    !Array.isArray(p) ||
    p.length !== n ||
    p.some((x) => !x) ||
    !valid(p.map((x) => x.source_phy)) ||
    !valid(p.map((x) => x.target_phy)) ||
    p.some((x) => !s.includes(x.source_phy) || !t.includes(x.target_phy))
  )
    return null
  return {
    n,
    s,
    t,
    rate: p.every((x) => x.negotiated_rate_gbps === rate) ? rate : null,
    pairs: p.map((x) => [x.source_phy, x.target_phy]),
    basis: r.basis,
  }
}
export function readFabric(input) {
  const f = input.fabric ?? input
  if (!f.available || !Array.isArray(f.nodes) || !Array.isArray(f.links))
    throw Error('Expected an available SasFabricSnapshot')
  const index = (a) => {
    const m = new Map(a.map((x) => [x.id, x]))
    if (m.size !== a.length || a.some((x) => !x.id)) throw Error('Ambiguous source IDs')
    return m
  }
  const nodes = index(f.nodes),
    links = index(f.links)
  const find = (kind) => sorted(f.nodes.filter((n) => n.kind === kind))
  const cs = find('controller'),
    xs = find('expander')
  const hops = sorted(
    f.links.filter((l) => ['controller-expander', 'expander-expander'].includes(l.kind)),
  )
  if (!cs.length || !hops.length)
    throw Error('No reported controller/expander fabric. No cables inferred.')
  if (xs.length + cs.length > 64) throw Error('Select a smaller fabric (64 devices maximum)')
  const incoming = (x) => hops.filter((l) => l.target === x)
  const chains = new Map(cs.map((n) => [n.id, []]))
  function chain(x, seen = new Set()) {
    if (chains.has(x)) return chains.get(x)
    if (seen.has(x)) throw Error('Cycle in reported parent links')
    const p = unique(incoming(x))
    if (!p) throw Error('Ambiguous or absent parent for ' + x)
    const result = chain(p.source, seen.add(x)).concat(p)
    chains.set(x, result)
    return result
  }
  for (const h of hops) {
    if (nodes.get(h.target)?.kind !== 'expander' || nodes.get(h.source)?.kind !== h.kind.split('-')[0])
      throw Error('Bad hop endpoints')
  }
  for (const n of xs) chain(n.id)
  const arms = cs.map((c) => [
    c,
    ...xs
      .filter((n) => chain(n.id)[0].source === c.id)
      .sort((a, b) => chain(a.id).length - chain(b.id).length),
  ])
  const paths = [],
    shelves = [],
    gaps = []
  const core =
    cs.length === 2 &&
    arms[0].length === arms[1].length &&
    arms.every((a) => a.every((v, i) => !i || chain(v.id).length === i)) &&
    f.links.some((l) => l.kind === 'enclosure-observation')
  const byExp = (x) => {
    const obs = unique(f.links.filter((l) => l.kind === 'expander-enclosure' && l.source === x))
    const ref =
      obs &&
      unique(f.links.filter((l) => l.kind === 'enclosure-observation' && l.target === obs.target))
    return ref && nodes.get(ref.source)
  }
  if (core)
    for (let k = 1; k < arms[0].length; k++) {
      const shelf = byExp(arms[0][k].id)
      if (
        !shelf ||
        shelf.kind !== 'enclosure' ||
        byExp(arms[1][k].id) !== shelf ||
        shelves.some((s) => s.id === shelf.id)
      )
        throw Error('Cannot match both domains to a unique enclosure')
      const bays = f.links
        .filter((l) => l.kind === 'enclosure-bay' && l.source === shelf.id)
        .map((l) => nodes.get(l.target))
        .sort((a, b) => a.slot - b.slot)
      if (!bays.length) throw Error('No bay observations')
      if (bays.length > 24) throw Error('Up to 24 observed bays per enclosure')
      const tray = { id: shelf.id, bays: [] }
      for (const bay of bays) {
        const trace = unique((f.traces || []).filter((t) => t.kind === 'bay' && t.id === bay.id))
        const evidence = (trace?.link_ids || []).map((i) => links.get(i)).filter(Boolean)
        const states = arms.map((a, i) => {
          const h = a[0],
            exp = a[k],
            route = chain(exp.id)
          const b = unique(
            evidence.filter(
              (l) =>
                l.kind === 'path-bay' &&
                l.target === bay.id &&
                nodes.get(l.source)?.controller_id === h.id,
            ),
          )
          const device = unique(
            (trace?.metrics?.mpr_devices || []).filter(
              (d) => d.controller === h.label && d.physical_enclosure_id === shelf.id,
            ),
          )
          const member = unique(
            (trace?.metrics?.path_states || []).filter((d) => d.controller === h.label),
          )
          if (
            !b ||
            !device ||
            !member ||
            (member.device_name &&
              device.member_device_name &&
              member.device_name !== device.member_device_name) ||
            !['active', 'passive', 'standby', 'missing', 'fail', 'failed'].includes(member.state) ||
            member.state !== device.state ||
            b.status !== device.state ||
            !evidence.some(
              (l) =>
                l.kind === 'expander-enclosure' &&
                l.source === exp.id &&
                l.target === device.enclosure_id,
            ) ||
            !evidence.some(
              (l) =>
                l.kind === 'mpr-enclosure-bay' &&
                l.source === device.enclosure_id &&
                l.target === bay.id &&
                l.status === member.state,
            ) ||
            !evidence.some(
              (l) => l.kind === 'enclosure-bay' && l.source === shelf.id && l.target === bay.id,
            ) ||
            !route.every((e) => evidence.includes(e)) ||
            device.expander_ids?.length !== 1 ||
            device.expander_ids[0] !== exp.id ||
            !evidence.some(
              (l) => l.kind === 'path-expander' && l.target === exp.id && l.source === b.source,
            ) ||
            !evidence.some(
              (l) => l.kind === 'controller-path' && l.source === h.id && l.target === b.source,
            )
          ) {
            gaps.push({ slot: bay.slot, controller: h.id })
            return 'unknown'
          }
          paths.push({
            bay: bay.id,
            slot: bay.slot,
            shelf: shelf.id,
            local: device.mpr_slot,
            controller: h.id,
            arm: i,
            exp: exp.id,
            state: member.state,
            hops: route.map((l) => l.id),
          })
          return member.state
        })
        tray.bays.push({ id: bay.id, slot: bay.slot, states })
      }
      shelves.push(tray)
    }
  const allBays = shelves.flatMap((s) => s.bays)
  if (
    core &&
    (new Set(allBays.map((b) => b.slot)).size !== allBays.length ||
      allBays.some((b) => !Number.isInteger(b.slot) || b.slot < 0) ||
      allBays.length !== find('bay').length)
  )
    throw Error('Bay scope is ambiguous or incomplete')
  const bad = paths.filter((p) => ['fail', 'missing', 'failed'].includes(p.state))
  const common =
    bad.length > 1 && !gaps.length
      ? bad[0].hops.filter((h) => bad.every((p) => p.hops.includes(h)))
      : []
  const devices = [],
    edges = []
  function add(n, x, y, w, d, type, arm = -1, level = 0, extra = {}) {
    devices.push({
      id: id(n.id),
      ref: n.id,
      name: String(n.label || n.id),
      sas: n.metrics?.sas_level,
      x,
      y,
      w,
      d,
      type,
      arm,
      level,
      ...extra,
    })
  }
  const join = (a, b, from, to, type, arm, source = {}) =>
    edges.push({
      a: id(a.id),
      b: id(b.id),
      from,
      to,
      type,
      arm,
      ref: source.id ?? null,
      lanes: lanes(source.reported_lanes),
      shared: common.includes(source.id),
    })
  const levels = arms[0]?.length ?? 0
  const colors = ['#1853d6', '#008473', '#884dcc', '#a85405']
  if (core) {
    let x = 0
    const mid = 395
    for (let k = 0; k < levels; k++) {
      const tray = shelves[k - 1],
        w = k ? Math.max(386, 80 * tray.bays.length + 42) : 294
      for (const [i, a] of arms.entries()) {
        add(a[k], x, i * mid * 2, w, 166, k ? 'expander' : 'controller', i, k)
        if (k) join(a[k - 1], a[k], 'right', 'left', 'hop', i, chain(a[k].id).at(-1))
      }
      if (k) {
        add(tray, x, mid - 28, w, 222, 'shelf', -1, k, { bays: tray.bays })
        for (const [i, a] of arms.entries())
          join(a[k], tray, i ? 'back' : 'front', i ? 'front' : 'back', 'member', i)
      } else {
        const host = unique(find('host'))
        if (host) {
          add(host, 0, mid, 294, 166, 'host')
          for (const [i, a] of arms.entries()) {
            const l = unique(
              f.links.filter(
                (l) => l.kind === 'host-controller' && l.source === host.id && l.target === a[0].id,
              ),
            )
            if (l) join(host, a[0], i ? 'front' : 'back', i ? 'back' : 'front', 'bus', i, l)
          }
        }
      }
      x += w + 282
    }
  } else {
    let row = 0
    function place(n, i, level) {
      const children = hops.filter((l) => l.source === n.id)
      const ys = children.map((l) => place(nodes.get(l.target), i, level + 1))
      const y = ys.length ? (ys[0] + ys.at(-1)) / 2 : row++ * 260
      add(n, level * 705, y, 390, 166, level ? 'expander' : 'controller', i, level)
      for (const l of children) join(n, nodes.get(l.target), 'right', 'left', 'hop', i, l)
      return y
    }
    cs.forEach((n, i) => place(n, i, 0))
  }
  if (edges.filter((e) => e.type === 'hop').length !== hops.length) throw Error('Omitted hop')
  for (const e of edges.filter((e) => e.type === 'hop')) {
    e.paths = paths.filter((p) => p.hops.includes(e.ref))
    if (core) {
      e.counts = {}
      for (const p of e.paths) e.counts[p.state] = (e.counts[p.state] || 0) + 1
    }
  }
  return {
    devices,
    edges,
    colors,
    paths,
    bad,
    common,
    core,
    gaps,
    platform: f.platform,
    cache: [f.snapshot_cache_state, f.source_cache_state],
    warnings: f.warnings?.length || 0,
  }
}
