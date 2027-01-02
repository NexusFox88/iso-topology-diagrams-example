import { esc, phy } from './artwork.mjs'

// This function runs in the standalone file and in the regression tests.
export function focus(m, slot, arm) {
  const paths = m.paths.filter(
    (p) =>
      (slot === 'all' ||
        (slot === 'faults'
          ? ['fail', 'missing', 'failed'].includes(p.state)
          : String(p.slot) === slot)) &&
      (arm === 'all' || p.arm === Number(arm)),
  )
  const keep = new Set(),
    edges = new Set(),
    slots = new Set()
  for (const p of paths) {
    slots.add(String(p.slot))
    for (const [i, e] of m.edges.entries()) {
      if (e.arm !== p.arm) continue
      if (
        e.type === 'bus' ||
        (e.type === 'hop' && p.hops.includes(e.ref)) ||
        (e.type === 'member' && m.devices.find((n) => n.id === e.b).ref === p.shelf)
      ) {
        keep.add(e.a)
        keep.add(e.b)
        edges.add(i)
      }
    }
  }
  return { paths, keep, edges: [...edges], slots }
}
export function caption(n) {
  if (n.type === 'expander') return 'L' + (n.sas ?? n.level) + ' · ' + n.name.slice(-4)
  return n.name
}
export function viewer(m, views) {
  const hops = m.edges.filter((e) => e.type === 'hop')
  const ids = new Map(m.devices.map((d) => [d.id, d]))
  const bays = m.devices.flatMap((n) => n.bays || [])
  const controllers = m.devices.filter((n) => n.type === 'controller')
  const patches = m.survey?.patches
    .map(
      (c) =>
        '<tr data-row="' +
        c.edge +
        '"><td><b>' +
        esc(c.tag) +
        '</b></td><td>' +
        esc(c.from) +
        '</td><td>' +
        esc(c.to) +
        '</td><td>' +
        esc(c.pairs.map((a) => a.join('→')).join('   ')) +
        '</td></tr>',
    )
    .join('')
  const intro = m.core
    ? m.bad.length + ' affected members across ' + bays.length + ' bays'
    : 'Parent links only. No bay attribution.'
  const small = JSON.stringify(m).replace(/</g, '\\u003c')
  const lanes = hops
    .map((e) => {
      const counts = Object.entries(e.counts ?? {})
        .sort(([a], [b]) => a.localeCompare(b, 'en'))
        .map(([k, n]) => n + ' ' + k)
        .join(' · ')
      const summary = (e.shared ? '<b>Shared hop</b> · ' : '') + (counts || 'Unknown')
      const a = e.lanes
      return (
        '<tr data-row="' +
        m.edges.indexOf(e) +
        '"><td>' +
        esc(caption(ids.get(e.a))) +
        ' → ' +
        esc(caption(ids.get(e.b))) +
        '</td><td>' +
        (a ? '×' + a.n : 'Unknown') +
        '</td><td>' +
        (a?.rate ? a.rate + ' Gb/s' : '—') +
        '</td><td>' +
        esc(
          !a
            ? 'No PHY evidence'
            : a.pairs.length
              ? a.pairs.map(([x, y]) => x + '→' + y).join('   ')
              : phy(a.s) + ' → unknown',
        ) +
        '</td><td>' +
        summary +
        '</td></tr>'
      )
    })
    .join('')
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
 <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:">
 <title>Storage Fabric · SAS path inspector</title>
 <style>
 *{box-sizing:border-box}body{margin:0;background:#f5f8fa;color:#10263a;font:15px/1.45 Arial,sans-serif}
 header,nav,.readout,footer{display:flex;align-items:center;gap:16px;flex-wrap:wrap}
 header{background:#132639;color:white;padding:15px 3.2vw}header b{font-size:18px;letter-spacing:-.4px}header span{color:#bdd4e5}header i{margin-left:auto;font:12px monospace;color:#a7c8df;font-style:normal}
 main{max-width:1610px;margin:auto}nav{padding:12px 3vw;background:white;border-bottom:1px solid #ccd7de;justify-content:space-between}
 .row{display:flex;align-items:center;gap:5px;flex-wrap:wrap}button,select{background:white;color:inherit;border:1px solid #b3c3cf;font:600 14px Arial;cursor:pointer;padding:10px 13px;border-radius:3px}
 button:hover,select:hover{background:#eff4fa}button[aria-pressed=true]{color:#fff;background:#1253ce;border-color:#1253ce}
 button:focus-visible,select:focus-visible,summary:focus-visible{outline:3px solid #07977c;outline-offset:2px}
 [data-slot]{cursor:pointer}[data-slot]:hover{filter:brightness(1.25)}
 [data-link],[data-part-id],[data-slot]{transition:opacity .17s}
 .dim{opacity:.13}.readout{min-height:68px;border-block:1px solid #cbd6e0;background:#fff;padding:14px 3vw;gap:10px 28px}
 .readout b{font-size:16px}.readout span{font:14px Menlo,monospace}
 svg{display:block;margin:auto;max-width:100%;width:100%;height:clamp(385px,72vh,1020px)}
 [hidden]{display:none!important}details{padding:15px 3vw;background:#fff}summary{cursor:pointer;font-weight:bold}
 .scroll{overflow:auto}table{border-collapse:collapse;min-width:750px;font-size:14px;text-align:left;width:100%;margin:10px 0}
 th,td{padding:9px 6px;border-bottom:1px solid #e3e9ee}td:nth-child(4){font:13px Menlo,monospace;white-space:pre}
 tr.trace{background:#fef3dc}footer{padding:14px 3vw;color:#456074}label{font-weight:600;margin-right:4px}
 @media(min-width:801px) and (max-height:740px){header{padding:6px 3vw}nav{padding:6px 3vw}svg{height:calc(100vh - 172px);min-height:355px}.readout{padding:8px 3vw;min-height:56px;gap:6px 14px}.readout span{font-size:13px}}
 @media(max-width:800px){nav{gap:8px}header i{margin:0}header{gap:6px 14px}svg{height:auto;width:980px;max-width:none}.stage{overflow:auto}.readout{gap:8px}button,select{padding:9px}.row{gap:3px}}
 @media(max-width:600px){
   header i{display:none}header{padding:10px 12px;font-size:13px}nav{display:grid;grid-template-columns:1fr auto;gap:7px}
   nav .row:nth-child(2){grid-row:2;grid-column:1/-1;display:grid;grid-template-columns:auto auto minmax(0,1fr)}
   nav button,nav select{font-size:13px;padding:8px 6px;min-width:0}nav select{max-width:100%}
   .stage{max-height:56svh;overscroll-behavior:contain}.stage svg{width:845px}.readout span{font-size:12px}
 }
 @media(prefers-reduced-motion:reduce){*{transition:none!important}}
 </style><header><b>Storage Fabric</b><span>${esc(intro)}</span><i>${esc(String(m.platform).toUpperCase())} / OFFLINE SNAPSHOT</i></header>
 <nav><div class="row"><button id="top">Wiring plan</button><button id="iso">Isometric</button></div>
${
   m.core
     ? `<div class="row"><button id="reset">All paths</button><button id="faults" ${m.bad.length ? '' : 'disabled'}>Affected paths</button>
 <select id="bay" aria-label="Trace bay"><option value="">Trace a bay</option>${bays.map((b) => '<option value="' + b.slot + '">Bay ' + String(b.slot).padStart(2, '0') + ' · ' + esc(b.states.join(' / ')) + '</option>').join('')}</select></div>
 <div class="row"><label for="arm">HBA</label><select id="arm"><option value="all">Both</option>${controllers.map((n) => '<option value="' + n.arm + '">' + esc(n.name) + '</option>').join('')}</select></div>`
     : ''
 }
 </nav><main><div class="stage"><div id="plan">${views.top}</div><div id="space" hidden>${views.iso.replace(/id="(alloy|silicon|drive|dots|p\d+-[^"]+)"/g, 'id="iso-$1"').replaceAll('url(#', 'url(#iso-')}</div></div>
 <section class="readout" aria-live="polite" id="readout"></section>
${patches ? '<details open><summary>Rear patch list · ' + (m.survey.kind === 'example' ? 'illustrative socket labels only' : 'operator supplied') + '</summary><div class="scroll"><table><thead><tr><th>Tag</th><th>From</th><th>To</th><th>Matched pairs</th></tr></thead><tbody>' + patches + '</tbody></table></div></details>' : ''}
 <details open><summary>PHY evidence · ${hops.length} hops</summary>
 <div class="scroll"><table><thead><tr><th>Hop</th><th>Width</th><th>Per PHY</th><th>PHY pairs</th><th>Observed members on this hop</th></tr></thead><tbody>${lanes}</tbody></table></div>
${m.core ? '<p>Upper indicator = ' + esc(controllers[0].name) + '. Lower = ' + esc(controllers[1].name) + '. Green is active, grey is standby, red is failed, yellow is missing. Dotted stubs group bays by expander.</p>' : ''}
 <p>PHY groups describe reported connectivity. Connector labels, rack positions and the physical cable split require a site survey. A failed member does not establish a failed disk or cable.</p></details>
 <footer>Snapshot cache: ${esc(m.cache.join(' / '))} · Source warnings: ${m.warnings} · Unresolved paths: ${m.gaps.length}. Confirm current state before service.</footer></main>
 <script>
 (${mount.toString()})(${small}, ${focus.toString()})
 </script></html>`
}

// Keep the report fully offline. Only the serialized snapshot and focus function
// are passed into this browser entrypoint.
function mount(m, focus) {
  const el = (id) => document.getElementById(id)
  let slot = 'all',
    arm = 'all',
    view = 'top'
  function update() {
    const active = slot !== 'all' || arm !== 'all'
    const found = focus(m, slot, arm)
    const read = el('readout')
    read.replaceChildren()
    const line = (tag, text) => {
      const n = document.createElement(tag)
      n.textContent = text
      read.append(n)
    }
    for (const id of ['top', 'iso']) el(id).setAttribute('aria-pressed', String(view === id))
    el('plan').hidden = view !== 'top'
    el('space').hidden = view !== 'iso'
    if (!m.core) {
      line('b', 'Backbone only')
      line('span', 'Unknown PHY pairs remain unassigned.')
      return
    }
    el('bay').value = slot === 'all' || slot === 'faults' ? '' : slot
    el('arm').value = arm
    el('reset').setAttribute('aria-pressed', String(!active))
    el('faults').setAttribute('aria-pressed', String(slot === 'faults'))
    for (const n of document.querySelectorAll('[data-part-id]'))
      n.classList.toggle('dim', active && !found.keep.has(n.dataset.partId))
    for (const n of document.querySelectorAll('[data-slot]'))
      n.classList.toggle('dim', active && !found.slots.has(n.dataset.slot))
    for (const n of document.querySelectorAll('[data-link]'))
      n.classList.toggle('dim', active && !found.edges.includes(+n.dataset.link))
    for (const n of document.querySelectorAll('[data-channel]'))
      n.style.display = arm === n.dataset.channel ? '' : 'none'
    for (const n of document.querySelectorAll('[data-summary]'))
      n.style.visibility = arm !== 'all' || (slot !== 'all' && slot !== 'faults') ? 'hidden' : ''
    for (const n of document.querySelectorAll('[data-flag]')) {
      const other = slot !== 'all' && slot !== 'faults' && slot !== n.dataset.flag
      n.style.visibility = other ? 'hidden' : ''
      const wire = n.closest('[data-link]')
      for (const s of wire.querySelectorAll('path,circle')) {
        const attr = s.tagName === 'path' ? 'stroke' : 'fill'
        s.dataset.original ??= s.getAttribute(attr)
        s.setAttribute(attr, other ? m.colors[+wire.dataset.arm] : s.dataset.original)
      }
    }
    for (const n of document.querySelectorAll('[data-row]'))
      n.classList.toggle('trace', active && found.edges.includes(+n.dataset.row))
    const stage = document.querySelector('.stage')
    if (stage.scrollWidth > stage.clientWidth) {
      const sel = slot === 'faults' ? '[data-link]' : '[data-slot="' + slot + '"]'
      const target =
        slot === 'faults'
          ? stage.querySelector(
              '[data-view="' +
                (view === 'iso' ? 'I' : 'P') +
                '"] [data-link="' +
                m.edges.findIndex((e) => e.shared) +
                '"]',
            )
          : stage.querySelector('[data-view="' + (view === 'iso' ? 'I' : 'P') + '"] ' + sel)
      const frame = stage.getBoundingClientRect(),
        box = target?.getBoundingClientRect()
      stage.scrollLeft = box
        ? stage.scrollLeft + box.left + box.width / 2 - frame.left - frame.width / 2
        : 0
      stage.scrollTop = box
        ? stage.scrollTop + box.top + box.height / 2 - frame.top - frame.height / 2
        : 0
    }
    if (!active) {
      line('b', 'Pick a drive to trace both paths.')
      line(
        'span',
        m.paths.length +
          ' mapped members · ' +
          m.bad.length +
          ' affected · ' +
          m.common.length +
          ' shared hop' +
          (m.common.length === 1 ? '' : 's') +
          (m.gaps.length ? ' · ' + m.gaps.length + ' unknown' : ''),
      )
      return
    }
    if (!found.paths.length) {
      line(
        'b',
        slot === 'faults'
          ? 'No affected member reported for this controller.'
          : 'No matching path evidence for this selection.',
      )
      return
    }
    const selected = m.survey?.patches.filter((c) => found.edges.includes(c.edge))
    if (selected?.length)
      line(
        'b',
        (m.survey.kind === 'example' ? 'Example tags · ' : 'Cable tags · ') +
          selected.map((c) => c.tag).join(', '),
      )
    if (slot === 'all') {
      line('b', found.paths.length + ' mapped members')
      line(
        'span',
        found.paths.filter((p) => ['fail', 'failed', 'missing'].includes(p.state)).length + ' affected',
      )
      return
    }
    for (const p of found.paths) {
      const c = m.devices.find((n) => n.ref === p.controller)
      const levels = p.hops.map(
        (h) => 'L' + m.devices.find((n) => n.id === m.edges.find((e) => e.ref === h).b).level,
      )
      line(
        'span',
        c.name +
          ' → ' +
          levels.join(' → ') +
          ' → bay ' +
          String(p.slot).padStart(2, '0') +
          ' (local ' +
          (p.local ?? '?') +
          ') · ' +
          p.state.toUpperCase(),
      )
    }
  }
  for (const id of ['top', 'iso'])
    el(id).onclick = () => {
      view = id
      update()
    }
  if (m.core) {
    for (const n of document.querySelectorAll('[data-slot]'))
      n.addEventListener('click', () => {
        slot = n.dataset.slot
        update()
      })
    el('bay').onchange = (e) => {
      slot = e.target.value || 'all'
      update()
    }
    el('arm').onchange = (e) => {
      arm = e.target.value
      update()
    }
    el('reset').onclick = () => {
      slot = arm = 'all'
      update()
    }
    el('faults').onclick = () => {
      slot = 'faults'
      arm = 'all'
      update()
    }
  }
  update()
}
