"""Render the authored storyboard as a Studio project and an offline stepper."""
import json
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory

import yaml

from simulate import run
from offline import render_page

# The inbox and parked view share the same color because both read the jobs table.
POSITIONS = {
    "provider": (0, 0, "Payment provider", "#FCF8EC"),
    "receiver": (1, 0, "Receiver", "#DBE8F1"),
    "inbox": (2, 0, "Durable inbox", "#FBE2B9"),
    "ops": (0, 1, "On call", "#FCF8EC"),
    "dead": (1, 1, "Parked jobs", "#FBE2B9"),
    "worker": (2, 1, "Posting worker", "#DBE8F1"),
    "ledger": (3, 1, "Ledger", "#9BDFC6"),
}
WIDTH, HEIGHT = 220, 98
DX, DY = 335, 229


def steps(plan, outcome):
    trace = run(outcome)
    if {node["id"] for node in plan["nodes"]} != set(POSITIONS):
        raise ValueError("Unknown participants")
    flows = {f["key"]: f for f in plan["flows"]}
    order = ("accept", "post") if outcome == "normal" else (
        "accept", "lost_ack", "timeout", "exhaust", "replay")
    actions = [(flows[k], line) for k in order for line in flows[k]["step_outline"]]
    for step, (flow, line) in zip(trace, actions, strict=True):
        pair, action = line.split(": ", 1)
        if pair != f'{step["src"]} → {step["dst"]}':
            raise ValueError(f'Unexpected route for {action}')
        step.update(flow=flow["name"], action=action, mode=flow["only_mode"])
    return trace


def project(trace):
    parts = []
    for name, (x, y, label, color) in POSITIONS.items():
        parts.append(dict(id=name, label=label, shape="rectangle",
                          offset=dict(wx=x*DX, wy=y*DY, wz=0),
                          geom=dict(w=WIDTH, d=HEIGHT, h=24),
                          style=dict(palette=dict(top=color, left="#415D69", right="#233F48"),
                                     stroke=dict(color="#253E45", width=2),
                                     text=dict(family="Source Sans Pro", size=25, weight="600",
                                               color="#16333D", orient="screen"))))
    edges = []
    pairs = list(dict.fromkeys((s["src"], s["dst"]) for s in trace))
    for a, b in pairs:
        x, y, *_ = POSITIONS[a]
        i, j, *_ = POSITIONS[b]
        start, end = {(1, 0): ("right", "left"), (-1, 0): ("left", "right"),
                      (0, 1): ("front", "back"), (0, -1): ("back", "front")}[i-x, j-y]
        port = 50 if (b, a) not in pairs else (30 if i+j > x+y else 70)
        edges.append({"from": f"{a}.port-{start}-{port}", "to": f"{b}.port-{end}-{port}",
                      "routing": "orthogonal2", "arrow": "triangle",
                      "stroke": {"color": "#46616C", "width": 3}})
    source = dict(canvas=dict(projection="top", background="#F7F6F1", aspectRatio=-1, padding=22),
                  nodes=dict(scene=dict(shape="composite", parts=parts, connectors=edges)))
    return dict(version=1, format="yaml", source=yaml.safe_dump(source, sort_keys=False),
                layout_state=dict(version=1))


def build():
    plan = json.loads(Path("plan.json").read_text())
    traces = [steps(plan, key) for key in ("lost", "rollback", "normal")]
    with TemporaryDirectory() as temp:
        path = Path(temp) / "payment.isotopo.json"
        path.write_text(json.dumps(project(traces[0]), indent=2) + "\n")
        subprocess.run(["isotopo", "render", "--no-repair", path, temp], check=True)
        svg = (Path(temp) / "topology.svg").read_text()
        evidence = json.dumps(traces, indent=2, ensure_ascii=False) + "\n"
        page = render_page(svg, path.read_text(), traces, evidence)
        Path("payment.isotopo.json").write_bytes(path.read_bytes())
        Path("payment.svg").write_text(svg)
        Path("trace.json").write_text(evidence)
        Path("replay.html").write_text(page)


if __name__ == "__main__":
    build()
