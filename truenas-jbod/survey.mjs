// A patch record is operator input, never inferred from a SAS wide port.
export function attachSurvey(m, survey) {
  if (!['example', 'operator'].includes(survey.kind) || !Array.isArray(survey.cables))
    throw Error('Invalid survey')
  const used = new Set(),
    patches = []
  for (const { hop, tag, from, to, pairs } of survey.cables) {
    const e = m.edges.find((e) => e.type === 'hop' && e.ref === hop)
    const ok = (x) => typeof x === 'string' && x.trim() === x && x.length > 0 && x.length <= 72
    if (
      !e ||
      !ok(tag) ||
      tag.length > 10 ||
      !ok(from) ||
      !ok(to) ||
      !Array.isArray(pairs) ||
      !pairs.length
    )
      throw Error('Invalid patch record')
    for (const key of ['tag ' + tag, 'socket ' + from, 'socket ' + to]) {
      if (used.has(key)) throw Error('Duplicate cable tag or socket')
      used.add(key)
    }
    for (const pair of pairs) {
      if (
        !Array.isArray(pair) ||
        pair.length !== 2 ||
        !e.lanes?.pairs.some(([s, t]) => pair[0] === s && pair[1] === t)
      )
        throw Error('Survey does not match reciprocal PHY evidence')
      const key = hop + ' ' + pair.join('-')
      if (used.has(key)) throw Error('Overlapping PHY claims')
      used.add(key)
    }
    patches.push({ edge: m.edges.indexOf(e), tag, from, to, pairs })
  }
  return { ...m, survey: { kind: survey.kind, patches } }
}
