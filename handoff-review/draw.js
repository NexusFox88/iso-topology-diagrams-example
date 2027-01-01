import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

// Layer on the plan alone. A return trip must not move a desk. Without a
// plan, use first-seen calls. A cycle has no first layer, so break ties by ID.
function places({ nodes, routes }) {
  const planned = routes.filter(r => r.planned);
  const links = planned.length ? planned : routes;
  const column = new Map(nodes.map(id => [id, 0]));
  const pending = new Set(nodes);
  while (pending.size) {
    const ready = [...pending].filter(id => !links.some(r => r.to === id && pending.has(r.from)));
    if (!ready.length) ready.push([...pending].sort()[0]);
    for (const id of ready) {
      pending.delete(id);
      for (const r of links) {
        if (r.from === id && pending.has(r.to))
          column.set(r.to, Math.max(column.get(r.to), column.get(id) + 1));
      }
    }
  }
  const result = new Map();
  const width = Math.max(185, ...nodes.map(id => id.length * 19 + 36));
  for (const id of nodes) {
    const layer = nodes.filter(n => column.get(n) === column.get(id));
    result.set(id, { x: column.get(id) * (width + 166),
                     y: (layer.indexOf(id) - (layer.length - 1) / 2) * 184, width });
  }
  return result;
}

export function project(model, vertical = false) {
  const points = places(model);
  if (vertical) {
    for (const p of points.values()) {
      const { x, y, width } = p;
      p.x = y / 184 * (width + 90);
      p.y = x / (width + 166) * 220;
    }
  }
  const parts = model.nodes.map(id => {
    const { x, y, width } = points.get(id);
    const lead = id === "lead";
    return {
      id, label: id, shape: "rectangle", offset: { wx: x, wy: y, wz: 0 },
      geom: { w: width, d: 84, h: 34 },
      style: {
        palette: { top: lead ? "#23354A" : "#EDF4FC", left: lead ? "#101E2B" : "#ACC4DD", right: lead ? "#192839" : "#BBD4EB" },
        stroke: { color: lead ? "#15283D" : "#849FB9", width: 2 },
        text: { family: "Source Sans Pro", size: 25, weight: "600",
                color: lead ? "#FFFFFF" : "#15283D", orient: "iso" }
      }
    };
  });
  const sides = new Map();
  function end(i, id, side, other) {
    const key = id + ".port-" + side;
    if (!sides.has(key)) sides.set(key, []);
    const items = sides.get(key);
    items.push({ i, other });
    return () => key + "-" + Math.round(100 * (items.findIndex(p => p.i === i) + 1) / (items.length + 1));
  }
  const ports = model.routes.map(({ from, to }, i) => {
    const a = points.get(from), b = points.get(to);
    if (vertical ? a.y !== b.y : a.x === b.x) return [end(i, from, a.y < b.y ? "front" : "back", b.x),
                            end(i, to, a.y < b.y ? "back" : "front", a.x)];
    return [end(i, from, a.x < b.x ? "right" : "left", b.y),
            end(i, to, a.x < b.x ? "left" : "right", a.y)];
  });
  for (const items of sides.values()) items.sort((a, b) => a.other - b.other);
  function routing({ from, to }) {
    const a = points.get(from), b = points.get(to);
    const adjacent = vertical ? Math.abs(a.y - b.y) === 220 : Math.abs(a.x - b.x) === a.width + 166;
    // Pick opposite ends of the gap for the two turns. Otherwise both
    // directions can share a segment when the project is opened in 2.5D.
    if (adjacent && model.routes.some(r => r.from === to && r.to === from)) {
      const rising = (b.x - a.x) * (b.y - a.y) >= 0;
      return { routing: "orthogonal", elbow: rising !== vertical ? "xFirst" : "yFirst" };
    }
    return { routing: "orthogonal2" };
  }
  const connectors = model.routes.map(({ planned, seq }, i) => ({
    from: ports[i][0](), to: ports[i][1](), ...routing(model.routes[i]), arrow: "triangle",
    stroke: planned ? { width: 3, color: seq.length ? "#1262BC" : "#6C7886" }
                    : { width: 3, color: "#BB4B11", dash: "8 6" }
  }));
  const source = {
    canvas: { projection: "top", background: "#FFFFFF", iconMode: "face", aspectRatio: -1, padding: 34 },
    nodes: { scene: { shape: "composite", parts, connectors } }
  };
  return { version: 1, format: "yaml", source: JSON.stringify(source, null, 2), layout_state: { version: 1 } };
}

export function render(model, vertical = false) {
  const tmp = mkdtempSync(join(tmpdir(), "handoff-"));
  try {
    const file = join(tmp, "routes.isotopo.json");
    const editable = JSON.stringify(project(model, vertical), null, 2) + "\n";
    writeFileSync(file, editable);
    execFileSync("isotopo", ["render", "--no-repair", file, tmp], {
      env: { ...process.env, ISOTOPO_TELEMETRY: "0" }, timeout: 30000
    });
    const svg = readFileSync(join(tmp, "topology.svg"), "utf8");
    const ids = [...svg.matchAll(/data-part-id="([^"]+)"/g)].map(m => m[1]);
    const paths = [...svg.matchAll(/<path [^>]*data-connector="(\d+)" data-from="([^"]+)" data-to="([^"]+)"[^>]*>/g)];
    if (ids.length !== model.nodes.length || !model.nodes.every(id => ids.includes(id)) ||
        paths.length !== model.routes.length || new Set(paths.map(m => m[1])).size !== paths.length ||
        paths.some(([path, i, a, b]) => {
          const route = model.routes[Number(i)];
          return route?.from !== a || route.to !== b || !path.includes("marker-end=") ||
            path.includes("stroke-dasharray=") === route.planned;
        })) throw Error("SVG does not match the handoff evidence");
    return { svg, editable };
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}
