import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { lstatSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

// Only execute the verified Office preview. Never run a program from a vault.
const builds = {
  'darwin-arm64': '69a473e2c49c0efdeebaa15e03b59b007aee26eb1b624a78a84b55cfd05f21cd',
  'linux-x64': '850486454cdd80c18b38423e24b2819cec39c62011637a1e71cb09a5aaddaa66',
  'win32-x64': '583a7ef7018bdb77d4cf31c849dfe8549569a54543f2ba483777f8d3db2d0909',
}
const known = {
  d6cb125466794342858fa0d2baec22765f1a4d174690f03725be642cf3fa890c: 'Original A08',
  '0fe6e0025ef378d479af63bb81d6fe618ae470d3b77ff2843eddd5bbbfa111bf': 'Approved B08',
}
const hash = bytes => createHash('sha256').update(bytes).digest('hex')
const launcher = fileURLToPath(new URL('./node_modules/@nexusfox88/iso-topology/bin/isotopo.cjs', import.meta.url))

function compare(folder, name = 'office.isotopo.json') {
  if (!folder || process.argv.length > 4 || !/^office(?:-draft(?:-\d+)?)?\.isotopo\.json$/.test(name)) {
    throw Error('Usage: node check.mjs "path/to/Office C17" [office-draft.isotopo.json]')
  }
  const platform = process.platform + '-' + process.arch
  const kit = resolve(folder)
  const preview = join(kit, 'bin', process.platform === 'win32' ? 'isotopo.exe' : 'isotopo')
  if (!builds[platform] || !lstatSync(preview).isFile() || hash(readFileSync(preview)) !== builds[platform]) {
    throw Error('Expected the unmodified office-c17-preview.1 binary for ' + platform)
  }

  const file = join(kit, 'Office', 'Network', name)
  const info = lstatSync(file)
  if (!info.isFile() || info.size > 2 * 1024 * 1024) throw Error('Choose a regular C17 project under 2 MiB.')
  const original = readFileSync(file)
  const project = JSON.parse(original)
  if (project.version !== 1 || project.format !== 'yaml' || typeof project.source !== 'string') {
    throw Error('Expected a version 1 YAML project. Keep the file and reopen it in its original editor.')
  }

  const temp = mkdtempSync(join(tmpdir(), 'reopen-c17-'))
  try {
    const copy = join(temp, 'office.isotopo.json')
    writeFileSync(copy, original)
    const run = (cmd, ...args) => execFileSync(cmd, args, { cwd: temp, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] })
    if (run(process.execPath, launcher, 'version').trim() !== 'isotopo 0.29.1') throw Error('Run npm ci in the reopen folder.')
    const results = []
    for (const view of ['top', 'iso']) {
      const render = (dir, ...program) => {
        run(...program, 'render', '--projection', view, copy, dir)
        if (!readFileSync(copy).equals(original)) throw Error('A renderer changed the working copy.')
        return hash(readFileSync(join(temp, dir, 'topology.svg')))
      }
      const stable = render(view + '-stable', process.execPath, launcher)
      const candidate = render(view + '-preview', preview)
      if (candidate !== stable) throw Error(view + ' outputs differ. Keep both versions for review.')
      results.push(view + ' matches: ' + stable)
    }
    if (!readFileSync(file).equals(original)) throw Error('Project changed during comparison. Run again.')
    console.log(known[hash(original)] ?? 'Custom snapshot. Check both endpoints and the cable label separately.')
    console.log(results.join('\n'))
    console.log('Stable and preview SVGs match. Source unchanged.')
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
}

try {
  compare(...process.argv.slice(2))
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
