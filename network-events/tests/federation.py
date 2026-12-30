"""Reproduce the federation example from a local EventCatalog checkout."""

import sys, shutil, tempfile, subprocess, json
from pathlib import Path

root = Path(__file__).resolve().parents[1]
src = Path(sys.argv[1]).resolve() / "examples/federation"
with tempfile.TemporaryDirectory() as tmp:
    output = Path(tmp) / "output"
    directory = Path(tmp) / "merged"
    for team in ["fulfilment", "payments"]:
        path = src / f"team-{team}" / "catalog"
        for f in (path / "services").rglob("index.mdx"):
            target = directory / f.relative_to(path)
            target.parent.mkdir(exist_ok=True, parents=True)
            assert not target.exists()
            shutil.copyfile(f, target)
    cmd = ["node", root / "adapter.mjs", directory, output]
    strict = subprocess.run(cmd, capture_output=True, text=True)
    assert (
        strict.returncode != 0
        and "shipment-dispatched" in strict.stderr
        and not output.exists()
    )
    subprocess.run([*cmd, "--allow-missing"], check=True)
    for name in ["graph.json", "map.json"]:
        assert json.loads((output / name).read_text()) == json.loads(
            (root / "maps/upstream0" / name).read_text()
        )
    print("PASS • strict refusal and inspected v1/v2 branches")
