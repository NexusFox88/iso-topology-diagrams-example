"""Assemble the offline, self-contained viewer from validated SVG exports."""

import json, re
from pathlib import Path
from xml.etree import ElementTree as ET
from render import ROOT, load


def motion(svg, g, case):
    def pulse(match):
        path = match[0]
        if "data-connector=" not in path:
            return path
        attrs = ET.fromstring(path).attrib
        i = int(attrs["data-connector"])
        if not g["edges"][i].get("flow"):
            return path
        d = attrs["d"]
        assert re.fullmatch(r"[ML ,0-9.\-]+", d)
        color = attrs["stroke"]
        start = -(i % 3) * 0.41
        if case.startswith("wire"):
            return (
                path
                + f'<path d="{d}" stroke="{color}" stroke-linecap="round" fill="none" class="breath" stroke-width="11" opacity=".16"/>'
            )
        return (
            path
            + f'<path d="{d}" fill="none" stroke="{color}" stroke-width="12" opacity=".17" stroke-linecap="round"/><path d="{d}" pathLength="100" fill="none" stroke="{color}" stroke-width="8" stroke-dasharray="8 92" stroke-linecap="round" class="flow" style="animation-delay:{start}s"/><path d="{d}" pathLength="100" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="4 96" stroke-linecap="round" class="flow" style="animation-delay:{start}s"/>'
        )

    body = re.sub(r"<path\s[^>]*?/>", pulse, svg)
    return body.replace(
        "</svg>",
        """<style>@keyframes dash{to{stroke-dashoffset:-100}} @keyframes pulse{to{stroke-width:19;opacity:.32}}
@media(prefers-reduced-motion:no-preference){.flow{animation:dash 1.45s linear infinite}.breath{animation:pulse 1s ease-in-out infinite alternate}}</style></svg>""",
    )


def assemble():
    data = {}
    for directory in sorted((ROOT / "maps").iterdir()):
        if not directory.is_dir():
            continue
        g = load(directory / "map.json")
        item = {"map": g, "project": (directory / "diagram.isotopo.json").read_text()}
        if (directory / "architecture.mmd").exists():
            item["mmd"] = (directory / "flow.mmd").read_text()
            item["mermaid"] = (directory / "flow.svg").read_text()
        for proj in ["iso", "top"]:
            orig = (directory / (proj + ".svg")).read_text()
            animated = motion(orig, g, directory.name)
            ET.fromstring(animated)
            (directory / (proj + ".motion.svg")).write_text(animated)
            item[proj] = animated
        data[directory.name] = item
    # Store each embedded font only once. Expand it before SVG downloads
    # so each exported file stays self-contained.
    fonts = {}

    def token(match):
        return fonts.setdefault(match[0], f"__atlas_font_{len(fonts)}__")

    text = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
    packed = re.sub(r"data:font/ttf;base64,[a-zA-Z0-9+/=]+", token, text)
    replacements = {key: font for font, key in fonts.items()}
    expr = (
        "JSON.parse("
        + json.dumps(packed, ensure_ascii=False)
        + ".replace(/__atlas_font_\\d+__/g,k=>("
        + json.dumps(replacements)
        + ")[k]))"
    )
    html = (
        (ROOT / "viewer.html")
        .read_text()
        .replace("__MAPS__", expr.replace("<", "\\u003c"))
    )
    (ROOT / "index.html").write_text(html)


if __name__ == "__main__":
    assemble()
