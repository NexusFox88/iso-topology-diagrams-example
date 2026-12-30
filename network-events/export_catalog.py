"""Export a resolved graph. Resource labels are data, never Mermaid syntax."""

import sys, subprocess, tempfile, base64, re
from pathlib import Path
from render import load, catalog, write
from package_demo import motion


def export(path, png=False):
    g = load(path / "graph.json")
    write("catalog", *catalog(g), path)
    data = load(path / "map.json")
    for v in ["iso", "top"]:
        svg = path / (v + ".svg")
        (path / (v + ".motion.svg")).write_text(
            motion(svg.read_text(), data, "catalog")
        )
        if png:
            text = svg.read_text()
            with tempfile.TemporaryDirectory() as temp:
                cmd = ["resvg", "--width", "1920"]
                for i, b64 in enumerate(
                    re.findall(r"data:font/ttf;base64,([a-zA-Z0-9+/=]+)", text)
                ):
                    ttf = Path(temp) / f"embedded{i}.ttf"
                    ttf.write_bytes(base64.b64decode(b64, validate=True))
                    cmd += ["--use-font-file", ttf]
                plain = Path(temp) / "source.svg"
                plain.write_text(re.sub(r"@font-face[{][^}]*[}]", "", text))
                subprocess.run([*cmd, plain, path / (v + ".png")], check=True)


if __name__ == "__main__":
    export(Path(sys.argv[1]), "--png" in sys.argv[2:])
