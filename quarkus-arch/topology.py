"""Map a Quarkus ArchitectureModel snapshot to one editable scene."""

import json
from collections import defaultdict, deque
from hashlib import sha256


def clean(value, field):
    if not isinstance(value, str) or not value.strip() or len(value) > 2048:
        raise ValueError(f"Invalid {field}")
    return value


def title(text):
    text = " ".join(text.split())
    return text[:18] + "…" if len(text) > 19 else text


def identity(value):
    return "n" + sha256(value.encode()).hexdigest()[:16]


def project_graph(doc):
    """Allowlist fields. Raw config and class details are deliberately not exported."""
    if not isinstance(doc, dict) or not all(
        isinstance(doc.get(k), list) for k in ("nodes", "edges")
    ):
        raise ValueError(
            "Expected an ArchitectureModel object with nodes and edges arrays"
        )
    name = clean(doc.get("application"), "application")
    if not 1 <= len(doc["nodes"]) <= 80 or len(doc["edges"]) > 240:
        raise ValueError("Use a component slice of 1–80 nodes and at most 240 edges")
    if any(not isinstance(x, dict) for x in doc["nodes"] + doc["edges"]):
        raise ValueError("Expected node and edge objects")
    nodes = {}
    for node in doc["nodes"]:
        raw = clean(node.get("id"), "node.id")
        if raw in nodes:
            raise ValueError("Duplicate node ID")
        nodes[raw] = dict(
            id=identity(raw),
            name=clean(node.get("name"), "node.name"),
            kind=clean(node.get("kind"), "node.kind"),
            layer=clean(node.get("layer"), "node.layer"),
            service=node.get("devService") is True,
        )
    edges = []
    for edge in doc["edges"]:
        src, dst = (clean(edge.get(k), k) for k in ("source", "target"))
        if src == "app" and src not in nodes:
            nodes[src] = dict(
                id=identity("app"),
                name=name,
                kind="application",
                layer="logic",
                service=False,
            )
        if src not in nodes or dst not in nodes:
            raise ValueError("Unknown edge endpoint")
        if src == dst:
            raise ValueError("Self-edges are not supported by this viewer")
        kind = clean(edge.get("kind"), "edge.kind")
        label = edge.get("label")
        if label is not None and not isinstance(label, str):
            raise ValueError("Invalid edge label")
        edges.append(
            dict(
                source=identity(src), target=identity(dst), kind=kind, label=label or ""
            )
        )
    edges.sort(key=lambda e: (e["source"], e["target"], e["kind"], e["label"]))
    ordered = sorted(nodes.values(), key=lambda n: (n["name"], n["id"]))
    return dict(
        application=name,
        version=str(doc.get("quarkusVersion") or ""),
        nodes=ordered,
        edges=edges,
    )


def layout(graph):
    """Place each connected component around a hub, favouring four separate ports."""
    nodes = {n["id"]: n for n in graph["nodes"]}
    adjacent, inbound = defaultdict(set), defaultdict(set)
    for e in graph["edges"]:
        a, b = e["source"], e["target"]
        adjacent[a].add(b)
        adjacent[b].add(a)
        inbound[b].add(a)

    def priority(i):
        return (-len(adjacent[i]), nodes[i]["name"], i)

    result = {}
    for root in sorted(nodes, key=priority):
        if root in result:
            continue
        x = max((p[0] for p in result.values()), default=-2) + 2
        result[root] = (x, 0)
        todo = deque([(root, None)])
        while todo:
            i, heading = todo.popleft()
            x, y = result[i]
            for j in sorted(adjacent[i], key=priority):
                if j in result:
                    continue
                moves = (
                    [(-1, 0), (0, -1), (0, 1), (1, 0)]
                    if j in inbound[i]
                    else [(1, 0), (0, -1), (0, 1), (-1, 0)]
                )
                if heading:
                    moves.insert(0, heading)
                for distance in range(1, len(nodes) + 2):
                    free = [
                        (dx, dy)
                        for dx, dy in moves
                        if (x + dx * distance, y + dy * distance) not in result.values()
                    ]
                    if free:
                        break
                dx, dy = free[0]
                result[j] = (x + dx * distance, y + dy * distance)
                todo.append((j, (dx, dy)))
    return result


PAINT = {
    "entry": "0B65C2 004F9E 003D7F 064783 FFFFFF",
    "logic": "E1EEFF B5D3FA 93BDF1 477BBB 103C70",
    "hub": "102F53 0D2643 071B32 061F40 FFFFFF",
    "data": "D1F4EF 92E0D3 6BC8BE 238879 005D53",
    "external": "FCE0E9 F1ADC4 E790AB B43261 881039",
    "integration": "EAE3FF C3B5F1 AD97EF 7456AA 463181",
}
GLYPHS = {
    "rest-endpoint": "globe",
    "rest-client": "cloud",
    "database": "database",
    "message-broker": "stream",
    "repository": "table",
    "cache": "bolt",
    "entity": "doc",
    "scheduled": "gauge",
    "messaging": "queue",
    "http-service": "cloud",
    "bean": "code",
}
PAPER = "#FAFCFF"


def make_project(graph):
    coords = layout(graph)
    parts, links = [], []
    data_access = {e["source"] for e in graph["edges"] if e["kind"] == "queries"}
    providers = {e["source"] for e in graph["edges"]}
    hub = next(iter(coords))
    for n in graph["nodes"]:
        i = n["id"]
        x, y = coords[i]
        core = i == hub and n["kind"] == "bean"
        role = "hub" if core else n["layer"]
        colors = PAINT.get(role, PAINT["logic"]).split()
        glyph = "layers" if core else GLYPHS.get(n["kind"], "gear")
        if n["kind"] == "bean" and not core:
            if i in data_access:
                glyph, colors = "table", PAINT["data"].split()
            elif i in providers:
                glyph = "gear"
            else:
                glyph = "doc"
                colors = "F7FBFF D7E6F8 C0D6F0 7295BD 25466A".split()
        style = dict(
            palette=dict(zip(("top", "left", "right"), ["#" + c for c in colors[:3]])),
            stroke=dict(color="#" + colors[3], width=1),
            text=dict(
                family="Source Sans Pro",
                size=20,
                weight="600",
                orient="iso",
                color="#" + colors[-1],
            ),
            effects=dict(cornerRadius=0),
        )
        parts.append(
            dict(
                id=i,
                label=title(n["name"]),
                shape="rectangle",
                geom=dict(w=141, d=96, h=16),
                offset=dict(wx=268 * x, wy=192 * y, wz=0),
                icon=f"iso://glyph/{glyph}/{colors[-1]}",
                style=style,
            )
        )
    groups = defaultdict(list)
    for index, e in enumerate(graph["edges"]):
        groups[tuple(sorted((e["source"], e["target"])))].append(index)
    for index, e in enumerate(graph["edges"]):
        a, b = e["source"], e["target"]
        x, y = coords[a]
        u, v = coords[b]
        pair = groups[tuple(sorted((a, b)))]
        if (x == u or y == v) and len(pair) <= 5:
            if x == u:
                sides = ("front", "back") if v > y else ("back", "front")
            else:
                sides = ("right", "left") if u > x else ("left", "right")
            pos = round(100 * (pair.index(index) + 0.5) / len(pair))
            suffix = f"-{pos}" if len(pair) > 1 else ""
            a += ".port-" + sides[0] + suffix
            b += ".port-" + sides[1] + suffix
        color = {
            "queries": "#AF164A",
            "delivers": "#AF164A",
            "publishes": "#0065BC",
        }.get(e["kind"], "#33679C")
        link = {
            "from": a,
            "to": b,
            "routing": "orthogonal2",
            "arrow": "triangle",
            "stroke": dict(color=color, width=2.2),
        }
        if e["kind"] != "injects" or e["label"]:
            link.update(
                label=title(
                    "queries" if e["label"] == "DataSource" else e["label"] or e["kind"]
                ),
                labelColor=color,
                labelBg=PAPER,
                labelFontFamily="Source Sans Pro",
                labelFontSize=15,
                labelFontWeight="600",
            )
        links.append(link)
    spec = dict(
        theme=dict(
            text=dict(family="Source Sans Pro", size=20, weight="600", color="#103C70")
        ),
        canvas=dict(background=PAPER, padding=17, aspectRatio=-1, iconMode="face"),
        nodes=dict(scene=dict(shape="composite", parts=parts, connectors=links)),
    )
    return dict(
        version=1,
        format="json",
        source=json.dumps(spec, indent=2, ensure_ascii=False),
        layout_state=dict(version=1, positions={}),
    )
