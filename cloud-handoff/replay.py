"""Run the diagram handoff with a fresh local MCP process for each operation."""
import json
from pathlib import Path
import subprocess
import tempfile

HERE = Path(__file__).resolve().parent


def read(path):
    return json.loads((HERE / path).read_text(encoding="utf-8"))


def call(tool, **args):
    request = {"jsonrpc": "2.0", "id": 1, "method": "tools/call",
               "params": {"name": tool, "arguments": args}}
    answer = subprocess.check_output(["isotopo-mcp"], input=json.dumps(request) + "\n",
                                     encoding="utf-8", timeout=90)
    result = json.loads(answer)["result"]
    text = result["content"][0]["text"]
    if result.get("isError"):
        raise RuntimeError(text)
    return json.loads(text)


def propose(saved, out):
    """The saved Studio project is the only diagram input to this step."""
    old = "reports.port-back, to: primary.port-front, waypoints: [{wx: 0, wy: 195}]"
    new = "reports.port-right, to: replica.port-front, waypoints: [{wx: 392, wy: 372}]"
    if saved["source"].count(old) != 1:
        raise ValueError("Expected the original reporting connection exactly once")
    call("iso_design", dsl=saved["source"].replace(old, new), format="yaml",
         previous=saved["layout_state"], output_dir=str(out))
    return read(out / "project.isotopo.json")


def replay(out):
    config = read("application.json")
    if (config["orders"] != {"operation": "write", "database": "primary"} or
            config["reports"] != {"operation": "read", "database": "primary", "allows_replica_lag": True}):
        raise ValueError("This change assumes stale reads are acceptable for reports only")
    current = read("current.isotopo.json")
    call("iso_design", dsl=(HERE / "current.yaml").read_text(encoding="utf-8"),
         format="yaml", output_dir=str(out / "current"))
    if current != read(out / "current/project.isotopo.json"):
        raise ValueError("Current drawing no longer matches the source")
    saved = read("studio.isotopo.json")
    pos = saved["layout_state"]["positions"]["reports"]
    if (not pos.get("locked") or pos["x"] == current["layout_state"]["positions"]["reports"]["x"]
            or "label: Insights" not in saved["source"]):
        raise ValueError("Expected the saved name and position from Studio")
    proposed = propose(saved, out / "proposal")
    if proposed["layout_state"] != saved["layout_state"] or "label: Insights" not in proposed["source"]:
        raise ValueError("Studio edits lost")
    if proposed != read("proposed.isotopo.json"):
        raise ValueError("Unexpected difference from the reviewed proposal")
    policy = read("expected.json")
    result = call("iso_review", before=saved, after=proposed, expect=policy)
    if result["status"] != "pass" or result["report"]["routes"]["unchanged"] != 4:
        raise ValueError(result)
    print("PASS  Insights reads Replica. Four other routes and all five positions preserved.")
    # Equal arrow counts can hide an order write sent to a read-only instance.
    wrong = dict(proposed, source=proposed["source"].replace(
        "orders.port-right, to: primary.port-left", "orders.port-right, to: replica.port-left"))
    bad = out / "wrong.isotopo.json"
    bad.write_text(json.dumps(wrong), encoding="utf-8")
    for path, code in [(out / "proposal/project.isotopo.json", 0), (bad, 1)]:
        run = subprocess.run(["isotopo", "verify", HERE / "studio.isotopo.json", path,
                              "--expect", HERE / "expected.json", "--json"],
                             capture_output=True, encoding="utf-8", timeout=90)
        if run.returncode != code:
            raise RuntimeError(run.stderr or run.stdout)
        if code and not any(v["rule"] == "connections.add" and "orders.port-right" in v["object"]
                            for v in json.loads(run.stdout)["violations"]):
            raise ValueError("Expected a violation on the order write")
    print("PASS  Rejected Orders → Replica with exit code 1.")


if __name__ == "__main__":
    with tempfile.TemporaryDirectory() as tmp:
        replay(Path(tmp))
