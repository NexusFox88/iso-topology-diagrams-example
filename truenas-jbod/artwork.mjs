import { DOMParser, XMLSerializer } from '@xmldom/xmldom'
const ink = '#10263a',
  slate = '#41596d',
  paper = '#f5f8fa',
  white = '#fff',
  red = '#dc3327',
  amber = '#ffb234'
export const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (k) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[k],
  )
const many = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('')
const g = (transform, body, attrs = '') =>
  '<g transform="' + transform + '" ' + attrs + '>' + body + '</g>'
const pos = (x, y, v, attrs) => g('translate(' + x + ' ' + y + ')', v, attrs)
const rect = (x, y, w, h, c, r = 0) =>
  '<rect x="' +
  x +
  '" y="' +
  y +
  '" width="' +
  w +
  '" height="' +
  h +
  '" rx="' +
  r +
  '" fill="' +
  c +
  '"/>'
const dot = (x, y, r, c) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + c + '"/>'
const tx = (x, y, t, s, c = ink, a = 'start', mono = false, weight = 700) =>
  '<text x="' +
  x +
  '" y="' +
  y +
  '" fill="' +
  c +
  '" font-family="' +
  (mono ? 'Menlo,Consolas,monospace' : 'Arial,Helvetica,sans-serif') +
  '" font-size="' +
  s +
  '" font-weight="' +
  weight +
  '" text-anchor="' +
  a +
  '">' +
  esc(t) +
  '</text>'
const cable = (d, c, w, extra = '') =>
  '<path d="' +
  d +
  '" fill="none" stroke="' +
  c +
  '" stroke-width="' +
  w +
  '" stroke-linejoin="round" ' +
  extra +
  '/>'
const num = (s) => String(s).padStart(2, '0')
const grad = (id, c, d) =>
  '<linearGradient id="' +
  id +
  '" x2="0%" y2="100%"><stop stop-color="' +
  c +
  '"/><stop offset="1" stop-color="' +
  d +
  '"/></linearGradient>'
const screw = (x, y) => dot(x, y, 4, '#899dac') + dot(x, y, 2, '#455362')
const vent = (x, y, n) => many(n, (i) => rect(x + 8 * i, y, 4, 18, '#3a5064', 1.5))
const status = (s) =>
  ({ fail: red, failed: red, missing: amber, active: '#55e9b5', passive: '#97acc2' })[s] ?? '#cbd0d5'
const chip = (x, y, c) =>
  pos(
    x,
    y,
    many(4, (i) =>
      g(
        'rotate(' + 90 * i + ' 33 33)',
        many(8, (j) => rect(7 + 7 * j, -6, 4, 10, '#9baab3')),
      ),
    ) +
      rect(0, 0, 66, 66, '#091521', 6) +
      rect(3, 3, 60, 58, 'url(#silicon)', 4) +
      dot(10, 10, 2, white) +
      many(7, (i) => rect(12 + 7 * i, 15, 3, 34, c, 1)),
  )
function face(n, m, iso) {
  const { w, d, type, arm, name, bays, level } = n
  const col = m.colors[arm % m.colors.length] || ink,
    cap = iso ? 1.09 : 1
  if (type === 'shelf') {
    const step = (w - 32) / Math.max(1, bays.length)
    return (
      rect(3, 3, w - 6, d - 6, 'url(#silicon)', 6) +
      tx(21, 39, 'JBOD  ' + num(level), 26 * cap, white) +
      tx(w - 21, 36, 'SES  …' + n.ref.slice(-4).toUpperCase(), 18 * cap, '#b3c8db', 'end', true) +
      rect(12, 55, w - 24, 156, '#061526', 7) +
      bays
        .map((b, i) => {
          const bw = step - 7,
            x = bw / 2
          const warn = b.states.find((s) => ['fail', 'missing', 'failed'].includes(s))
          const light = warn ? status(warn) : '#bcceda'
          const fg = warn && warn !== 'missing' ? white : ink
          const mark = (y, s) => rect(9, y, bw - 18, 8, status(s), 2)
          const filtered = b.states
            .map((s, arm) => {
              const hit = ['fail', 'missing', 'failed'].includes(s)
              const badge = hit
                ? status(s)
                : s === 'active'
                  ? '#63ecc2'
                  : s === 'unknown'
                    ? '#efdbc4'
                    : '#bcceda'
              const text = hit
                ? s === 'missing'
                  ? 'MISS'
                  : 'FAIL'
                : s === 'active'
                  ? 'LIVE'
                  : s === 'unknown'
                    ? '?'
                    : 'STBY'
              return pos(
                0,
                0,
                rect(2, 1, bw - 4, 136, 'url(#drive)', 4) +
                  mark(arm === 0 ? 7 : 124, s) +
                  many(3, (j) => rect(9, 22 + j * 7, bw - 18, 4, '#17283a', 1)) +
                  rect(5, 46, bw - 10, 47, badge, 3) +
                  tx(x, 80, num(b.slot), 31 * cap, badge === red ? white : ink, 'middle', true) +
                  tx(x, 117, text, 17, badge, 'middle', true),
                'data-channel="' + arm + '" style="display:none"',
              )
            })
            .join('')
          return pos(
            20 + step * i,
            62,
            '<title>' +
              esc('Bay ' + num(b.slot) + ' / ' + b.states.join(' · ')) +
              '</title>' +
              rect(0, 0, bw, 142, '#506274', 5) +
              rect(1, 1, bw - 2, 136, 'url(#drive)', 4) +
              mark(7, b.states[0]) +
              many(3, (j) => rect(9, 22 + j * 7, bw - 18, 4, '#17283a', 1)) +
              rect(5, 46, bw - 10, 47, light, 3) +
              tx(x, 80, num(b.slot), 31 * cap, fg, 'middle', true) +
              (warn
                ? tx(x, 117, warn === 'missing' ? 'MISS' : 'FAIL', 17, light, 'middle', true)
                : rect(11, 105, bw - 22, 8, '#253c51', 2)) +
              mark(124, b.states[1]) +
              filtered,
            'data-slot="' + Number(b.slot) + '"',
          )
        })
        .join('')
    )
  }
  if (type === 'host')
    return (
      rect(3, 3, w - 6, d - 6, 'url(#silicon)', 5) +
      tx(23, 45, 'HOST', 22, '#b4cad9', 'start', true) +
      tx(22, 88, 'TrueNAS', 38, white) +
      tx(24, 124, String(m.platform).toUpperCase(), 22, '#b4cad9', 'start', true) +
      many(
        3,
        (i) =>
          rect(w - 85, 26 + i * 40, 63, 33, '#0a1624', 3) +
          dot(w - 72, 43 + i * 40, 4, '#65eaca') +
          rect(w - 60, 41 + i * 40, 31, 4, '#71869b', 2),
      )
    )
  const hba = type === 'controller'
  const label = hba ? name.slice(0, 13) : 'Expander ' + (n.sas ?? level)
  const text = hba
    ? 'HBA   /   ' + num(arm + 1)
    : 'SAS    /    ' + (n.sas ? 'L' + n.sas : 'HOP ' + level)
  return (
    rect(3, 3, w - 6, d - 6, 'url(#alloy)', 6) +
    rect(15, 14, 96, d - 28, col, 4) +
    many(5, (i) =>
      cable('M' + (34 + 13 * i) + ' 19v25 M' + (34 + 13 * i) + ' 124v20', white, 2, 'opacity=".48"'),
    ) +
    chip(30, 49, '#92aeca') +
    screw(w - 12, 12) +
    screw(w - 12, d - 12) +
    tx(130, 48, text, 18 * cap, col, 'start', true) +
    tx(128, 95, label, Math.min(32 * cap, (w - 143) / Math.max(label.length * 0.62, 1))) +
    (hba
      ? vent(131, 119, 14)
      : tx(
          130,
          132,
          /^[0-9a-f]{16}$/i.test(name) ? 'SAS ID  …' + name.slice(-4) : name.slice(0, 16),
          18 * cap,
          slate,
          'start',
          true,
        )) +
    (hba ? many(13, (i) => rect(19 + i * 6, 142, 4, 11, '#fbcb6c')) : '')
  )
}
function side(n, m, x, y) {
  const { w, d, type } = n,
    dark = type === 'shelf' || type === 'host'
  const strip = (length, bright) =>
    rect(9, 6, length - 18, 35, dark ? '#0b192a' : '#445a70', 4) +
    many(Math.floor((length - 90) / 8), (i) => rect(23 + i * 8, 12, 4, 22, '#0b1829', 2)) +
    rect(length - 56, 18, 29, 8, bright, 2)
  return (
    g(
      'matrix(.866 .5 0 1 ' + (x - 0.866 * d) + ' ' + (y + 0.5 * d) + ')',
      strip(w, m.colors[n.arm] || '#65ddcd'),
    ) +
    g(
      'matrix(.866 -.5 0 1 ' + (x + 0.866 * (w - d)) + ' ' + (y + 0.5 * (d + w)) + ')',
      rect(14, 6, d - 28, 35, '#1c2d40', 2) +
        many(3, (i) => rect(25 + i * 9, 14, 5, 18, '#7591a1', 1)) +
        rect(60, 15, d - 89, 16, '#081525', 2) +
        many(7, (i) => rect(65 + i * 7, 19, 3, 8, '#c2ad7f')),
    )
  )
}
export function phy(a) {
  if (!a?.length) return '?'
  const ordered = [...a].sort((a, b) => a - b)
  return ordered.length === 1
    ? String(a[0])
    : ordered.at(-1) - ordered[0] + 1 === ordered.length
      ? ordered[0] + '–' + ordered.at(-1)
      : ordered.join(',')
}
function route(el, e, m, iso) {
  const d = el.getAttribute('d'),
    coords = d.match(/-?\d+(?:\.\d+)?/g).map(Number)
  const [x, y] = coords,
    [u, v] = coords.slice(-2)
  const c = m.colors[e.arm % m.colors.length],
    color = e.shared ? '#ab4b07' : c
  let lines = ''
  const straight = coords.every(
    (z, i) => i % 2 || Math.abs((z - x) * (v - y) - (coords[i + 1] - y) * (u - x)) < 2,
  )
  if (e.type === 'hop' && straight) {
    const len = Math.hypot(u - x, v - y),
      deg = (Math.atan2(v - y, u - x) * 180) / Math.PI
    const tags = m.survey?.patches.filter((p) => p.edge === m.edges.indexOf(e))
    const tag = tags?.length === 1 && tags[0].pairs.length === e.lanes?.n ? tags[0].tag : null
    const l = e.lanes
    const n = l?.n <= 12 ? l.n : 1
    const band = n > 4 ? 32 : 24
    const plug =
      rect(-5, -band / 2 - 6, 28, band + 12, ink, 3) +
      rect(9, -band / 2 - 5, 5, band + 10, '#8293a1') +
      rect(15, -band / 2 - 3, 5, band + 6, '#556779')
    lines = g(
      'translate(' + x + ' ' + y + ') rotate(' + deg + ')',
      (e.shared ? rect(8, -26, len - 16, 52, '#ffe6b8', 8) : '') +
        many(n, (i) => rect(0, ((i + 0.12) * band) / n - band / 2, len, (band / n) * 0.76, color, 1)) +
        (tag
          ? g(
              'translate(' + len / 2 + ' 0)',
              rect(-48, -16, 96, 32, ink, 4) +
                tx(0, 7, tag, Math.min(20, 132 / tag.length), white, 'middle', true),
            )
          : '') +
        plug +
        g('translate(' + len + ' 0) scale(-1 1)', plug) +
        tx(
          len / 2,
          -(e.shared ? 37 : 27),
          l ? '×' + l.n + (l.rate ? '  ·  ' + l.rate + ' Gb/s' : '') : 'PHY unknown',
          iso ? 21 : 18,
          color,
          'middle',
        ) +
        (l
          ? tx(
              len / 2,
              e.shared ? 52 : 40,
              phy(l.s) + ' ↔ ' + phy(l.t),
              iso ? 22 : 19,
              ink,
              'middle',
              true,
            )
          : ''),
    )
  } else if (e.type === 'member') {
    const tray = m.devices.find((n) => n.id === e.b)
    const issues = tray.bays.filter((b) => ['fail', 'failed', 'missing'].includes(b.states[e.arm]))
    const col = issues.length ? status(issues[0].states[e.arm]) : c
    lines = cable(d, col, 6, 'stroke-dasharray="9 7"') + dot(x, y, 7, col) + dot(u, v, 7, col)
    if (issues.length && issues.length === 1) {
      const a = issues[0]
      const s =
        (iso ? '' : 'BAY ') +
        num(a.slot) +
        (iso ? ' ' : ' / ') +
        (a.states[e.arm] === 'missing' ? 'MISSING' : 'FAIL')
      const cx = (x + u) / 2,
        cy = (y + v) / 2
      lines += pos(
        cx,
        cy,
        g(
          iso ? 'rotate(-30)' : 'rotate(0)',
          rect(iso ? -66 : -94, -20, iso ? 132 : 188, 40, col, 4) +
            tx(0, 7, s, 18, col === red ? white : ink, 'middle', true),
        ),
        'data-flag="' + a.slot + '"',
      )
    }
  } else {
    lines = cable(d, e.type === 'bus' ? '#778b9f' : color, 7) + dot(x, y, 6, ink) + dot(u, v, 6, ink)
  }
  return (
    '<g data-arm="' +
    e.arm +
    '" data-type="' +
    e.type +
    '" data-link="' +
    m.edges.indexOf(e) +
    '" data-from="' +
    e.a +
    '" data-to="' +
    e.b +
    '">' +
    lines +
    '</g>'
  )
}
export function plate(m, svg, iso) {
  const doc = new DOMParser().parseFromString(svg, 'image/svg+xml'),
    root = doc.documentElement
  const attr = (n, k) => n.getAttribute(k)
  const all = Array.from(root.getElementsByTagName('*'))
  const serial = (n) => new XMLSerializer().serializeToString(n)
  const [vx, vy, w, h] = attr(root, 'viewBox').split(' ').map(Number)
  const id = iso ? 'I' : 'P'
  let drawing =
    '<defs>' +
    grad('alloy', '#fdfefe', '#d5e1ec') +
    grad('silicon', '#293f55', '#112035') +
    grad('drive', '#778b9e', '#233951') +
    '<pattern id="dots" width="26" height="26" patternUnits="userSpaceOnUse">' +
    dot(3, 3, 1.2, '#d6dee6') +
    '</pattern></defs>' +
    rect(vx, vy, w, h, paper) +
    rect(vx, vy, w, h, 'url(#dots)')
  const edges = all.filter((n) => n.hasAttribute('data-connector'))
  if (edges.length !== m.edges.length) throw Error('SDK edge count mismatch')
  for (const p of edges) {
    const e = m.edges[+attr(p, 'data-connector')]
    if (!e || attr(p, 'data-from') !== e.a || attr(p, 'data-to') !== e.b)
      throw Error('SDK endpoints disagree')
    drawing += route(p, e, m, iso)
  }
  for (const part of all.filter((n) => n.hasAttribute('data-part-id'))) {
    const n = m.devices.find((x) => x.id === attr(part, 'data-part-id'))
    if (!n) throw Error('Unknown part')
    let x, y, overlay
    if (iso) {
      const top = Array.from(part.getElementsByTagName('g')).find(
        (o) => attr(o, 'data-face') === 'top-content',
      )
      const matrix = attr(top, 'transform')
      ;[x, y] = matrix
        .match(/-?[\d.]+/g)
        .slice(-2)
        .map(Number)
      top.parentNode.removeChild(top)
      overlay = g(matrix, face(n, m, true)) + side(n, m, x, y)
    } else {
      const r = part.getElementsByTagName('rect')[0]
      for (const el of Array.from(part.getElementsByTagName('g'))) el.parentNode.removeChild(el)
      overlay = pos(attr(r, 'x'), attr(r, 'y'), face(n, m, false))
    }
    for (const el of Array.from(part.getElementsByTagName('style'))) el.parentNode.removeChild(el)
    drawing += serial(part).replace(/<\/g>$/u, () => overlay + '</g>')
  }
  const title = m.core ? 'Dual-path SAS fabric' : 'SAS fabric / reported hops'
  const label = iso ? '02   /   ISOMETRIC' : '01   /   WIRING PLAN'
  const mast = pos(vx + 50, vy + 56, tx(0, 0, label, 23, slate, 'start', true) + tx(0, 62, title, 48))
  const footer = m.survey
    ? m.survey.kind === 'example'
      ? 'Illustrative cable tags   /   Dotted = bay group'
      : 'Operator tags   /   Dotted = bay group'
    : m.core
      ? 'Dotted = bay group   /   Rate per PHY   /   Socket IDs unavailable'
      : 'Numbers show PHY ranges. A ? marks an unreported endpoint.'
  const shared = m.edges.find((e) => e.shared)
  const sharedName = m.devices.find((n) => n.id === shared?.a)?.name
  const details =
    m.common.length > 1
      ? tx(0, 0, m.common.length + ' shared hops across ' + m.bad.length + ' affected paths', 27, ink)
      : shared
        ? tx(
            0,
            0,
            'Shared by ' +
              m.bad.length +
              ' affected paths   /   ' +
              sharedName +
              ' → L' +
              m.devices.find((n) => n.id === shared.b).level,
            28,
            ink,
          ) +
          tx(
            0,
            40,
            shared.paths.length + ' members use this hop. Cable failure unconfirmed.',
            23,
            slate,
            'start',
            false,
            400,
          )
        : tx(
            0,
            0,
            m.core
              ? m.gaps.length
                ? 'Trace incomplete'
                : m.bad.length < 2
                  ? 'No common hop comparison'
                  : 'No shared hop across affected paths'
              : 'Controller and expander links',
            24,
            ink,
          )
  const stamp = pos(
    vx + w - 50,
    vy + 56,
    tx(0, 0, 'SAS    /    ' + String(m.platform).toUpperCase(), 20, slate, 'end', true) +
      tx(
        0,
        56,
        m.edges.filter((e) => e.type === 'hop').length +
          ' hops   ·   ' +
          m.devices.filter((n) => n.type === 'expander').length +
          ' expanders',
        26,
        ink,
        'end',
      ),
  )

  let content =
    iso && m.core
      ? pos(vx + 35, vy + 52, tx(0, 0, label, 23, slate, 'start', true) + tx(0, 60, title, 47))
      : pos(0, -126, mast + stamp)
  const top = iso && m.core ? 0 : 146
  const bottom = iso && m.core ? 0 : 140
  if (iso && m.core) {
    content +=
      pos(
        vx + 40,
        vy + h - 153,
        pos(0, 0, details, 'data-summary="1"') + tx(0, 100, footer, 20, slate, 'start', false, 400),
      ) + stamp
  } else
    content +=
      pos(vx + 50, vy + h + 30, details, 'data-summary="1"') +
      pos(vx + w - 50, vy + h + 108, tx(0, 0, footer, 18, slate, 'end', false, 400))
  const vb = [vx, vy - top, w, h + top + bottom].join(' ')
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' +
    vb +
    '" width="' +
    w +
    '" height="' +
    (h + top + bottom) +
    '" data-view="' +
    id +
    '"><title>' +
    title +
    '</title>' +
    rect(vx, vy - top, w, h + top + bottom, paper) +
    drawing +
    content +
    '</svg>'
  )
}
