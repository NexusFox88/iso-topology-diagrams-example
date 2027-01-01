"""One local handoff file with call sites and the exact rendered assets."""

from base64 import b64encode
from html import escape
from pathlib import Path
from string import Template


def evidence_row(nodes, edge):
    a, b = nodes[edge["caller"]], nodes[edge["callee"]]
    inferred = edge["edge_kind"] == "LIKELY_CALLS"
    kind = "Likely" if inferred else "Direct"
    if edge["caller"] == edge["callee"]:
        kind += " · recursive"
    sites = ", ".join(str(s["line"]) for s in edge.get("sites", []))
    location = a["file"] + (":" + sites if sites else " (line unknown)")
    explanation = edge.get("reason") or "No reason recorded"
    return (
        f'<details class="{"likely" if inferred else "direct"}"><summary>'
        f'<strong>{escape(a["qualified_name"])}</strong>'
        f'<span>{kind}</span><code>{escape(location)}</code></summary>'
        f'<p>Calls <strong>{escape(b["qualified_name"])}</strong> '
        f'defined at <code>{escape(b["file"])}:{b["start_line"]}</code>.</p>'
        f'<p>Analyzer evidence · {escape(explanation)}</p></details>'
    )


def handoff(graph, svg, project):
    template = Template(Path(__file__).with_name("sheet.html").read_text())
    counts = graph["queries"].values()
    partial = any(item["truncated"] for item in counts)
    mode = "Direct calls only" if graph["strict"] else "Includes possible calls"
    rows = "".join(evidence_row(graph["nodes"], e) for e in graph["edges"])
    return template.substitute(
        target=escape(graph["nodes"][graph["root"]]["qualified_name"]),
        status=("Partial results · " if partial else "") + mode,
        hops=str(graph["depth"]),
        svg=b64encode(svg).decode(),
        project=b64encode(project).decode(),
        rows=rows or "<p>No callers returned in this query.</p>",
    )
