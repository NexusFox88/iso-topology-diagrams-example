import json
from pathlib import Path
import tempfile
import unittest

import views


class SharedInventoryTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.inventory = self.root / "inventory.json"
        self.output = self.root / "generated"
        self.data = {"scope": "Teaching application", "state": "Steady state", "pods": [
            {"id": "pod_a", "label": "Pod A"}, {"id": "pod_b", "label": "Pod B"}]}
        self.save()

    def save(self):
        self.inventory.write_text(json.dumps(self.data), encoding="utf-8")

    def read_scene(self, view):
        return json.loads((self.output / f"{view}.json").read_text())["nodes"]["scene"]

    def test_inventory_change_updates_both_views_and_preserves_edge_meaning(self):
        views.generate(self.inventory, self.output)
        self.data["pods"][0]["label"] = "Renamed Pod A"
        self.data["pods"].append({"id": "pod_c", "label": "Pod C"})
        self.save()
        with self.assertRaisesRegex(ValueError, "stale"):
            views.generate(self.inventory, self.output, check=True)
        views.generate(self.inventory, self.output)
        views.generate(self.inventory, self.output, check=True)
        for view, parent in [("request", "service"), ("ownership", "replicaset")]:
            scene = self.read_scene(view)
            actual = {p["id"]: p["label"] for p in scene["parts"] if p["id"].startswith("pod_")}
            self.assertEqual(actual, {"pod_a": "Renamed Pod A", "pod_b": "Pod B", "pod_c": "Pod C"})
            pod_edges = {(e["from"], e["to"]) for e in scene["connectors"] if e["to"].startswith("pod_")}
            self.assertEqual(pod_edges, {(parent, p) for p in actual})
        request_ids = {p["id"] for p in self.read_scene("request")["parts"]}
        self.assertTrue({"deployment", "replicaset"}.isdisjoint(request_ids))

    def test_manual_generated_edit_is_detected_without_overwriting(self):
        views.generate(self.inventory, self.output)
        path = self.output / "request.json"
        edited = path.read_text().replace('"Pod A"', '"Drifted label"')
        path.write_text(edited)
        with self.assertRaisesRegex(ValueError, "request.json"):
            views.generate(self.inventory, self.output, check=True)
        self.assertEqual(path.read_text(), edited)

    def test_bad_identity_is_rejected_before_writing(self):
        for ident in ["pod_a", "service", "bad.id"]:
            with self.subTest(ident=ident):
                self.data["pods"][1]["id"] = ident
                self.save()
                with self.assertRaises(ValueError):
                    views.generate(self.inventory, self.output)
                self.assertFalse(self.output.exists())


if __name__ == "__main__":
    unittest.main()
