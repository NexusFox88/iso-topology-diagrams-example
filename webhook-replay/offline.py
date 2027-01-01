"""Bind replay steps to the actual SVG arrows, independent of paint order."""
import base64
import hashlib
import json
from pathlib import Path
import re
from xml.etree import ElementTree


def routes(svg, trace):
    root = ElementTree.fromstring(svg)
    nodes = {}
    for group in root.findall("./{*}g[@data-part-id]"):
        rect = group.find("./{*}rect")
        nodes[group.attrib["data-part-id"]] = [float(rect.attrib[k]) for k in ("x", "y", "width", "height")]

    def endpoint(point):
        x, y = map(float, point)
        matches = [name for name, (l, t, w, h) in nodes.items()
                   if l <= x <= l+w and t <= y <= t+h and (x in (l, l+w) or y in (t, t+h))]
        if len(matches) != 1:
            raise ValueError("Arrow must terminate on one node boundary")
        return matches[0]

    pairs = []
    for path in root.findall(".//{*}path[@marker-end]"):
        points = re.findall(r"[ML]([-.\d]+) ([-.\d]+)", path.attrib["d"])
        pairs.append(endpoint(points[0]) + ">" + endpoint(points[-1]))
    if sorted(pairs) != sorted({s["src"] + ">" + s["dst"] for s in trace}):
        raise ValueError("Trace and SVG disagree")
    return pairs


def render_page(svg, source, traces, evidence):
    page = Path("player.html").read_text()
    data = dict(TRACES=traces, PAIRS=routes(svg, traces[0]), SOURCE=source, EVIDENCE=evidence)
    values = {k: json.dumps(v).replace("<", "\\u003c") for k, v in data.items()}
    values.update(SVG=svg, FILE=base64.b64encode(svg.encode()).decode(), HASH="@@HASH@@")
    page = re.sub("@@([A-Z]+)@@", lambda m: values[m.group(1)], page)
    js = page.split("<script>")[1].split("</script>")[0]
    digest = base64.b64encode(hashlib.sha256(js.encode()).digest()).decode()
    return page.replace("@@HASH@@", digest, 1)
