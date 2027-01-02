import { build } from 'esbuild'
import fs from 'node:fs'
const models = JSON.parse(fs.readFileSync('.build/display.json'))
const fonts = [
  ['Plex', '-variable/ibm-plex-sans/files/ibm-plex-sans-latin-wght-normal'],
  ['Manrope', '-variable/manrope/files/manrope-latin-wght-normal'],
  ['IBM', '/ibm-plex-mono/files/ibm-plex-mono-latin-500-normal'],
]
  .map(
    ([name, path]) =>
      '@font-face{font-family:' +
      name +
      ';font-weight:100 900;src:url(data:font/woff2;base64,' +
      fs
        .readFileSync('node_modules/@fontsource' + path + '.woff2')
        .toString('base64') +
      ')}',
  )
  .join('')
for (const o of [false, true]) {
  const brand = fs
    .readFileSync(
      o ? 'agent-panorama/brand.svg' : 'understand-anything/brand.svg',
    )
    .toString('base64')
  const bundle = await build({
    entryPoints: ['src/app.jsx'],
    bundle: true,
    write: false,
    format: 'iife',
    minify: true,
    define: {
      BRAND: JSON.stringify(brand),
      IS_ORCA: JSON.stringify(o),
      TABLE: JSON.stringify(
        Object.fromEntries(
          Object.entries(models).filter(([k]) => /^o[0-3]$/.test(k) === o),
        ),
      ),
    },
  })
  const title = o
    ? 'Orca · Delegation map'
    : 'Understand Anything · Cancel order'
  fs.writeFileSync(
    (o ? 'agent-panorama/orca' : 'understand-anything/understand') + '.html',
    '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' +
      title +
      '</title><style>' +
      fonts +
      fs.readFileSync('src/ui.css', 'utf8') +
      '</style><body><div id="app"></div><script>' +
      bundle.outputFiles[0].text.replace(/<\/script/gi, '<\\/script') +
      '</script><template id="third-party-notices"><pre>' +
      fs
        .readFileSync('THIRD_PARTY.txt', 'utf8')
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;') +
      '</pre></template></body></html>',
  )
}
