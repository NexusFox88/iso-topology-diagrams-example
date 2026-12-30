"""Check the delivered outputs and exercise the adapter on fresh SDK inputs."""

from pathlib import Path
import json, subprocess, tempfile, shutil
from xml.etree import ElementTree as ET

root = Path(__file__).resolve().parents[1]


def read(path):
    return json.loads(path.read_text())


def run(*args, fail=None):
    p = subprocess.run(args, cwd=root, capture_output=True, text=True)
    if fail:
        assert p.returncode != 0 and fail in p.stderr, p.stderr[:350]
    else:
        assert p.returncode == 0, p.stderr[:350]


maps = root / "maps"
cases = sorted(f for f in maps.iterdir() if f.is_dir())
assert len(cases) == 12
for folder in cases + [root / "focused/payment"]:
    graph = read(folder / "map.json")
    run("isotopo", "validate", folder / "diagram.isotopo.json")
    expected = [(n, e["from"], e["to"]) for n, e in enumerate(graph["edges"])]
    ids = sorted(v["id"] for v in graph["nodes"])
    for view in ("top", "iso"):
        assert not graph[view], (folder, graph[view])
        for ending in (".svg", ".motion.svg"):
            doc = ET.parse(folder / (view + ending))
            assert (
                sorted(
                    p.get("data-part-id") for p in doc.findall(".//*[@data-part-id]")
                )
                == ids
            )
            assert (
                sorted(
                    (int(e.get("data-connector")), e.get("data-from"), e.get("data-to"))
                    for e in doc.findall(".//*[@data-connector]")
                )
                == expected
            )
            if ending == ".motion.svg":
                pulses = doc.findall(".//*[@class='flow']") + doc.findall(
                    ".//*[@class='breath']"
                )
                assert len(pulses) == sum(
                    bool(e.get("flow")) for e in graph["edges"]
                ) * (1 if folder.name.startswith("wire") else 2)
    if (folder / "graph.json").exists():
        g = read(folder / "graph.json")
        assert [(e["from"], e["to"]) for e in g["edges"]] == [e[1:] for e in expected]
        assert (folder / "events.mmd").read_text().count(" --> ") == len(expected)
        ET.parse(folder / "events.svg")
    else:
        for kind in ("architecture", "flow"):
            ET.parse(folder / (kind + ".svg"))
            mmd = (folder / (kind + ".mmd")).read_text()
            assert mmd.count(
                "%% link" if kind == "architecture" else "linkStyle"
            ) == len(expected)


def eq(f):
    return (maps / "wire1" / f).read_bytes() == (maps / "wire2" / f).read_bytes()


assert eq("architecture.svg") and not eq("flow.svg") and not eq("architecture.mmd")
wire = read(root / "evidence/wire.json")
assert (
    wire[1]["verification"]["status"] == "reject"
    and wire[2]["verification"]["preserved_cables"] == 11
)
wan = read(root / "evidence/wan.json")
assert [s["path"] for s in wan] == ["Fiber", "LTE", "Fiber"]
assert all(s["replies"] == [s["path"] + " / 200 OK"] * 3 for s in wan)
assert [
    x["paths"]["10.42.8.21"] and x["paths"]["10.42.8.21"]["tunnel"]
    for x in read(root / "evidence/vpn.json")
] == ["A", "B", None]
fed = read(maps / "upstream0/graph.json")
assert len(fed["omitted"]) == 1 and "shipment-dispatched" in fed["omitted"][0]
assert sorted(x["version"] for x in fed["nodes"] if x["kind"] == "event") == [
    "1.0.0",
    "2.0.0",
]
with tempfile.TemporaryDirectory() as tmp:
    tmp = Path(tmp)
    for i, k in enumerate(["before", "after"]):
        out = tmp / k
        run("node", "adapter.mjs", "catalog/" + k, out)
        d = read(out / "graph.json")
        stdout = subprocess.check_output(
            ["node", "adapter.mjs", "catalog/" + k, "--stdout"], cwd=root
        )
        assert (
            stdout
            == (out / "events.mmd").read_bytes()
            == (maps / f"catalog{i}/events.mmd").read_bytes()
        )
        assert d == read(maps / f"catalog{i}/graph.json")
        assert read(out / "map.json") == read(maps / f"catalog{i}/map.json")
        assert (len(d["nodes"]), len(d["edges"])) == [(5, 4), (7, 6)][i]
        assert ["OrderCreated", "FraudCleared"][i] + "@1.0.0" in (
            root / f"evidence/payment-{k}.ec"
        ).read_text()
        run("node", "adapter.mjs", "catalog/" + k, out, fail="new output folder")
    run(
        "node",
        "adapter.mjs",
        "catalog/after",
        tmp / "focus",
        "--resource",
        "services/PaymentService@2.0.0",
        "--depth",
        "2",
    )
    assert {n["resource"] for n in read(tmp / "focus/graph.json")["nodes"]} == {
        "FraudService",
        "FraudCleared",
        "PaymentService",
    }
    scoped = subprocess.check_output(
        [
            "node",
            "adapter.mjs",
            "catalog/after",
            "--stdout",
            "--resource",
            "services/PaymentService@2.0.0",
            "--depth",
            "2",
        ],
        cwd=root,
    )
    assert scoped == (tmp / "focus/events.mmd").read_bytes()
    bad = tmp / "bad"
    shutil.copytree(root / "catalog/after", bad)
    svc = bad / "services/PaymentService/index.mdx"
    svc.write_text(svc.read_text().replace("FraudCleared", "MissingEvent"))
    run("node", "adapter.mjs", bad, tmp / "strict", fail="MissingEvent")
    assert not (tmp / "strict").exists()
    run("node", "adapter.mjs", bad, tmp / "loose", "--allow-missing")
    assert len(read(tmp / "loose/graph.json")["omitted"]) == 1
print(
    "PASS • 12 frames + focused graph • 26 native projections • 26 motion exports • 22 Mermaid renders • SDK replay and failure checks"
)
