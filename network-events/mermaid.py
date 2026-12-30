"""Write real Mermaid sources and invoke the pinned local Mermaid 13 CLI."""

from pathlib import Path
from render import ROOT, load
import subprocess, json


def export(folder):
    data = load(folder / "map.json")
    src = json.loads(load(folder / "diagram.isotopo.json")["source"])
    parts = src["nodes"]["scene"]["parts"]
    conns = src["nodes"]["scene"]["connectors"]
    arch = ["architecture-beta"]
    flow = ["flowchart LR"]
    wire = folder.name.startswith("wire")
    for p in parts:
        icon = {
            "nas": "database",
            "backup": "database",
            "gateway": "internet",
            "origin": "server",
            "app": "server",
            "vpc": "cloud",
            "logs": "cloud",
            "tgw": "internet",
            "branch": "server",
            "fiber": "internet",
            "lte": "internet",
        }.get(p["id"], "server")
        name = p["label"].replace(" · /", " prefix ")
        arch.append(f"    service {p['id']}({icon})[{name}]")
        flow.append(f"""    {p['id']}["{p['label']}"]""")
    side = {"front": "B", "back": "T", "right": "R", "left": "L"}
    for i, e in enumerate(data["edges"]):
        a, b = e["from"], e["to"]
        c = conns[i]
        if not wire and "kind" in e:
            continue

        def direction(s):
            return side[s.split(".port-")[1].split("-")[0]]

        label = e.get("label") or e.get("key", "")
        arch.append(f"    %% link {i+1} {label}".rstrip() + (" active" if e.get("flow") else ""))
        arch.append(
            f"    {a}:{direction(c['from'])} {'--' if wire else '-->'} {direction(c['to'])}:{b}"
        )
        arrow = "---" if wire else "-.->" if e.get("dash") else "-->"
        flow.append(f"    {a} {arrow}" + (f'|"{label}"|' if label else "") + f" {b}")
        flow.append(
            f"    linkStyle {i} stroke:{e['color']},stroke-width:{e.get('width',3)}px"
        )
    for kind, s in [("architecture", arch), ("flow", flow)]:
        f = folder / (kind + ".mmd")
        f.write_text("\n".join(s) + "\n")
        r = subprocess.run(
            [
                "node",
                ROOT / "node_modules/mermaid/dist/cli.js",
                "render",
                f,
                "--format",
                "svg",
            ],
            capture_output=True,
        )
        if r.returncode:
            raise ValueError(str(f) + " " + r.stderr.decode()[:350])
        (folder / (kind + ".svg")).write_bytes(r.stdout)


if __name__ == "__main__":
    for f in sorted((ROOT / "maps").iterdir()):
        if f.name.startswith(("wire", "wan", "vpn")):
            export(f)
