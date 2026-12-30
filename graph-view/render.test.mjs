import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {renderViews} from './render.mjs'

for (const [file, count, edges] of [
  ['network-events/focused/payment/diagram.isotopo.json',3,2],
  ['quarkus-arch/demo/architecture.isotopo.json',7,6]
]) {
  test(file, async () => {
    const input = new URL('../' + file, import.meta.url)
    const original = JSON.parse(await readFile(input, 'utf8'))
    const result = await renderViews(input)
    assert.deepEqual(result.project, original)
    assert.equal(result.nodes.length, count)
    for (const projection of ['iso','top']) {
      const svg = result[projection]
      assert.equal((svg.match(/ data-from=/g) || []).length, edges)
      for (const {id} of result.nodes) assert.ok(svg.includes('data-part-id="' + id + '"'))
    }
    assert.equal(result.connections.length, edges)
    assert.notEqual(result.iso, result.top)
    assert.deepEqual(JSON.parse(await readFile(input, 'utf8')), original)
  })
}
test('renderer failure rejects the entire build', async () => {
  await assert.rejects(renderViews(new URL('../quarkus-arch/demo/architecture.isotopo.json',import.meta.url),
    {binary:'nonexistent-renderer-for-test'}), {code:'ENOENT'})
})
