// A build step for trusted, self-contained adapter projects. No server required.
import { execFile } from 'node:child_process'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'

const run = promisify(execFile)

export async function renderViews(input, {binary = 'isotopo'} = {}) {
  const dir = await mkdtemp(join(tmpdir(), 'iso-views-'))
  try {
    const snapshot = await readFile(input, 'utf8')
    const project = JSON.parse(snapshot)
    const file = join(dir, 'input.isotopo.json')
    await writeFile(file, snapshot)
    const views = {}
    for (const name of ['top', 'iso']) {
      const out = join(dir, name)
      await run(binary, ['render', '--projection', name, file, out], {cwd: dir, timeout: 30000})
      views[name] = await readFile(join(out, 'topology.svg'), 'utf8')
    }
    const model = JSON.parse(await readFile(join(dir, 'top', 'topology.json'), 'utf8'))
    const parts = model.nodes.scene?.parts
    if (!parts?.length || Object.keys(model.nodes).length !== 1)
      throw new Error('Expected one scene from the Quarkus or EventCatalog adapter')
    const nodes = parts.map(({id, label}) => ({id, label: label || id}))
    // These are renderer-owned attributes. Compare directed edges including duplicates.
    const ids = nodes.map(node => node.id).sort()
    if (new Set(ids).size !== ids.length || ids.some(id => !/^[a-zA-Z0-9_-]+$/.test(id)))
      throw new Error('Expected unique adapter IDs')
    function signature(svg) {
      const seen = [...svg.matchAll(/ data-part-id="([^"]+)"/g)].map(m => m[1]).sort()
      if (JSON.stringify(seen) !== JSON.stringify(ids)) throw new Error('Inconsistent node IDs')
      const edges = [...svg.matchAll(/ data-from="([^"]+)" data-to="([^"]+)"/g)].map(m => m.slice(1))
      if (edges.length !== (svg.match(/ data-from=/g) || []).length ||
          edges.some(pair => pair.some(id => !ids.includes(id))))
        throw new Error('Unresolved endpoint')
      return edges.sort()
    }
    const connections = signature(views.top)
    if (JSON.stringify(connections) !== JSON.stringify(signature(views.iso))) throw new Error('Inconsistent connections')
    return {project, nodes, connections, ...views}
  } finally {
    await rm(dir, {recursive:true, force:true})
  }
}

if (import.meta.main) {
  const [file, output] = process.argv.slice(2)
  if (!file || !output) throw new Error('Usage: node render.mjs project.isotopo.json bundle.json')
  const bundle = await renderViews(file)
  await writeFile(output, JSON.stringify(bundle), {flag:'wx'})
}
