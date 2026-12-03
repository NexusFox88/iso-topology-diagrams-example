#!/usr/bin/env python3
"""Generate two diagram documents from one small, authored Pod inventory.

This is example-specific modeling code, not a Kubernetes importer. Generated
files are disposable; edit inventory.json or this file instead of editing them.
"""
import argparse
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
RESERVED = {"client", "service", "deployment", "replicaset", "scene"}


def load_inventory(path):
    data = json.loads(Path(path).read_text(encoding="utf-8"))
    if not isinstance(data, dict) or set(data) != {"scope", "state", "pods"}:
        raise ValueError("inventory requires exactly scope, state, and pods")
    for key in ("scope", "state"):
        if not isinstance(data[key], str) or not data[key].strip():
            raise ValueError(f"{key} must be a nonempty description")
    if not isinstance(data["pods"], list) or not 1 <= len(data["pods"]) <= 3:
        raise ValueError("this compact example supports one to three Pods")
    seen = set(RESERVED)
    for pod in data["pods"]:
        if not isinstance(pod, dict) or set(pod) != {"id", "label"}:
            raise ValueError("each Pod requires exactly id and label")
        ident, label = pod["id"], pod["label"]
        if not isinstance(ident, str) or not re.fullmatch(r"[a-z][a-z0-9_]*", ident):
            raise ValueError("Pod IDs must match [a-z][a-z0-9_]*")
        if ident in seen:
            raise ValueError(f"duplicate or reserved Pod ID: {ident}")
        if not isinstance(label, str) or not label.strip() or len(label) > 24:
            raise ValueError("Pod labels must contain 1–24 characters")
        seen.add(ident)
    return data


def diagram(inventory, view):
    if view == "request":
        first, second, color = "client", "service", "#0F766E"
    elif view == "ownership":
        first, second, color = "deployment", "replicaset", "#6D28D9"
    else:
        raise ValueError(f"unknown view: {view}")
    titles = {"client": "Client", "service": "Service",
              "deployment": "Deployment", "replicaset": "ReplicaSet"}
    center = 120 * (len(inventory["pods"]) - 1)
    positions = [(first, titles[first], center, 0),
                 (second, titles[second], center, 150)]
    positions += [(pod["id"], pod["label"], i * 240, 300)
                  for i, pod in enumerate(inventory["pods"])]
    parts = [{"id": ident, "shape": "rectangle", "label": label,
              "geom": {"w": 160, "d": 70, "h": 20},
              "offset": {"wx": x, "wy": y},
              "style": {"palette": {"top": "#FFFFFF", "left": "#E2E8F0", "right": "#E2E8F0"},
                        "stroke": {"color": color, "width": 2}}}
             for ident, label, x, y in positions]
    edges = [(first, second)] + [(second, pod["id"]) for pod in inventory["pods"]]
    return {"canvas": {"projection": "iso", "background": "#F7F8F5", "padding": 32},
            "nodes": {"scene": {"shape": "composite", "parts": parts,
                                "connectors": [{"from": a, "to": b, "routing": "orthogonal",
                                                "arrow": "triangle", "stroke": {"color": color, "width": 2.5}}
                                               for a, b in edges]}}}


def generate(inventory_path, output_dir, check=False):
    inventory = load_inventory(inventory_path)
    output_dir = Path(output_dir)
    outputs = {f"{view}.json": json.dumps(diagram(inventory, view), indent=2) + "\n"
               for view in ("request", "ownership")}
    # Keep scope alongside generated models without inventing new DSL fields.
    outputs["scope.md"] = ("# Generated view scope\n\n" + inventory["scope"] + "\n\n"
                           + inventory["state"] + "\n\n"
                           + "Request arrows: possible request direction, not broadcast.\n\n"
                           + "Ownership arrows: owner to managed dependent, not request traffic.\n")
    stale = []
    for name, content in outputs.items():
        path = output_dir / name
        if check:
            if not path.exists() or path.read_text(encoding="utf-8") != content:
                stale.append(name)
        else:
            output_dir.mkdir(parents=True, exist_ok=True)
            path.write_text(content, encoding="utf-8")
    if stale:
        raise ValueError("generated files are missing or stale: " + ", ".join(stale))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--inventory", type=Path, default=ROOT / "multi-view/inventory.json")
    parser.add_argument("--output-dir", type=Path, default=ROOT / "multi-view/generated")
    parser.add_argument("--check", action="store_true", help="report drift without writing")
    args = parser.parse_args()
    try:
        generate(args.inventory, args.output_dir, args.check)
    except (ValueError, OSError) as exc:
        parser.exit(1, f"views: {exc}\n")


if __name__ == "__main__":
    main()
