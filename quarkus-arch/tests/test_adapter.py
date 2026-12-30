import copy
import json
import os
import tempfile
import unittest
from pathlib import Path

from adapter import generate, load, verify
from topology import identity, make_project, project_graph

ROOT = Path(__file__).resolve().parents[1]
BASE = load(str(ROOT / "snapshots/before.json"))
CHANGED = load(str(ROOT / "snapshots/changed.json"))


class Contract(unittest.TestCase):
    def test_exact_relationships(self):
        graph = project_graph(BASE)
        names = {n["id"]: n["name"] for n in graph["nodes"]}
        self.assertEqual(len(names), 7)
        self.assertCountEqual(
            [
                (names[e["source"]], names[e["target"]], e["kind"])
                for e in graph["edges"]
            ],
            [
                ("ParcelApi", "Dispatch", "injects"),
                ("Dispatch", "Tracking", "injects"),
                ("Dispatch", "Postage", "injects"),
                ("Dispatch", "ParcelStore", "injects"),
                ("Postage", "RateCard", "injects"),
                ("ParcelStore", "H2", "queries"),
            ],
        )

    def test_stable_with_reordered_input(self):
        doc = copy.deepcopy(BASE)
        doc["nodes"].reverse()
        doc["edges"].reverse()
        self.assertEqual(
            make_project(project_graph(BASE)), make_project(project_graph(doc))
        )

    def test_change(self):
        old, new = project_graph(BASE), project_graph(CHANGED)
        self.assertEqual(
            {n["name"] for n in new["nodes"] if n not in old["nodes"]}, {"CheckDigit"}
        )
        self.assertEqual(
            [e for e in new["edges"] if e not in old["edges"]],
            [
                dict(
                    source=identity("dev.shop.Tracking"),
                    target=identity("dev.shop.CheckDigit"),
                    kind="injects",
                    label="",
                )
            ],
        )
        self.assertTrue(all(e in new["edges"] for e in old["edges"]))

    def test_implicit_app(self):
        doc = copy.deepcopy(BASE)
        doc["edges"].append(dict(source="app", target="db:<default>", kind="uses"))
        self.assertEqual(len(project_graph(doc)["nodes"]), 8)

    def test_reverse_and_parallel(self):
        doc = copy.deepcopy(BASE)
        for a, b, t in [
            ("Tracking", "Dispatch", "reply"),
            ("Dispatch", "Tracking", "send"),
        ]:
            doc["edges"].append(
                dict(
                    source="dev.shop." + a,
                    target="dev.shop." + b,
                    kind="publishes",
                    label=t,
                )
            )
        project = make_project(project_graph(doc))
        links = json.loads(project["source"])["nodes"]["scene"]["connectors"]
        self.assertEqual(len(links), 8)
        self.assertEqual(len({(l["from"], l["to"]) for l in links}), 8)

    def test_reject_dangling_and_duplicate(self):
        for duplicate in [True, False]:
            doc = copy.deepcopy(BASE)
            if duplicate:
                doc["nodes"].append(doc["nodes"][0])
            else:
                doc["edges"][0]["target"] = "missing"
            with self.assertRaises(ValueError):
                project_graph(doc)

    def test_local_only(self):
        for source in [
            "http://example.org/q/arch",
            "http://user@localhost/q/arch",
            "https://localhost/q/arch",
            "http://localhost:8080/q/arch?token=x",
        ]:
            with self.assertRaises(ValueError):
                load(source)

    def test_details_not_exported(self):
        doc = copy.deepcopy(BASE)
        doc["nodes"][0]["details"] = ["example-private-value"]
        self.assertNotIn("example-private-value", json.dumps(project_graph(doc)))

    def test_rendered_graph_and_no_overwrite(self):
        with tempfile.TemporaryDirectory() as tmp:
            for i, doc in enumerate((BASE, CHANGED)):
                out = Path(tmp) / str(i)
                generate(doc, out, strict=True)
                for view in ["top", "iso"]:
                    raw = (out / (view + ".svg")).read_bytes()
                    verify(raw, project_graph(doc))
                    with self.assertRaises(ValueError):
                        verify(
                            raw.replace(b'data-from="', b'data-from="wrong-', 1),
                            project_graph(doc),
                        )
                with self.assertRaises(ValueError):
                    generate(doc, out)
            self.assertFalse((Path(tmp) / "no-cli").exists())

    def test_atomic_failure(self):
        with tempfile.TemporaryDirectory() as tmp:
            out = Path(tmp) / "no-cli"
            with self.assertRaises(FileNotFoundError):
                generate(BASE, out, cli=str(Path(tmp) / "unavailable"))
            self.assertFalse(out.exists())

    @unittest.skipUnless(os.getenv("ARCH_URL"), "Set ARCH_URL to the demo endpoint")
    def test_served_capture(self):
        self.assertEqual(
            project_graph(load(os.environ["ARCH_URL"])), project_graph(BASE)
        )
