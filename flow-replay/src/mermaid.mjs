import fs from 'node:fs'
import { launch } from './browser.mjs'
const models = JSON.parse(fs.readFileSync('.build/data.json'))
const browser = await launch()
const page = await browser.newPage()
await page.addScriptTag({ path: 'node_modules/mermaid/dist/mermaid.min.js' })
for (const k of ['parallel', 'order', 'refund']) {
  const m = models[k]
  m.mm =
    'flowchart ' +
    (k === 'parallel' ? 'TB' : 'LR') +
    '\n' +
    m.nodes.map((n) => '  ' + n.id + '["' + n.label + '"]').join('\n') +
    '\n' +
    m.edges
      .map(
        ([a, b, t]) => '  ' + a + ' -->' + (t ? '|' + t + '|' : '') + ' ' + b,
      )
      .join('\n')
  m.diagram = await page.evaluate(
    async ({ mm, k }) => {
      mermaid.initialize({
        startOnLoad: false,
        securityLevel: 'strict',
        deterministicIds: true,
        deterministicIDSeed: k,
        theme: 'base',
        themeVariables: {
          fontFamily: 'sans-serif',
          fontSize: '17px',
          primaryColor: '#2d251f',
          primaryBorderColor: '#ad8257',
          primaryTextColor: '#ffdfb6',
          lineColor: '#d9ad74',
          edgeLabelBackground: '#111111',
        },
        flowchart: { htmlLabels: false, nodeSpacing: 25, rankSpacing: 45 },
      })
      return (await mermaid.render('mm' + k, mm)).svg
    },
    { mm: m.mm, k },
  )
  fs.writeFileSync('understand-anything/' + k + '.mmd', m.mm)
}
await browser.close()
fs.writeFileSync('.build/display.json', JSON.stringify(models))
