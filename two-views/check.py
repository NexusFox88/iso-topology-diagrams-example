"""Render the five projects twice and check the actual directed graph in each SVG."""
from collections import Counter
import argparse
import json
from pathlib import Path
import subprocess
import tempfile
import xml.etree.ElementTree as ET

import yaml

HERE = Path(__file__).resolve().parent
PROJECTS = {
    "kubernetes": HERE / "kubernetes.isotopo.json",
    "network": HERE.parent / "atlas/office-network-office-network/diagram.isotopo.json",
    "data": HERE / "data.isotopo.json",
    "gcp": HERE.parent / "atlas/cloud-gcp-pipeline/diagram.isotopo.json",
    "azure": HERE.parent / "atlas/field-notes-azure-reads/diagram.isotopo.json",
}


def graph(scene):
    ids, edges = set(), Counter()

    def collect(group):
        for part in group.get("parts", []):
            key = part["id"]
            if key in ids:
                raise ValueError(f"Ambiguous part: {key}")
            ids.add(key)
            collect(part)
        for edge in group.get("connectors", []):
            endpoints = tuple(edge[end].split(".")[0] for end in ("from", "to"))
            edges[endpoints] += 1

    collect(scene)
    if not edges or not all(set(pair) <= ids for pair in edges):
        raise ValueError("Expected connected, named example parts")
    return ids, edges


def verify(svg, view, expected):
    root = ET.fromstring(svg)
    if root.get("data-projection", "iso") != view:
        raise ValueError(f"Wrong projection for {view}")
    ids = {part.attrib["data-part-id"] for part in root.iter() if "data-part-id" in part.attrib}
    edges = Counter((e.attrib["data-from"], e.attrib["data-to"])
                    for e in root.iter() if "data-connector" in e.attrib)
    want, routes = expected
    if ids != want or routes != edges:
        raise ValueError(f"{view}: IDs {ids ^ want}, missing {routes - edges}, extra {edges - routes}")


def run(name, project, write):
    saved = project.read_bytes()
    scene = yaml.safe_load(json.loads(saved)["source"])["nodes"]["scene"]
    expected = graph(scene)
    results = {}
    with tempfile.TemporaryDirectory() as folder:
        for view in ("top", "iso"):
            out = Path(folder) / view
            subprocess.run(["isotopo", "render", "--no-repair", "--projection", view,
                            project, out], check=True, timeout=60)
            svg = (out / "topology.svg").read_bytes()
            verify(svg, view, expected)
            results[HERE / f"{name}-{view}.svg"] = svg
    if project.read_bytes() != saved:
        raise ValueError(f"Source mutated: {project}")
    for path, svg in results.items():
        if write:
            path.write_bytes(svg)
        elif svg != path.read_bytes():
            raise ValueError(f"Stale preview: {path.name}. Rebuild with --write using v0.36.0.")
    print(f"{name}: {len(expected[0])} parts including groups, {sum(expected[1].values())} directed links, both views OK")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--write", action="store_true", help="Replace the checked-in previews")
    args = parser.parse_args()
    for name, project in PROJECTS.items():
        run(name, project, args.write)
