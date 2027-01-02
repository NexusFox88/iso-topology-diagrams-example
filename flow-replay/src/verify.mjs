import { pathToFileURL } from 'node:url'
import { launch } from './browser.mjs'
import { createNativeEngine } from '@nexusfox88/iso-topology-sdk/node'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const read = (f) => fs.readFileSync(f, 'utf8'),
  models = JSON.parse(read('.build/data.json'))
const engine = await createNativeEngine({ binary: process.env.CLI })
for (const [k, m] of Object.entries(models)) {
  const doc = engine.open(
    read(
      (/^o[0-3]$/.test(k) ? 'agent-panorama/' : 'understand-anything/') +
        k +
        '.isotopo.json',
    ),
  )
  for (const projection of ['iso', 'top']) {
    const { svg, issues } = await engine.render(doc, { projection })
    assert.equal(issues?.length || 0, 0)
    assert.ok(
      svg === read('.build/' + k + '-' + projection + '.svg'),
      k + projection,
    )
    if (projection === 'iso')
      assert.deepEqual(
        Array.from(
          svg.matchAll(/data-from="([^"]+)" data-to="([^"]+)"/g),
          (m) => [m[1], m[2]],
        ),
        m.edges.map((e) => e.slice(0, 2)),
      )
  }
}
engine.dispose()
console.log('Reopened 7 editable projects / 14 SDK renders identical')
const b = await launch()
try {
  for (const name of ['understand', 'orca']) {
    for (const width of [1440, 1024, 390]) {
      const context = await b.newContext({
        viewport: { width, height: width === 1440 ? 900 : 844 },
        offline: true,
        reducedMotion: 'reduce',
      })
      const p = await context.newPage(),
        errors = []
      p.setDefaultTimeout(3000)
      p.on('pageerror', (e) => errors.push(e.message))
      p.on('request', (r) => {
        if (r.url().startsWith('http')) errors.push('external request')
      })
      await p.goto(
        pathToFileURL(
          (name === 'orca' ? 'agent-panorama/' : 'understand-anything/') +
            name +
            '.html',
        ).href,
      )
      await p.waitForSelector('[data-id]')
      const check = async () => {
        assert.ok(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= window.innerWidth,
          ),
        )
        const clipped = await p.evaluate(() => {
          const b = document.querySelector('.stage').getBoundingClientRect()
          return Array.from(document.querySelectorAll('.piece'))
            .filter((el) => {
              const r = el.getBoundingClientRect()
              return (
                r.left < b.left - 3 ||
                r.right > b.right + 3 ||
                r.top < b.top - 3 ||
                r.bottom > b.bottom + 3
              )
            })
            .map((el) => el.parentElement.dataset.id)
        })
        assert.deepEqual(clipped, [], name + width + clipped)
      }
      await check()
      const get = async (k) => {
        const dl = p.waitForEvent('download')
        await p.locator('.export').click()
        const f = await dl
        assert.equal(read(await f.path()), models[k].project)
      }
      const ua = name === 'understand'
      await get(ua ? 'parallel' : 'o2')
      const selected = () =>
        p.locator('[data-id][aria-pressed=true]').getAttribute('data-id')
      await p
        .locator('[data-id=' + (ua ? 'emit' : 'worker-smoke') + ']')
        .click()
      for (const view of ['Plan', 'Isometric']) {
        await p.getByText(view, { exact: true }).click()
        await check()
        assert.equal(await selected(), ua ? 'emit' : 'worker-smoke')
      }
      if (ua) {
        await p.locator('[data-id=refund]').click()
        await p.locator('.action').click()
        await check()
        await p.locator('.amount button:nth-child(2)').click()
        assert.equal(await p.locator('[data-id=send].muted').count(), 1)
        await p.getByText('Mermaid', { exact: true }).click()
        assert.equal(await p.locator('.mermaid .node').count(), 5)
        await p.getByText('Isometric', { exact: true }).click()
        await p.keyboard.press('Escape')
        await p.keyboard.press('Escape')
        await check()
        assert.equal(await selected(), 'fork')
      } else {
        assert.equal(await p.locator('.muted').count(), 3)
        await p.locator('.action').click()
        assert.equal(await p.locator('.muted').count(), 0)
      }
      await p.getByTitle('Zoom in').click()
      await p.keyboard.press('0')
      await p.getByTitle('Toggle full canvas').click()
      await p.keyboard.press('Escape')
      await check()
      assert.deepEqual(errors, [])
      console.log('PASS ' + name, width)
      await context.close()
    }
  }
} finally {
  await b.close()
}
