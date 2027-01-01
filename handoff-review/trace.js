import { isValidAgentId, parseLog } from "mas-office";

// Keep the plan as it was when the selected run opened. Reducer snapshots at
// the end of a run include agents that only appeared during execution.
export function trace(text, start) {
  const lines = text.split("\n").filter(line => /[^ \t\r]/.test(line));
  if (lines.length > 50000) throw Error("Report limit: 50,000 events");
  const events = parseLog(lines);
  if (events.length !== lines.length) throw Error("Incomplete log: invalid event or duplicate sequence");
  const runs = events.filter(e => e.type === "run.started");
  if (!runs.length) throw Error("No run.started event");
  if (start === undefined && runs.length > 1)
    throw Error("Choose a run by opening sequence: " + runs.map(e => e.seq).join(", "));
  const open = start === undefined ? runs[0] : runs.find(e => e.seq === start);
  if (!open) throw Error("Unknown opening sequence");
  const at = events.indexOf(open);
  const next = events.findIndex((e, i) => i > at && e.type === "run.started");
  const run = events.slice(at, next < 0 ? undefined : next);
  if (run.some(e => e.runId != null && e.runId !== open.runId))
    throw Error("Overlapping run IDs, cannot attribute events");

  // Only the most recent explicit plan defines roles. Auto-registered agents
  // must never acquire fabricated routes from reducer defaults.
  const plan = events.slice(0, at + 1).reverse().find(e =>
    e.type === "run.started" && e.data?.structure != null)?.data.structure;
  if (plan != null && (!Array.isArray(plan.roles) || (plan.lead?.id ?? "lead") !== "lead"))
    throw Error("Unsupported team structure");

  const ids = new Set(plan ? ["lead"] : []);
  const edges = new Map();
  function include(id) {
    if (!isValidAgentId(id)) throw Error("Invalid agent ID");
    ids.add(id);
  }
  function link(from, to, seq) {
    if (from === to) throw Error("Cannot display self-handoffs");
    const key = from + "/" + to;
    if (!edges.has(key)) edges.set(key, { from, to, planned: false, seq: [] });
    const route = edges.get(key);
    if (seq === undefined) route.planned = true;
    else route.seq.push(seq);
  }
  const roles = plan?.roles ?? [];
  for (const role of roles) {
    if (ids.has(role?.id)) throw Error("Duplicate role");
    include(role?.id);
  }
  for (const role of roles) {
    if (role.handsTo == null) continue;
    if (!ids.has(role.handsTo)) throw Error("Unknown planned target");
    link(role.id, role.handsTo);
  }
  for (const event of run) {
    if (event.type !== "handoff") continue;
    const from = typeof event.agentId === "string" && event.agentId ? event.agentId : "lead";
    const to = event.data.to;
    include(from);
    include(to);
    link(from, to, event.seq);
  }
  const routes = [...edges.values()];
  if (!routes.length) throw Error("No explicit routes or handoff events");
  if (ids.size > 24 || routes.length > 48) throw Error("Report limit: 24 agents and 48 routes");
  return { start: open.seq, end: run.at(-1).seq, nodes: [...ids], routes };
}
