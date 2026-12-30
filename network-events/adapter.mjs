import sdk from "@eventcatalog/sdk";
import { createHash } from "node:crypto";
import { writeFile, mkdir, rename, rm, mkdtemp, stat } from "node:fs/promises";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { execFileSync } from "node:child_process";
import semver from "semver";
const root = dirname(fileURLToPath(import.meta.url));
export async function readCatalog(path, { allowMissing = false } = {}) {
  const api = sdk(resolve(path));
  const services = await api.getServices({ latestOnly: true }),
    events = await api.getEvents({ latestOnly: false });
  const nodes = new Map(),
    edges = [],
    seen = new Set(),
    omitted = [];
  const enabled = (r) => r.visualiser !== false;
  const key = (kind, id) =>
    kind + "_" + createHash("sha256").update(id).digest("hex").slice(0, 14);
  const put = (item, kind) => {
    if (!item.id || !item.name || !item.version)
      throw Error("Incomplete " + kind + " metadata");
    let id = key(kind, item.id + (kind === "event" ? "@" + item.version : ""));
    if (nodes.has(id) && kind === "service")
      throw Error("Duplicate service " + item.id);
    nodes.set(id, {
      id,
      kind,
      resource: item.id,
      name: item.name,
      version: item.version,
    });
    return id;
  };
  for (const service of services
    .filter(enabled)
    .sort((a, b) => a.id.localeCompare(b.id))) {
    const s = put(service, "service");
    for (const dir of ["sends", "receives"]) {
      for (const ref of service[dir] ?? []) {
        const versions = events.filter((e) => e.id === ref.id);
        const matches = versions.filter(
          (e) =>
            !ref.version ||
            ref.version === "latest" ||
            e.version === ref.version ||
            semver.satisfies(e.version, ref.version),
        );
        if (!matches.length) {
          const message =
            "Missing or unsupported event " +
            ref.id +
            "@" +
            (ref.version || "latest") +
            " in " +
            service.id;
          if (!allowMissing) throw Error(message);
          omitted.push(message);
          continue;
        }
        if (matches.length > 1 && matches.some((e) => !semver.valid(e.version)))
          throw Error("Use exact event versions for " + ref.id);
        const e =
          matches.length === 1
            ? matches[0]
            : matches.sort((a, b) => semver.rcompare(a.version, b.version))[0];
        if (matches.filter((x) => e.version === x.version).length !== 1)
          throw Error("Ambiguous event " + e.id);
        if (!enabled(e)) {
          omitted.push("Hidden event relationship");
          continue;
        }
        const t = put(e, "event");
        const [from, to] = dir === "sends" ? [s, t] : [t, s];
        if (seen.has(from + "/" + to))
          throw Error("Repeated edge. Expand channel-specific links first.");
        seen.add(from + "/" + to);
        edges.push({ from, to, kind: dir });
      }
    }
  }
  if (!nodes.size) throw Error("No visible services found.");
  return { nodes: [...nodes.values()], edges, omitted };
}
export function neighborhood(g, resource, depth) {
  const m = /^(services|events)\/([^@]+)(?:@([^@]+))?$/.exec(resource);
  if (!m)
    throw Error("Expected services/ID or events/ID with an optional @version");
  const choices = g.nodes.filter(
    (n) =>
      n.kind + "s" === m[1] &&
      n.resource === m[2] &&
      (!m[3] || n.version === m[3]),
  );
  if (!choices.length) throw Error("No visible match for " + resource);
  if (choices.length > 1 && choices.some((n) => !semver.valid(n.version)))
    throw Error("Select an exact version");
  const pivot = choices.sort((a, b) =>
    semver.rcompare(a.version, b.version),
  )[0];
  const keep = new Set([pivot.id]);
  for (let i = 0; i < depth; i++) {
    const prev = new Set(keep);
    for (const { from, to } of g.edges) {
      if (prev.has(from)) keep.add(to);
      if (prev.has(to)) keep.add(from);
    }
  }
  return {
    ...g,
    focus: pivot.id,
    depth,
    nodes: g.nodes.filter((n) => keep.has(n.id)),
    edges: g.edges.filter((e) => keep.has(e.from) && keep.has(e.to)),
  };
}
export function toMermaid(graph) {
  const lines = ["flowchart LR"];
  for (const { id, name, version } of graph.nodes) {
    const label = Array.from(name + " v" + version, (ch) =>
      /[\p{L}\p{N} ._-]/u.test(ch) ? ch : "#" + ch.codePointAt(0) + ";",
    ).join("");
    lines.push("    " + id + '["' + label + '"]');
  }
  for (const { from, to } of graph.edges)
    lines.push("    " + from + " --> " + to);
  return lines.join("\n") + "\n";
}
async function run() {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: {
      "allow-missing": { type: "boolean" },
      png: { type: "boolean" },
      stdout: { type: "boolean" },
      resource: { type: "string" },
      depth: { type: "string" },
    },
  });
  const [input, out] = positionals;
  if (
    positionals.length !== (values.stdout ? 1 : 2) ||
    (values.stdout && values.png)
  )
    throw Error(
      "Usage: node adapter.mjs CATALOG (NEW_DIRECTORY | --stdout) [--resource services/ID --depth 2] [--png] [--allow-missing]",
    );
  if (
    values.depth !== undefined &&
    (!values.resource || !/^[1-8]$/.test(values.depth))
  )
    throw Error("Use --depth 1..8 with --resource");
  if (out && (await stat(out).catch(() => null)))
    throw Error("Choose a new output folder");
  const graph = await readCatalog(input, {
    allowMissing: values["allow-missing"],
  });
  const g = values.resource
    ? neighborhood(graph, values.resource, Number(values.depth || 2))
    : graph;
  for (const msg of g.omitted) console.warn(msg);
  if (g.nodes.length > 50 || g.edges.length > 120)
    throw Error("Select a smaller catalog (50 nodes / 120 relations maximum)");
  if (values.stdout) {
    process.stdout.write(toMermaid(g));
    return;
  }
  await mkdir(dirname(resolve(out)), { recursive: true });
  const tmp = await mkdtemp(join(dirname(resolve(out)), ".eventmap-"));
  try {
    await writeFile(join(tmp, "graph.json"), JSON.stringify(g, null, 2) + "\n");
    await writeFile(join(tmp, "events.mmd"), toMermaid(g));
    execFileSync(
      "python3",
      [join(root, "export_catalog.py"), tmp, ...(values.png ? ["--png"] : [])],
      { stdio: "inherit" },
    );
    await rename(tmp, out);
  } finally {
    await rm(tmp, { recursive: true, force: true });
  }
}
if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
)
  await run();
