"""Keep endpoint identities separate from drawing directions and labels."""

from pathlib import Path
import subprocess, tempfile
from xml.etree import ElementTree as ET

root = Path(__file__).resolve().parents[1]
cli = root / "node_modules/mermaid/dist/cli.js"


def draw(source):
    with tempfile.TemporaryDirectory() as tmp:
        f = Path(tmp) / "link.mmd"
        f.write_text(source)
        return subprocess.check_output(["node", cli, "render", f, "--format", "svg"])


architecture = """architecture-beta
    service access_b(server)[Access B]
    service build02(server)[Build 02]
    %% C17 B07 eth0
    access_b:R -- L:build02
"""
flow = """flowchart LR
    access_b["Access B"] ---|"C17 B07 eth0"| build02["Build 02"]
"""


def pair(source):
    return [draw(source.replace("B07", jack)) for jack in ["B07", "B08"]]


a, b = pair(architecture)
assert a == b
left, right = pair(flow)
assert left != right
for svg, jack in [(left, "B07"), (right, "B08")]:
    assert jack in "".join(ET.fromstring(svg).itertext())
print("Mermaid: same side-only SVG, two distinct visible jack labels")
