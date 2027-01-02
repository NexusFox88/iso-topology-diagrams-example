import React, { useState as S, useEffect as E, useRef as R } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Database,
  ShieldCheck,
  Split,
  ReceiptText,
  PackageCheck,
  Undo2,
  Boxes,
  CreditCard,
  Radio,
  Wallet,
  Calculator,
  GitFork,
  Banknote,
  Braces,
  ChevronRight,
  ChevronLeft,
  ArrowRight,
  ArrowUpRight,
  ZoomIn,
  ZoomOut,
  Maximize,
  Copy,
  Download,
  Play,
  Pause,
  Box,
  Workflow,
  Network,
  FileCode2,
  GitBranch,
  Layers,
  Focus,
  Check,
  SquareTerminal,
  Table2,
  TestTube2,
  PanelLeft,
  ArrowLeft,
  Scan,
  Command,
  Code2,
  CheckCheck,
  MousePointer2,
  RotateCcw,
  ExternalLink,
  GitPullRequest,
  PauseCircle,
} from 'lucide-react'
const o = IS_ORCA,
  db = TABLE
const icons = {
  Database,
  ShieldCheck,
  Split,
  ReceiptText,
  PackageCheck,
  Undo2,
  Boxes,
  CreditCard,
  Radio,
  Wallet,
  Calculator,
  GitFork,
  Banknote,
  Braces,
}
const status = (s) =>
  ({
    needs_you: 'Needs you',
    active: 'Active',
    working: 'Running',
    running: 'Running',
  })[s] || s
const run = ['Delegated', 'API checks', 'Awaiting input', 'Resumed']
const lead = o
  ? db.o2.nodes.find((n) => !db.o2.edges.some((e) => e[1] === n.id)).id
  : null
const initial = { parallel: 'refund', order: 'fork', refund: 'check' }
function save(name, data) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(
    new Blob([data], { type: 'application/octet-stream' }),
  )
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 900)
}
function parse(m, projection) {
  const iso = projection === 'iso',
    raw = m[projection],
    doc = new DOMParser().parseFromString(raw, 'image/svg+xml'),
    root = doc.documentElement
  let box = root.getAttribute('viewBox').split(' ').map(Number)
  const parts = m.nodes.map((n) => {
    const part = doc.querySelector('[data-part-id="' + n.id + '"]'),
      g = part.querySelector('[data-face="top-content"]'),
      r = part.querySelector('rect')
    let mat =
      g?.getAttribute('transform') ||
      'translate(' + r.getAttribute('x') + ' ' + r.getAttribute('y') + ')'
    const trans = part.getAttribute('transform') || ''
    const p = new DOMPoint(n.w / 2, n.d / 2).matrixTransform(
      new DOMMatrix(
        mat
          .replace(/ /g, ',')
          .replace(/translate\((.*)\)/, 'matrix(1,0,0,1,$1)'),
      ),
    )
    if (iso && !o) {
      const top = part.querySelector('[data-face="top"]')
      if (top) {
        const def = part.querySelector('defs')
        def.insertAdjacentHTML(
          'beforeend',
          '<linearGradient id="tile' +
            n.id +
            '" x1="0" y1="0" x2=".9" y2="1"><stop stop-color="' +
            (['fork', 'batch', 'check'].includes(n.id)
              ? '#ffdda1'
              : '#574536') +
            '"/><stop offset="1" stop-color="' +
            (['fork', 'batch', 'check'].includes(n.id)
              ? '#e7a257'
              : '#251e1a') +
            '"/></linearGradient>',
        )
        top.setAttribute('fill', 'url(#tile' + n.id + ')')
      }
    }
    if (g) g.remove()
    else part.querySelectorAll('style,text,g').forEach((t) => t.remove())
    return { ...n, mat, trans, x: p.x, y: p.y, svg: part.innerHTML }
  })
  const routes = Array.from(
    doc.querySelectorAll(iso ? '[data-connector]' : 'path[marker-end]'),
  ).map((p, i) => {
    const [a, b, type] = m.edges[i]
    if (
      iso &&
      (a !== p.getAttribute('data-from') || b !== p.getAttribute('data-to'))
    )
      throw Error('connector')
    return { a, b, type, d: p.getAttribute('d') }
  })
  if (o && iso) {
    const rootPart = parts.find((n) => n.id === lead)
    box[0] += parseFloat(rootPart.trans.slice(10)) - 718.51
    box[1] -= 86
    box[2] = 1925
    box[3] = 959
  }
  if (o && !iso) box = [0, 0, 1138, 1098]
  return { box: box.join(' '), parts, routes }
}
for (const m of Object.values(db))
  m.art = { iso: parse(m, 'iso'), top: parse(m, 'top') }
const L = ({ i: Icon, txt, ...props }) => (
  <button title={txt} aria-label={txt} {...props}>
    <Icon size={17} />
  </button>
)
function Face({ n, index, iso, small, parallel }) {
  const W = n.w,
    H = n.d,
    center = W / 2
  const Icon = o
    ? !n.worker
      ? Command
      : n.id === 'worker-smoke'
        ? TestTube2
        : n.id === 'worker-grid'
          ? Table2
          : Database
    : icons[n.icon]
  const hub = ['batch', 'fork', 'check'].includes(n.id),
    ink = o ? '#244dc6' : hub ? '#392415' : '#ffd6a2'
  return (
    <>
      <g transform={n.mat} fill={ink}>
        <rect
          x="10"
          y="10"
          width={W - 20}
          height={H - 20}
          rx="9"
          stroke={ink}
          strokeWidth="1.5"
          opacity={o ? 0.17 : 0.38}
          fill="none"
        />
        {[
          [19, 19],
          [W - 19, 19],
          [19, H - 19],
          [W - 19, H - 19],
        ].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="3.2" opacity=".58" />
        ))}
        {o && !n.worker && iso ? (
          <ellipse
            cx={center}
            cy={H / 2}
            rx="75"
            ry="63"
            fill="#061b59"
            opacity=".23"
          />
        ) : (
          <>
            <Icon
              x={center - (small ? 39 : 31)}
              y={small ? 43 : 29}
              size={small ? 78 : 62}
              strokeWidth={1.9}
              color={o && !n.worker && !n.ask ? 'white' : ink}
            />
            <text
              opacity={small ? 0 : 1}
              x={center}
              y="132"
              textAnchor="middle"
              fontSize={n.label.length > 10 ? 27 : 30}
              fontWeight="700"
              fill={o && !n.worker && !n.ask ? 'white' : ink}
            >
              {n.label}
            </text>
          </>
        )}
        {!o && (
          <g opacity=".63">
            {Array.from({ length: 6 }, (_, i) => (
              <path
                key={i}
                d={'M 27 ' + (41 + i * 7) + ' h ' + (i % 2 ? 19 : 12)}
                stroke={ink}
                strokeWidth="2"
              />
            ))}
            <text
              x="210"
              y="58"
              textAnchor="end"
              fontSize="17"
              fontFamily="IBM"
            >
              {parallel ? '' : String(index + 1).padStart(2, '0')}
            </text>
          </g>
        )}
      </g>
      {small && !(o && !n.worker && iso) && (
        <text
          className="botlabel"
          x={n.x}
          y={n.y + (iso ? (W + H) / 4 + n.h + 50 : 5 + H / 2 + 30)}
          fontSize={o && iso ? 54 : 38}
          textAnchor="middle"
          fontWeight="700"
          fill="var(--ink)"
        >
          {n.label}
        </text>
      )}
      {iso && (
        <g
          transform={
            'translate(' + n.x + ' ' + (n.y + (W + H) / 4) + ') skewY(30)'
          }
        >
          {Array.from({ length: 6 }, (_, i) => (
            <rect
              key={i}
              x={-102 + i * 11}
              y="12"
              width="5"
              height="16"
              rx="1"
              fill={i === 5 ? '#fff' : o ? '#001244' : '#fac78d'}
              opacity={i === 5 ? 0.9 : 0.34}
            />
          ))}
        </g>
      )}
      {o && iso && !n.worker && (
        <g transform={'translate(' + n.x + ' ' + n.y + ')'}>
          <g
            className="bot"
            strokeWidth="2.5"
            stroke="#203354"
            strokeLinejoin="round"
          >
            <path
              d="M-62 -87L-4 -121Q3 -125 10 -121L72 -85Q78 -82 78 -73V-15Q78 -7 70 -2L10 32Q2 37 -6 32L-65 -2Q-72 -6 -72 -14V-72Q-72 -81 -62 -87Z"
              fill="#fff"
            />
            <path d="M4 -41L77 -81V-12L5 33Z" stroke="none" fill="#afcaee" />
            <path d="M-72 -80L3 -38 77 -81M3 -38V33" fill="none" />
            <g transform="matrix(1 .56 0 1 -63 -66)">
              <rect width="58" height="52" rx="14" fill="#192742" />
              <g
                className="eyes"
                stroke="none"
                fill={n.ask ? '#ffd45f' : '#78eaff'}
              >
                {[13, 36].map((x) => (
                  <rect
                    key={x}
                    x={x}
                    y={n.id === 'b-fe' ? 19 : 14}
                    rx="4.5"
                    width="9"
                    height={n.id === 'b-fe' ? 11 : 21}
                  />
                ))}
              </g>
            </g>
            <g transform="matrix(1 -.56 0 1 15 -29)">
              {Array.from({ length: 4 }, (_, i) => (
                <path
                  key={i}
                  d={'M' + (i * 8 + 12) + ' 12v20'}
                  strokeWidth="4"
                  stroke="#587aa8"
                />
              ))}
            </g>
            <path d="M3 -78V-110" strokeWidth="5" />
            <circle
              cx="3"
              cy="-116"
              r="10"
              fill={n.ask ? '#ffb032' : '#4bedc0'}
            />
          </g>
          <text
            className="botlabel"
            textAnchor="middle"
            y={small ? 194 : 183}
            fontWeight="750"
            fontSize={small ? 54 : 30}
            fill="#192943"
          >
            {n.label}
          </text>
        </g>
      )}
    </>
  )
}
function Route({ e, dim }) {
  const ref = R(null),
    [p, set] = S(null)
  E(() => {
    const r = ref.current,
      d = r.getTotalLength()
    set(r.getPointAtLength(d * 0.52))
  }, [e.d])
  const color = o ? '#356be7' : '#efb16d'
  return (
    <g opacity={dim ? 0.16 : 1} data-edge={e.a + '-' + e.b}>
      <path
        ref={ref}
        d={e.d}
        stroke={color}
        strokeWidth="4"
        fill="none"
        strokeLinecap="round"
        markerEnd="url(#head)"
      />
      {!dim && (
        <path
          className="packet"
          d={e.d}
          fill="none"
          pathLength="100"
          stroke={o ? '#022384' : '#fffbd3'}
          strokeWidth="7"
          strokeDasharray="11 89"
          strokeLinecap="round"
        />
      )}
      {p && e.type && e.type !== 'worker' && (
        <g transform={'translate(' + p.x + ' ' + (p.y - 30) + ')'}>
          <text
            textAnchor="middle"
            className="edgeLabel"
            fontSize="23"
            fill={color}
          >
            {e.type}
          </text>
        </g>
      )}
    </g>
  )
}
function Diagram({
  m,
  view,
  pick,
  sel,
  path,
  zoom,
  setZoom,
  drag,
  setDrag,
  branch,
}) {
  const iso = view === 'iso',
    a = m.art[view],
    start = R(null)
  const [small, resize] = S(window.innerWidth < 660)
  E(() => {
    const sz = () => resize(window.innerWidth < 660)
    window.addEventListener('resize', sz)
    return () => window.removeEventListener('resize', sz)
  }, [])
  E(() => {
    if (view === 'mermaid')
      document
        .querySelectorAll('.mermaid .node')
        .forEach((n) => n.classList.toggle('match', n.id.split('-')[1] === sel))
  }, [view, m, sel])
  const box = a?.box.split(' ').map(Number)
  if (small && box) {
    box[0] -= 48
    box[2] += 96
    box[3] += 80
  }

  return (
    <div
      className="stage"
      onPointerDown={(e) => {
        if (!e.target.closest('[data-id]')) {
          start.current = [e.clientX - drag[0], e.clientY - drag[1]]
          e.currentTarget.setPointerCapture(e.pointerId)
        }
      }}
      onPointerUp={() => (start.current = null)}
      onPointerCancel={() => (start.current = null)}
      onPointerMove={(e) => {
        if (start.current)
          setDrag([e.clientX - start.current[0], e.clientY - start.current[1]])
      }}
    >
      <div
        className="world"
        style={{
          transform:
            'translate(' +
            drag[0] +
            'px,' +
            drag[1] +
            'px) scale(' +
            zoom +
            ')',
        }}
      >
        {view === 'mermaid' ? (
          <div
            className="mermaid"
            onClick={(e) => {
              const id = e.target.closest('.node')?.id.split('-')[1]
              if (id && m.nodes.some((n) => n.id === id)) pick(id)
            }}
            dangerouslySetInnerHTML={{ __html: m.diagram }}
          />
        ) : (
          <svg
            viewBox={box.join(' ')}
            className="scene"
            aria-label={m.title}
            key={view}
          >
            <defs>
              <marker
                id="head"
                markerUnits="userSpaceOnUse"
                markerWidth="21"
                markerHeight="22"
                viewBox="0 0 21 22"
                orient="auto"
                refX="14"
                refY="11"
              >
                <path
                  d="M0 1L21 11L0 21L4 11Z"
                  fill={o ? '#356be7' : '#efb16d'}
                />
              </marker>
            </defs>
            {a.routes.map((e) => (
              <Route
                e={e}
                key={e.b}
                dim={
                  path
                    ? !path.includes(e.b)
                    : branch && e.a === 'check' && branch !== e.b
                }
              />
            ))}
            {a.parts.map((n, i) => (
              <g
                data-id={n.id}
                role="button"
                aria-label={n.label}
                aria-pressed={sel === n.id}
                tabIndex={0}
                key={n.id}
                transform={n.trans}
                onClick={() => pick(n.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    pick(n.id)
                  }
                }}
                className={
                  'part ' +
                  (sel === n.id ? 'chosen ' : '') +
                  ((path && !path.includes(n.id)) ||
                  (branch &&
                    ['send', 'empty'].includes(n.id) &&
                    n.id !== branch)
                    ? 'muted'
                    : '')
                }
              >
                <g className="piece">
                  <rect
                    className="ring"
                    x="-15"
                    y="-15"
                    rx="18"
                    width={n.w + 30}
                    height={n.d + 30}
                    transform={n.mat}
                    stroke={o ? '#2868ef' : '#f4be7d'}
                    strokeWidth="3"
                    fill="none"
                  />
                  <g
                    className="base"
                    dangerouslySetInnerHTML={{ __html: n.svg }}
                  />
                  <Face
                    n={n}
                    index={i}
                    iso={iso}
                    small={small}
                    parallel={m.title === 'Parallel work'}
                  />
                </g>
              </g>
            ))}
          </svg>
        )}
      </div>
    </div>
  )
}
function App() {
  const [key, go] = S(o ? 'o2' : 'parallel'),
    [sel, pick] = S(o ? lead : 'refund'),
    [view, mode] = S('iso'),
    [play, setPlay] = S(false),
    [full, expand] = S(false),
    [highlight, trace] = S(false),
    [zoom, setZoom] = S(1),
    [drag, setDrag] = S([0, 0]),
    [zero, amount] = S(false),
    [notice, msg] = S('')
  const m = db[key],
    node = m.nodes.find((n) => n.id === sel) || m.nodes[0],
    frame = +key[1],
    branch = key === 'refund' ? (zero ? 'empty' : 'send') : null
  const path = [node.id]
  for (let i = 0; i < m.nodes.length; i++) {
    let edge = m.edges.find((e) => e[1] === path[0])
    if (!edge) break
    path.unshift(edge[0])
  }
  const fit = () => {
    setZoom(1)
    setDrag([0, 0])
  }
  function jump(k, id) {
    if (view === 'mermaid') mode('iso')
    go(k)
    pick(id || initial[k] || lead)
    fit()
    setPlay(false)
    trace(false)
  }
  function select(id) {
    pick(id)
    setPlay(false)
    if (o) trace(id !== lead)
    if (key === 'refund' && ['send', 'empty'].includes(id))
      amount(id === 'empty')
  }
  const modes = o ? ['iso', 'top'] : ['iso', 'top', 'mermaid']
  E(() => {
    if (!play) return
    const timer = setTimeout(
      () => {
        if (o) {
          if (frame >= 3) {
            setPlay(false)
            return
          }
          go('o' + (frame + 1))
          pick(lead)
          trace(false)
        } else {
          const ids = m.nodes
            .map((x) => x.id)
            .filter(
              (id) =>
                !branch || !['send', 'empty'].includes(id) || id === branch,
            )
          const next = ids[ids.indexOf(sel) + 1]
          if (next) pick(next)
          else setPlay(false)
        }
      },
      o ? 1850 : 1300,
    )
    return () => clearTimeout(timer)
  }, [play, key, sel, branch])
  E(() => {
    function listen(e) {
      if (e.key === 'Escape') {
        if (full) expand(false)
        else if (o) trace(false)
        else if (key !== 'order') jump(key === 'refund' ? 'parallel' : 'order')
      }
      if (e.key === '0') fit()
    }
    window.addEventListener('keydown', listen)
    return () => window.removeEventListener('keydown', listen)
  })
  async function copy(str) {
    try {
      await navigator.clipboard.writeText(str)
      msg('Copied')
    } catch {
      save(o ? 'session.txt' : 'flow.mmd', str)
      msg('Saved')
    }
    setTimeout(() => msg(''), 1400)
  }
  E(() => {
    const active = document.querySelector('.tick[data-now="true"]')
    if (active)
      active.parentElement.scrollLeft =
        active.offsetLeft -
        active.parentElement.offsetLeft -
        active.parentElement.clientWidth / 2 +
        active.clientWidth / 2
  }, [key, sel])
  const question = m.edges.find(
    ([a, b, kind]) => kind === 'question' && a === node.id,
  )
  const options = o ? run.map((label, i) => ({ id: 'o' + i, label })) : m.nodes
  const index = options.findIndex((n) => n.id === (o ? key : sel))
  const move = (i) => {
    const n = options[(i + options.length) % options.length]
    o ? jump(n.id) : select(n.id)
  }

  const home = () => jump(o ? 'o2' : 'order')
  const desc =
    key === 'order'
      ? 'Order lifecycle'
      : key === 'parallel'
        ? 'Cancel order'
        : 'Parallel work'
  const frameLabel =
    key === 'parallel'
      ? 'Four operations run together.'
      : key === 'refund'
        ? 'Which payments get refunded?'
        : 'What happens on cancellation?'
  const back = () => jump(key === 'refund' ? 'parallel' : 'order')
  const playback = (
    <button
      className="play"
      onClick={() => {
        if (!play) {
          trace(false)
          fit()
          if (o) {
            go('o0')
            pick(lead)
          } else pick(m.nodes[0].id)
        }
        setPlay(!play)
      }}
    >
      {play ? <Pause size={15} /> : <Play size={14} fill="currentColor" />}
      {play ? 'Pause' : o ? 'Replay' : 'Walk through'}
    </button>
  )
  return (
    <div className={(o ? 'orca' : 'ua') + (full ? ' full' : '')}>
      <header>
        <button className="brand" onClick={home}>
          <img
            className="mark"
            alt=""
            src={'data:image/svg+xml;base64,' + BRAND}
          />{' '}
          {o ? 'Orca' : 'Understand Anything'}
        </button>
        <span className="bar" />
        <span className="crumb">{o ? 'web-app' : 'medusajs / medusa'}</span>
        <ChevronRight className="crumb" size={14} />
        {o ? (
          <span>Agent Panorama</span>
        ) : (
          <button onClick={home} className="crumb">
            Orders
          </button>
        )}
        {!o && (
          <>
            <ChevronRight size={14} />
            <button onClick={home}>Cancel order</button>
          </>
        )}
        <span className="space" />
        <button
          className="export"
          onClick={() => save(key + '.isotopo.json', m.project)}
        >
          <Download size={16} /> <span>Save project</span>
        </button>
      </header>
      <main>
        <section>
          <div className="topline">
            <div>
              <div className="eyebrow">
                {o ? (
                  <>
                    <span className="indicator" />
                    Release v2.4 / Snapshot {frame + 1} of 4
                  </>
                ) : key === 'order' ? (
                  <>
                    <GitBranch size={14} />
                    Domain flow
                  </>
                ) : (
                  <button onClick={back}>
                    <ArrowLeft size={15} />
                    {desc}
                  </button>
                )}
              </div>
              <h1>{o ? 'Delegation map' : m.title}</h1>
            </div>
            <div className="modes">
              {modes.map((v) => (
                <button
                  key={v}
                  aria-pressed={view === v}
                  onClick={() => {
                    mode(v)
                    fit()
                  }}
                >
                  {v === 'iso' ? (
                    <Box size={15} />
                  ) : v === 'top' ? (
                    <Workflow size={15} />
                  ) : null}
                  {v === 'iso' ? 'Isometric' : v === 'top' ? 'Plan' : 'Mermaid'}
                </button>
              ))}
            </div>
          </div>
          <Diagram
            key={o ? 'orca' : key}
            {...{
              m,
              view,
              sel,
              pick: select,
              zoom,
              setZoom,
              drag,
              setDrag,
              branch,
            }}
            path={highlight ? path : null}
          />
          <div className="sub">
            {o && highlight ? (
              <span className="trail">
                {path
                  .map((t) => m.nodes.find((n) => n.id === t).label)
                  .join('  →  ')}
              </span>
            ) : o ? (
              <div className="legend">
                <i />
                Bot <i />
                Worker <i />
                Needs you
              </div>
            ) : key === 'refund' ? (
              <button
                className="switch"
                onClick={() => {
                  amount(!zero)
                  select('check')
                }}
              >
                Balance <b>{zero ? '$0.00' : '$48.00'}</b>
                <RotateCcw size={14} />
              </button>
            ) : (
              <span>{frameLabel}</span>
            )}
            <span className="space" />
            <div className="tools">
              <L
                i={ZoomOut}
                txt="Zoom out"
                onClick={() => setZoom(Math.max(0.55, zoom - 0.25))}
              />
              <button onClick={fit} title="Fit to canvas">
                {Math.round(zoom * 100)}%
              </button>
              <L
                i={ZoomIn}
                txt="Zoom in"
                onClick={() => setZoom(Math.min(3, zoom + 0.25))}
              />
              <L
                i={full ? Scan : Maximize}
                txt="Toggle full canvas"
                onClick={() => {
                  expand(!full)
                  fit()
                }}
              />
            </div>
          </div>
          <footer>
            {playback}
            <div className="compact">
              <L
                txt="Previous"
                i={ChevronLeft}
                onClick={() => move(index - 1)}
              />
              <select
                aria-label="Select step"
                value={index}
                onChange={(e) => move(Number(e.target.value))}
              >
                {options.map((n, i) => (
                  <option value={i} key={n.id}>
                    {n.label}
                  </option>
                ))}
              </select>
              <L txt="Next" i={ChevronRight} onClick={() => move(index + 1)} />
            </div>
            {o
              ? run.map((t, i) => (
                  <button
                    className="tick"
                    data-now={i === frame}
                    key={t}
                    onClick={() => jump('o' + i)}
                  >
                    <small>0{i + 1}</small>
                    {t}
                  </button>
                ))
              : m.nodes.map((n, i) => (
                  <button
                    className="tick"
                    data-now={sel === n.id}
                    key={n.id}
                    onClick={() => select(n.id)}
                  >
                    <small>
                      {key === 'parallel' ? (i ? '∥' : '↳') : '0' + (i + 1)}
                    </small>
                    {n.label}
                  </button>
                ))}
          </footer>
        </section>
        <aside>
          {o ? (
            <>
              <div className="asidehead">
                <strong>Team</strong>
                <span className="space" />
                {m.nodes.filter((n) => !n.worker).length} bots
              </div>
              <div className="team">
                {m.nodes
                  .filter((n) => !n.worker)
                  .map((b) => (
                    <React.Fragment key={b.id}>
                      <button
                        aria-pressed={sel === b.id}
                        onClick={() => {
                          select(b.id)
                          fit()
                        }}
                      >
                        <span className="avatar">{b.label[0]}</span>
                        {b.label}
                        <span className="space" />
                        <i className={b.ask ? 'amber' : b.status} />
                      </button>
                      {m.edges
                        .filter(([a, d, t]) => a === b.id && t === 'worker')
                        .map(([, w]) => (
                          <button
                            key={w}
                            className="nested"
                            aria-pressed={sel === w}
                            onClick={() => select(w)}
                          >
                            <GitBranch size={14} />
                            {m.nodes.find((n) => n.id === w).label}
                          </button>
                        ))}
                    </React.Fragment>
                  ))}
              </div>
              <div className="detail" key={sel + key}>
                <div className="eyebrow">
                  <i className={node.ask ? 'amber' : node.status} />
                  {status(node.status)}
                </div>
                <h2>{node.label}</h2>
                <p>{node.ask || node.subject}</p>
                {node.ask && question && (
                  <button
                    className="action"
                    onClick={() => {
                      select(question[1])
                      trace(true)
                    }}
                  >
                    Trace question <ArrowRight size={16} />
                  </button>
                )}
                {path.length > 1 && (
                  <button className="action" onClick={() => trace(!highlight)}>
                    <Focus size={16} />
                    {highlight ? 'Show full team' : 'Focus path'}
                  </button>
                )}
                <dl>
                  {[
                    ['Relation', node.kind],
                    ['Owner', node.owner],
                    ['Engine', node.engine],
                    ['Repository', node.repo],
                    ['Branch', node.branch],
                    ['Item', node.item ? '#' + node.item : null],
                  ].map(([l, t]) =>
                    t ? (
                      <div key={l}>
                        <dt>{l}</dt>
                        <dd>{t}</dd>
                      </div>
                    ) : null,
                  )}
                </dl>
                <button className="copy" onClick={() => copy(node.chat)}>
                  <Copy size={14} />
                  {notice || 'Copy chat ID'}
                </button>
              </div>
              <div className="proof">Agent Panorama · Fixture replay</div>
            </>
          ) : (
            <>
              <div className="asidehead">
                <strong>Step details</strong>
                <span className="space" />
                <button onClick={() => copy(m.mm)}>
                  <Copy size={14} />
                  {notice || 'Copy Mermaid'}
                </button>
              </div>
              <div key={node.id} className="detail">
                <div className="eyebrow">
                  <Code2 size={16} />
                  {key === 'parallel' && node.id !== 'batch'
                    ? 'Parallel branch'
                    : node.child
                      ? 'Subflow'
                      : 'Workflow step'}
                </div>
                <h2>{node.label}</h2>
                <p>{node.summary}</p>
                {node.child && (
                  <button className="action" onClick={() => jump(node.child)}>
                    Explore{' '}
                    {node.child === 'refund' ? 'refund logic' : 'parallel work'}
                    <ArrowRight size={16} />
                  </button>
                )}
                {key === 'refund' && (
                  <div className="amount">
                    <div className="eyebrow">Example balance</div>
                    <div>
                      {[false, true].map((v, i) => (
                        <button
                          key={i}
                          aria-pressed={zero === v}
                          onClick={() => {
                            amount(v)
                            select('check')
                          }}
                        >
                          {i ? '$0.00' : '$48.00'}
                        </button>
                      ))}
                    </div>
                    <span>
                      {zero
                        ? 'Skip the refund call'
                        : 'Run the refund workflow'}
                    </span>
                  </div>
                )}
                <div className="source">
                  <a target="_blank" rel="noreferrer" href={node.url}>
                    <FileCode2 size={15} />
                    {node.filePath.split('/').pop()}
                    <ArrowUpRight size={15} />
                  </a>
                  <div className="listing">
                    {node.code.map((line, i) => (
                      <div className={i === 2 ? 'line' : ''} key={i}>
                        <small>{node.focus + i - 2}</small>
                        <code>
                          {line.trim().replaceAll('.', '\u200b.') || ' '}
                        </code>
                      </div>
                    ))}
                  </div>
                </div>
                <a
                  className="jump"
                  href={node.url}
                  target="_blank"
                  rel="noreferrer"
                >
                  View lines {node.lineRange.join('–')}{' '}
                  <ExternalLink size={14} />
                </a>
              </div>
              <div className="proof">
                Medusa · {node.url.split('/blob/')[1].slice(0, 8)}
              </div>
            </>
          )}
        </aside>
      </main>
    </div>
  )
}
createRoot(document.querySelector('#app')).render(<App />)
