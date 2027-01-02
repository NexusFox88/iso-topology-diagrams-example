// No filesystem, diagram engine, host RPC or framework imports.
export function flowDetail(graph, logic, flowId) {
  if (!logic?.revision || graph.project.gitCommitHash !== logic.revision)
    return null
  const flow = graph.nodes.find((n) => n.type === 'flow' && n.id === flowId)
  const steps = graph.edges
    .filter((e) => e.type === 'flow_step' && e.source === flowId)
    .sort((a, b) => a.weight - b.weight)
  const edges = logic.layers?.[flowId.slice('flow:'.length)]
  if (!flow || !steps.length || !Array.isArray(edges) || !edges.length)
    return null
  const ids = new Set(),
    nodes = []
  for (const { target } of steps) {
    const node = graph.nodes.find((n) => n.id === target && n.type === 'step')
    const detail = logic.detail?.[target]
    if (
      !node ||
      !detail ||
      ids.has(detail.id) ||
      !node.filePath ||
      !node.lineRange
    )
      return null
    ids.add(detail.id)
    nodes.push({
      ...node,
      ...detail,
      ref: target,
      label: node.name,
      url:
        'https://github.com/medusajs/medusa/blob/' +
        logic.revision +
        '/' +
        node.filePath +
        '#L' +
        node.lineRange.join('-L'),
    })
  }
  // Membership weights alone never establish that step A calls step B.
  if (edges.some(([a, b]) => !ids.has(a) || !ids.has(b))) return null
  return { nodes, edges, title: flow.name }
}

// Accept the public, minimized subset of PanoramaSnapshot used in this example.
// Omit unresolved relationships. Never infer delegation from names or timestamps.
export function readDelegations({ bots }) {
  const byId = new Map(bots.map((b) => [b.id, b]))
  if (byId.size !== bots.length) throw Error('Duplicate bot ID')
  const nodes = [],
    edges = [],
    seen = new Map()
  for (const b of bots) {
    const rel = b.delegation
    const source =
      rel?.active &&
      rel.parentBotId !== b.id &&
      byId.get(rel.parentBotId)?.chats.find((c) => c.id === rel.parentChatId)
    const target = source && b.chats.find((c) => c.id === rel.targetChatId)
    const linked =
      target && ['question', 'handoff', 'item_wait'].includes(rel.kind)
    const chat = linked ? target : b.chats.find((c) => !c.home) || b.chats[0]
    if (!chat) throw Error('No chat for ' + b.id)
    nodes.push({
      id: b.id,
      label: b.name.replace(/ Bot$/, ''),
      engine: b.engine,
      status: chat.status,
      chat: chat.id,
      subject: (linked && rel.subject) || chat.cleanTitle,
      ask: chat.status === 'needs_you' ? chat.askText : null,
      item: chat.itemId,
      kind: linked ? rel.kind : 'Lead',
      worker: false,
    })
    if (linked) edges.push([rel.parentBotId, b.id, rel.kind])
    for (const c of b.chats)
      for (const worker of c.workers) {
        const id = worker.dispatchId || worker.id
        if (chat.id !== c.id)
          throw Error('Worker belongs to another chat on this bot')
        if (!id || byId.has(id)) throw Error('Invalid worker ID')
        if (seen.has(id)) {
          if (seen.get(id) !== c) throw Error('Conflicting worker ownership')
          continue
        }
        seen.set(id, c)
        nodes.push({
          id,
          label: worker.title,
          worker: true,
          chat: c.id,
          owner: b.name,
          repo: worker.repoName,
          branch: worker.branch,
          status: worker.status,
          kind: 'Worker',
          subject: (linked && chat.id === c.id && rel.subject) || c.cleanTitle,
        })
        edges.push([b.id, id, 'worker'])
      }
  }
  // One visible chat per bot in this view. A different source chat would fabricate a path.
  for (const [a, b, kind] of edges) {
    if (
      kind !== 'worker' &&
      nodes.find((n) => n.id === a).chat !== byId.get(b).delegation.parentChatId
    )
      throw Error('Delegation starts in another chat on this bot')
  }
  const parents = new Map(edges.map(([a, b]) => [b, a]))
  for (const node of nodes) {
    const trail = new Set()
    for (let id = node.id; parents.has(id); id = parents.get(id)) {
      if (trail.has(id)) throw Error('Cyclic delegation')
      trail.add(id)
    }
  }
  return { nodes, edges }
}
