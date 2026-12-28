"""Exercise the editable proposal without overwriting either saved project."""
import json
from pathlib import Path
import subprocess
import tempfile

HERE = Path(__file__).resolve().parent


def load(name):
    return json.loads((HERE / name).read_text(encoding="utf-8"))


def call(name, **kwargs):
    data = {"jsonrpc": "2.0", "id": 1, "method": "tools/call",
            "params": {"name": name, "arguments": kwargs}}
    reply = subprocess.check_output(["isotopo-mcp"], input=json.dumps(data) + "\n",
                                    encoding="utf-8", timeout=90)
    result = json.loads(reply)["result"]
    text = result["content"][0]["text"]
    if result["isError"]:
        raise RuntimeError(text)
    return json.loads(text)


def drift(path, code):
    r = subprocess.run(["isotopo", "drift", path, HERE / "bindings.yaml", "--kubernetes",
                        HERE / "cluster.yaml", "--terraform", HERE / "values.json"],
                       capture_output=True, encoding="utf-8")
    if r.returncode != code:
        raise RuntimeError((r.stdout, r.stderr))
    return json.loads(r.stdout)


def proposal(src):
    part, edge = load("additions.json")
    marker = "    connectors:\n"
    if src.count(marker) != 1:
        raise ValueError("Expected one connector list")
    return src.replace(marker, "    - " + json.dumps(part) + "\n" + marker) + "    - " + json.dumps(edge) + "\n"


def replay(directory):
    before = HERE / "before.isotopo.json"
    old = load(before)
    policy = load("ticket.json")
    missing = drift(before, 1)["findings"]
    if missing != [{"resource": "k8s/Service/shop/redis", "problem": "missing_or_ambiguous_part", "part": "redis"}]:
        raise RuntimeError(missing)
    print("Missing diagram node", missing[0]["part"])
    updated = proposal(old["source"])
    call("iso_design", dsl=updated, format="yaml", previous=old["layout_state"], output_dir=str(directory))
    path = directory / "project.isotopo.json"
    new = load(path)
    if new["source"] != updated or new != load("proposed.isotopo.json"):
        raise RuntimeError("Unexpected changes in source or layout history")
    positions = old["layout_state"]["positions"]
    if len(positions) != 24 or not all(new["layout_state"]["positions"][k] == v for k, v in positions.items()):
        raise RuntimeError("An existing position changed")
    result = call("iso_review", before=old, after=new, expect=policy)
    if result["status"] != "pass":
        raise RuntimeError(result)
    subprocess.run(["isotopo", "verify", before, path, "--expect", HERE / "ticket.json"], check=True)
    if drift(path, 0)["matched"] != 4:
        raise RuntimeError("Expected 4 resources mapped")
    changed = load(path)
    changed["layout_state"]["positions"]["web"]["x"] += 64
    bad = call("iso_review", before=old, after=changed, expect=policy)
    if bad["status"] != "violation":
        raise RuntimeError("The unrelated storefront move should have failed")
    if load(before) != old:
        raise RuntimeError("Baseline changed")
    print("Verified 24 positions and four resource bindings. Rejected the unrelated move.")


if __name__ == "__main__":
    with tempfile.TemporaryDirectory() as tmp:
        replay(Path(tmp))
