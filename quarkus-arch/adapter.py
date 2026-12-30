#!/usr/bin/env python3
"""Create a standalone component map from Quarkus' experimental /q/arch JSON."""

import argparse
import base64
import http.client
import json
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path
from urllib.parse import urlsplit
from xml.etree import ElementTree as XML

from topology import make_project, project_graph

ROOT = Path(__file__).resolve().parent
LIMIT = 4 * 1024 * 1024


def load(source):
    if source == "-":
        content = sys.stdin.buffer.read(LIMIT + 1)
    elif "://" in source:
        parts = urlsplit(source)
        if (
            parts.scheme != "http"
            or parts.hostname not in ("localhost", "127.0.0.1", "::1")
            or parts.username is not None
            or parts.password is not None
            or parts.query
            or parts.fragment
        ):
            raise ValueError(
                "Only loopback HTTP snapshots are supported. Use a saved JSON file otherwise."
            )
        conn = http.client.HTTPConnection(parts.hostname, parts.port or 80, timeout=20)
        try:
            conn.request(
                "GET", parts.path or "/q/arch", headers={"Accept": "application/json"}
            )
            response = conn.getresponse()
            if (
                response.status != 200
                or response.headers.get_content_type() != "application/json"
            ):
                raise ValueError(
                    f"Expected JSON, got HTTP {response.status}. Check dev mode and prototype route."
                )
            content = response.read(LIMIT + 1)
        finally:
            conn.close()
    else:
        with open(source, "rb") as f:
            content = f.read(LIMIT + 1)
    if len(content) > LIMIT:
        raise ValueError("Snapshot exceeds 4 MiB")
    return json.loads(content)


def verify(svg, graph):
    root = XML.fromstring(svg)
    parts = [x.get("data-part-id") for x in root.findall(".//*[@data-part-id]")]
    if sorted(parts) != sorted(n["id"] for n in graph["nodes"]):
        raise ValueError("Missing or duplicate rendered nodes")
    routes = root.findall(".//*[@data-connector]")
    actual = sorted(
        (int(p.get("data-connector")), p.get("data-from"), p.get("data-to"))
        for p in routes
    )
    expected = [(i, e["source"], e["target"]) for i, e in enumerate(graph["edges"])]
    if actual != expected:
        raise ValueError("Rendered edges differ from snapshot")
    for el in root.iter():
        if el.tag.split("}")[-1].lower() in ("script", "foreignobject", "iframe", "a"):
            raise ValueError("Unexpected active SVG content")
        for attr, value in el.attrib.items():
            name = attr.split("}")[-1].lower()
            if name.startswith("on") or (
                name == "href" and not value.startswith(("data:image/", "#"))
            ):
                raise ValueError("Unexpected external reference in SVG")


def b64(data):
    return base64.b64encode(data).decode("ascii")


def generate(doc, out, cli="isotopo", strict=False):
    graph = project_graph(doc)
    project = make_project(graph)
    if out.exists():
        raise ValueError(f"Choose a new output directory. Already exists: {out}")
    out.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=out.parent) as wd:
        tmp = Path(wd)
        bundle = tmp / "bundle"
        bundle.mkdir()
        file = bundle / "architecture.isotopo.json"
        file.write_text(
            json.dumps(project, ensure_ascii=False, indent=2) + "\n", encoding="utf8"
        )
        subprocess.run([cli, "validate", file], check=True, timeout=35)
        svgs = {}
        warnings = []
        for view in ("top", "iso"):
            folder = tmp / view
            subprocess.run(
                [cli, "render", "--projection", view, "--report", file, folder],
                check=True,
                timeout=60,
            )
            report = json.loads((folder / "report.json").read_bytes())
            warnings.extend(
                [dict(view=view, defect=d) for d in report.get("defects") or []]
            )
            svg = (folder / "topology.svg").read_bytes()
            verify(svg, graph)
            (bundle / (view + ".svg")).write_bytes(svg)
            svgs[view] = b64(svg)
        if strict and warnings:
            raise ValueError(
                f"{len(warnings)} render diagnostics, first: {warnings[0]}"
            )
        graph["warnings"] = warnings
        (bundle / "graph.json").write_text(
            json.dumps(graph, ensure_ascii=False, indent=2) + "\n", encoding="utf8"
        )
        license_file = ROOT / "assets/SourceSansPro-OFL.txt"
        shutil.copy(license_file, bundle)
        payload = dict(
            graph=graph,
            svgs=svgs,
            project=b64(file.read_bytes()),
            license=b64(license_file.read_bytes()),
        )
        html = (ROOT / "web/viewer.html").read_text(encoding="utf8")
        html = html.replace(
            "__SNAPSHOT__",
            json.dumps(payload, ensure_ascii=True).replace("<", "\\u003c"),
        )
        (bundle / "index.html").write_text(html, encoding="utf8")
        bundle.rename(out)
    print(
        f"{len(graph['nodes'])} components, {len(graph['edges'])} relations, {len(warnings)} diagnostics"
    )
    print((out / "index.html").resolve().as_uri())


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "source", help="loopback /q/arch URL, JSON file, or - for stdin"
    )
    parser.add_argument("out", type=Path, help="new output folder")
    parser.add_argument(
        "--strict", action="store_true", help="reject a view with residual defects"
    )
    args = parser.parse_args()
    try:
        generate(load(args.source), args.out, strict=args.strict)
    except (
        OSError,
        ValueError,
        http.client.HTTPException,
        XML.ParseError,
        subprocess.SubprocessError,
    ) as exc:
        parser.exit(1, f"Cannot create diagram: {exc}\n")
