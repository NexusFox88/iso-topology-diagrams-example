"""Small review sheets from existing gographctx query responses."""

import argparse
import json
import re
import subprocess
import tempfile
from collections import Counter, defaultdict, deque
from hashlib import sha256
from pathlib import Path

import yaml

from sheet import handoff


def encode(obj):
    return json.dumps(obj, sort_keys=True, indent=2, ensure_ascii=False) + "\n"


def require(ok, reason):
    if not ok:
        raise ValueError(reason)


def sources(root):
    return {
        str(p.relative_to(root)): sha256(p.read_bytes()).hexdigest()
        for p in sorted(root.rglob("*"))
        if not p.is_symlink()
        and p.is_file()
        and (p.suffix == ".go" or p.name in {"go.mod", "go.sum"})
    }


def collect(root, name, depth, limit, strict, query):
    require(1 <= depth <= 5 and 1 <= limit <= 20, "expected depth 1–5 and limit 1–20")
    original = sources(root)
    require(original, "empty Go fixture")
    queue = deque([(name, None, None, 0)])
    levels, seen, nodes = {}, set(), {}
    answers, edges = {}, []
    index = None
    while queue:
        symbol, filename, expected, d = queue.popleft()
        if expected in seen or d >= depth:
            continue
        args = dict(symbol=symbol, limit=limit, include_likely=not strict)
        if filename:
            args["file"] = filename
        response = query(root, args)
        env = json.loads(response)
        data = env["data"]
        require(
            env["tool"] == "get_callers" and data.get("found"),
            "missing or ambiguous target",
        )
        meta = env["metadata"]
        current = (meta["repo_name"], meta["index_version"])
        if index is None:
            index = current
        require(index == current, "index changed")
        target = data["target"]
        tid = target["uid"]
        require(
            (not expected or expected == tid) and target["qualified_name"] == symbol,
            "target mismatch",
        )
        if expected:
            require(nodes[tid] == target, "changed symbol")
        nodes[tid] = target
        levels.setdefault(tid, d)
        seen.add(tid)
        rows = data["callers"] or []
        require(
            len(rows) == env["returned"] <= env["total"]
            and (env["truncated"] or len(rows) == env["total"]),
            "inconsistent counts",
        )
        answers[tid] = (args, response)
        for edge in sorted(
            rows,
            key=lambda r: (
                r["symbol"]["qualified_name"],
                r["symbol"]["uid"],
                r["edge_kind"],
                encode(r.get("sites")),
            ),
        ):
            other = edge["symbol"]
            sid = other["uid"]
            require(
                edge["edge_kind"] in {"CALLS", "LIKELY_CALLS"}, "unknown relationship"
            )
            require(not strict or edge["edge_kind"] == "CALLS", "unexpected inference")
            require(
                sid not in nodes or nodes[sid] == other, "conflicting evidence for UID"
            )
            for site in edge.get("sites", []):
                line = site.get("line")
                require(
                    type(line) is int and other["start_line"] <= line <= other["end_line"],
                    "call site outside caller",
                )
            nodes[sid] = other
            levels.setdefault(sid, d + 1)
            edges.append(
                dict(
                    caller=sid,
                    callee=tid,
                    **{k: v for k, v in edge.items() if k != "symbol"},
                )
            )
            queue.append((other["qualified_name"], other["file"], sid, d + 1))
        require(
            len(nodes) <= 20 and len(edges) <= 30, "split into smaller review sheets"
        )
    require(original == sources(root), "inputs changed during traversal")
    for uid in nodes:
        require(re.fullmatch("[0-9a-f]{32}", uid), "invalid UID")
    info = {}
    for uid, (args, text) in answers.items():
        env = json.loads(text)
        info[uid] = dict(
            args=args,
            total=env["total"],
            returned=env["returned"],
            truncated=env["truncated"],
            unresolved=env["data"].get("unresolved_hints"),
        )
    return dict(
        depth=depth,
        strict=strict,
        root=next(iter(answers)),
        sources=original,
        queries=info,
        levels=levels,
        nodes=nodes,
        edges=edges,
    ), answers


def fresh(root, name, depth=2, limit=10, strict=False):
    # This exercise only uses a small Go module. Do not share the user's
    # .ggctx database or assume its index_version identifies source content.
    hashes = sources(root)
    with tempfile.TemporaryDirectory() as temp:
        sandbox = Path(temp) / "module"
        sandbox.mkdir()
        for path in hashes:
            target = sandbox / path
            target.parent.mkdir(exist_ok=True, parents=True)
            target.write_bytes((root / path).read_bytes())
        require(sources(sandbox) == hashes, "sources changed before indexing")
        answer = collect(sandbox, name, depth, limit, strict, cli)
        require(sources(root) == hashes, "sources changed before export")
        return answer


def cli(root, args):
    return subprocess.run(
        [
            "gographctx",
            "query",
            "get_callers",
            "--quiet",
            "--path",
            str(root),
            "--args",
            json.dumps(args),
        ],
        capture_output=True,
        check=True,
        text=True,
        timeout=30,
    ).stdout


def card(key, text, x, y, w, h, sz, bg, ink):
    return dict(
        id=key,
        label=text,
        shape="rectangle",
        offset=dict(wx=x, wy=y, wz=0),
        geom=dict(w=w, d=h, h=18),
        style=dict(
            palette=dict.fromkeys(("top", "left", "right"), bg),
            stroke=dict(color=bg, width=1),
            text=dict(family="Source Sans Pro", size=sz, weight="600", color=ink),
        ),
    )


def scene(g):
    navy, green, orange, paper = "#112F45", "#006354", "#984216", "#F7F9F9"
    parts, links = [], []
    level = g["levels"]
    groups = defaultdict(list)
    for uid, d in level.items():
        groups[d].append(uid)
    edges = g["edges"]
    # Reserve a lane for each return path below a recursive symbol. With
    # no recursion the original sheet keeps exactly the same coordinates.
    loops = Counter(e["caller"] for e in edges if e["caller"] == e["callee"])
    lanes = max(loops.values(), default=0)
    require(lanes <= 3, "split more than three self calls per symbol")
    spacing = 182 + 66 * lanes
    height = max(map(len, groups.values()))
    maxlevel = max(groups)
    width = 372
    pitch = width + 226
    total = pitch * maxlevel + width
    pos = {}
    for d, items in sorted(groups.items()):

        def order(uid):
            downstream = [
                pos[e["callee"]][1]
                for e in edges
                if e["caller"] == uid and e["callee"] in pos
            ]
            return (min(downstream, default=0), g["nodes"][uid]["qualified_name"], uid)

        ordered = sorted(items, key=order)
        targets = [order(u)[0] for u in ordered]
        match = (
            d > 0
            and min(targets) > 0
            and all(b - a >= spacing for a, b in zip(targets, targets[1:]))
        )
        for i, uid in enumerate(ordered):
            pos[uid] = (
                (maxlevel - d) * pitch,
                targets[i] if match else (height - len(items)) * (spacing // 2) + i * spacing + 118,
            )
    inferred = {e["caller"] for e in edges if e["edge_kind"] == "LIKELY_CALLS"}
    partial = any(q["truncated"] for q in g["queries"].values())
    for uid, (x, y) in pos.items():
        node = g["nodes"][uid]
        bg, ink = ("#D9EFE9", green) if uid not in inferred else ("#FFE5D0", orange)
        if not level[uid]:
            bg, ink = navy, "#FFFFFF"
        text = (
            node["qualified_name"] + "\n" + node["file"] + ":" + str(node["start_line"])
        )
        parts.append(card("s_" + uid, text, x, y, width, 108, 25, bg, ink))
    for d in groups:
        title = ("TARGET" if d == 0 else f"HOP  {d:02}") + (
            "   /   PARTIAL" if partial else ""
        )
        parts.append(
            card(
                "column_" + str(d),
                title,
                (maxlevel - d) * pitch,
                0,
                width,
                70,
                24,
                paper,
                navy,
            )
        )
    sides = defaultdict(list)
    loop_index = Counter()
    for i, e in enumerate(edges):
        a, b = e["caller"], e["callee"]
        likely = e["edge_kind"] == "LIKELY_CALLS"
        stroke = dict(color=orange if likely else green, width=4)
        if likely:
            stroke["dash"] = "10 8"
        loc = ", ".join("L" + str(x["line"]) for x in e.get("sites", []))
        links.append(
            dict(
                routing="orthogonal2",
                arrow="triangle",
                stroke=stroke,
                label=loc,
                labelColor=stroke["color"],
                labelBg=paper,
                labelFontSize=22,
            )
        )
        if a == b:
            x, y = pos[a]
            lane = loop_index[a]
            loop_index[a] += 1
            start = 25 - 9 * lane
            end = 100 - start
            turn = y + 108 + 72 + 66 * lane
            links[i].update(
                {
                    "from": f"s_{a}.port-front-{start}",
                    "to": f"s_{a}.port-front-{end}",
                    "planWaypoints": [
                        {"wx": x + width * pct / 100, "wy": turn}
                        for pct in (start, end)
                    ],
                    "label": loc or "Self",
                }
            )
            continue
        dx, dy = pos[b][0] - pos[a][0], pos[b][1] - pos[a][1]
        s, t = (
            ("right", "left")
            if dx > 0
            else ("left", "right")
            if dx < 0
            else ("front", "back")
            if dy > 0
            else ("back", "front")
        )
        if abs(level[a] - level[b]) > 1:
            s = t = "back"
        elif dx and abs(dy) > 108:
            if dx > 0:
                t = "back" if dy > 0 else "front"
            else:
                s = "back" if dy < 0 else "front"
        # Keep incoming and outgoing paths away from the return lane.
        if a in loops and s == "front":
            s = "right" if dx >= 0 else "left"
        if b in loops and t == "front":
            t = "left" if dx >= 0 else "right"
        sides[(a, s)].append((pos[b][1] if dx else pos[b][0], i, "from"))
        sides[(b, t)].append((pos[a][1] if dx else pos[a][0], i, "to"))
    for (uid, side), ends in sides.items():
        for slot, (_, i, which) in enumerate(sorted(ends), 1):
            percent = round(100 * slot / (len(ends) + 1))
            links[i][which] = "s_" + uid + ".port-" + side + "-" + str(percent)
    if maxlevel:
        foot = height * spacing + 94
        parts.extend(
            [
                card(
                    "key_solid",
                    "Solid   /   CALLS",
                    0,
                    foot,
                    width,
                    68,
                    22,
                    "#EAF1F2",
                    navy,
                ),
                card(
                    "key_dash",
                    "Dashed   /   LIKELY_CALLS",
                    total - width,
                    foot,
                    width,
                    68,
                    22,
                    "#EAF1F2",
                    navy,
                ),
            ]
        )
        if maxlevel >= 2:
            parts.append(
                card(
                    "key_line",
                    "L = call site in the caller",
                    pitch,
                    foot,
                    width,
                    68,
                    22,
                    paper,
                    navy,
                )
            )
    return dict(
        canvas=dict(projection="top", padding=36, background=paper, aspectRatio=-1),
        nodes=dict(scene=dict(shape="composite", parts=parts, connectors=links)),
    )


def render(graph, answers, out, *, html=False):
    out.mkdir()
    (out / "raw").mkdir()
    for uid, (_, text) in answers.items():
        (out / "raw" / f"{uid}.json").write_text(text)
    (out / "evidence.json").write_text(encode(graph))
    project = out / "review.isotopo.json"
    project.write_text(
        encode(
            dict(
                version=1,
                format="yaml",
                source=yaml.safe_dump(
                    scene(graph), sort_keys=False, allow_unicode=True
                ),
                layout_state=dict(version=1),
            )
        )
    )
    with tempfile.TemporaryDirectory() as tmp:
        subprocess.run(
            ["isotopo", "render", "--no-repair", str(project), tmp],
            check=True,
            timeout=45,
        )
        svg = (Path(tmp) / "topology.svg").read_bytes()
        (out / "review.svg").write_bytes(svg)
        if html:
            (out / "review.html").write_text(handoff(graph, svg, project.read_bytes()))


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("repo", type=Path)
    p.add_argument("target")
    p.add_argument("out", type=Path)
    p.add_argument("--depth", type=int, default=2)
    p.add_argument("--limit", type=int, default=10)
    p.add_argument("--strict", action="store_true")
    p.add_argument("--html", action="store_true", help="include an offline call-site report")
    a = p.parse_args()
    graph, answers = fresh(a.repo, a.target, a.depth, a.limit, a.strict)
    render(graph, answers, a.out, html=a.html)
