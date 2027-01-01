"""Rebuild real query output and check rendered geometry independently."""

import base64
import json
import re
import shutil
import unittest
from collections import Counter
from pathlib import Path
from tempfile import TemporaryDirectory
from xml.etree import ElementTree as ET

import review

ROOT = Path("retry")
WORKER = "app::Worker::Run"


def facts(answers):
    nodes = set()
    edges = Counter()
    for key, (_, text) in answers.items():
        data = json.loads(text)["data"]
        nodes.add(data["target"]["uid"])
        for row in data["callers"] or []:
            uid = row["symbol"]["uid"]
            nodes.add(uid)
            edges[uid, key, row["edge_kind"]] += 1
    return nodes, edges


def pictured(svg):
    root = ET.parse(svg)
    boxes = {}
    for group in root.iter():
        key = group.get("data-part-id", "")
        if key.startswith("s_"):
            r = group.find("{*}rect")
            boxes[key[2:]] = tuple(
                float(r.get(k)) for k in ("x", "y", "width", "height")
            )

    def endpoint(x, y):
        candidates = []
        for key, (a, b, w, h) in boxes.items():
            if (
                a - 0.01 <= x <= a + w + 0.01
                and b - 0.01 <= y <= b + h + 0.01
                and min(abs(x - a), abs(y - b), abs(x - a - w), abs(y - b - h)) <= 0.01
            ):
                candidates.append(key)
        if len(candidates) != 1:
            raise AssertionError(f"unresolved endpoint {x},{y}: {candidates}")
        return candidates[0]

    edges = Counter()
    for path in root.iter():
        if not path.get("marker-end"):
            continue
        coords = [float(v) for v in re.findall(r"-?\d+(?:\.\d+)?", path.get("d"))]
        src, dst = endpoint(*coords[:2]), endpoint(*coords[-2:])
        edges[
            src, dst, "LIKELY_CALLS" if path.get("stroke-dasharray") else "CALLS"
        ] += 1
    return set(boxes), edges


class CallerTest(unittest.TestCase):
    def sheet(self, g, raw):
        with TemporaryDirectory() as base:
            out = Path(base) / "sheet"
            review.render(g, raw, out)
            self.assertEqual(pictured(out / "review.svg"), facts(raw))
            return (out / "review.svg").read_bytes()

    def test_two_hops(self):
        graph, raw = review.fresh(ROOT, WORKER)
        self.assertEqual(
            (len(graph["nodes"]), len(graph["edges"]), len(raw)), (6, 6, 4)
        )
        self.assertEqual(
            len([n for n in graph["nodes"].values() if n["name"] == "Start"]), 2
        )
        self.assertEqual(
            sum(e["edge_kind"] == "LIKELY_CALLS" for e in graph["edges"]), 1
        )
        self.assertTrue(all(e["sites"] for e in graph["edges"]))
        retry = next(u for u, n in graph["nodes"].items() if n["name"] == "Retry")
        edges = facts(raw)[1]
        self.assertEqual(edges[retry, graph["root"], "CALLS"], 1)
        self.assertEqual(edges[graph["root"], retry, "CALLS"], 1)
        image = self.sheet(graph, raw)
        self.assertEqual(image, Path("expected/review.svg").read_bytes())
        self.assertEqual(graph, json.loads(Path("expected/evidence.json").read_text()))

        # Reproduce from saved unmodified JSON, varying order but no evidence.
        def shuffled(_, args):
            uid = next(uid for uid, (q, _) in raw.items() if args == q)
            data = json.loads((Path("expected/raw") / (uid + ".json")).read_text())
            data["data"]["callers"].reverse()
            return review.encode(data)

        other, saved = review.collect(ROOT, WORKER, 2, 10, False, shuffled)
        self.assertEqual(graph, other)
        self.assertEqual(image, self.sheet(other, saved))
        self.assertEqual(image, self.sheet(*review.fresh(ROOT, WORKER)))

    def test_depth_bound(self):
        g, raw = review.fresh(ROOT, WORKER, depth=1)
        self.assertEqual((len(g["nodes"]), len(g["edges"]), len(raw)), (4, 3, 1))
        self.sheet(g, raw)
        g, raw = review.fresh(ROOT, WORKER, strict=True)
        self.assertFalse(any(e["edge_kind"] == "LIKELY_CALLS" for e in g["edges"]))
        self.assertEqual(len(g["edges"]), 4)
        self.sheet(g, raw)
        g, raw = review.fresh(ROOT, WORKER, limit=1)
        self.assertTrue(g["queries"][g["root"]]["truncated"])
        self.assertIn(b"PARTIAL", self.sheet(g, raw))

    def test_cycle(self):
        short, raw = review.fresh(ROOT, "cycle::Acquire", depth=2)
        self.assertEqual(len(short["edges"]), 2)
        full, raw = review.fresh(ROOT, "cycle::Acquire", depth=5)
        self.assertEqual((len(full["nodes"]), len(full["edges"]), len(raw)), (3, 3, 3))
        self.sheet(full, raw)

    def test_recursive_subtotal(self):
        name = "billing::Cart::Subtotal"
        graph, raw = review.fresh(Path("billing"), name)
        uid = graph["root"]
        ids, calls = facts(raw)
        self.assertEqual((len(ids), sum(calls.values()), len(raw)), (5, 5, 3))
        self.assertEqual(calls[uid, uid, "CALLS"], 1)
        self.assertEqual(sum(v for k, v in calls.items() if k[2] == "LIKELY_CALLS"), 1)
        svg = self.sheet(graph, raw)
        self.assertEqual(svg, Path("subtotal/review.svg").read_bytes())
        self.assertIn(b"L14", svg)
        root = ET.fromstring(svg)
        box = root.find(f'.//*[@data-part-id="s_{uid}"]/{{*}}rect')
        x, y, width, height = (float(box.get(k)) for k in ("x", "y", "width", "height"))
        bottom = y + height
        # The loop leaves and returns below the same symbol, with room for
        # the call site and arrow. A zero-length path cannot pass this check.
        turns = []
        for path in root.iter():
            if not path.get("marker-end"):
                continue
            xy = list(map(float, re.findall(r"-?\d+(?:\.\d+)?", path.get("d"))))
            if xy[1] == xy[-1] == bottom and x < xy[0] < xy[-2] < x + width:
                turns.append(xy)
        self.assertEqual(len(turns), 1)
        a, b, c, d, e, f, g, h = turns[0]
        self.assertEqual((a, d, g), (c, f, e))
        self.assertGreater(d - b, 44)
        self.assertGreater(g - a, 100)

        def shuffled(_, args):
            uid = next(u for u, (q, _) in raw.items() if args == q)
            env = json.loads((Path("subtotal/raw") / (uid + ".json")).read_text())
            env["data"]["callers"].reverse()
            return review.encode(env)

        replay, saved = review.collect(Path("billing"), name, 2, 10, False, shuffled)
        self.assertEqual(graph, replay)
        self.assertEqual(self.sheet(replay, saved), svg)
        strict, raw = review.fresh(Path("billing"), name, strict=True)
        self.assertEqual(len(strict["edges"]), 3)
        self.assertEqual(facts(raw)[1][uid, uid, "CALLS"], 1)
        self.sheet(strict, raw)

    def test_recursive_target_alone(self):
        with TemporaryDirectory() as folder:
            repo = Path(folder)
            (repo / "go.mod").write_text("module example.org/walk\n\ngo 1.23\n")
            (repo / "walk.go").write_text(
                "package walk\nfunc Step(n int) { if n > 0 { Step(n - 1) } }\n"
            )
            g, raw = review.fresh(repo, "walk::Step", depth=5)
            self.assertEqual(len(raw), 1)
            self.assertEqual(facts(raw)[1], {(g["root"], g["root"], "CALLS"): 1})
            self.sheet(g, raw)

    def test_single_file_report(self):
        g, raw = review.fresh(Path("billing"), "billing::Cart::Subtotal")
        with TemporaryDirectory() as tmp:
            out = Path(tmp) / "billing"
            review.render(g, raw, out, html=True)
            html = (out / "review.html").read_text()
            self.assertEqual(html.count("<details "), 5)
            self.assertIn("Direct · recursive", html)
            self.assertIn("charge.go:14", html)
            self.assertIn("interface implementer dispatch", html)
            self.assertIn("default-src 'none'", html)
            for name in ["review.svg", "review.isotopo.json"]:
                token = f'download="{name}" href="data:'
                data = html.split(token, 1)[1].split(",", 1)[1].split('"', 1)[0]
                self.assertEqual(base64.b64decode(data), (out / name).read_bytes())
            self.assertEqual(html, Path("subtotal/review.html").read_text())

        g["edges"][0]["reason"] = "<script>alert(1)</script>"
        g["queries"][g["root"]]["truncated"] = True
        html = review.handoff(g, b"<svg/>", b"{}")
        self.assertNotIn("<script>", html)
        self.assertIn("&lt;script&gt;", html)
        self.assertIn("Partial results", html)

    def test_reject_unknown_or_inconsistent(self):
        _, raw = review.fresh(ROOT, WORKER, depth=1)
        _, text = next(iter(raw.values()))
        for edit in ["edge_kind", "count", "tool", "self"]:
            env = json.loads(text)
            first = env["data"]["callers"][0]
            if edit == "edge_kind":
                first["edge_kind"] = "UNKNOWN"
            if edit == "count":
                env["returned"] += 1
            if edit == "tool":
                env["tool"] = "get_callees"
            if edit == "self":
                # This claimed self-call keeps the original caller’s line 5,
                # outside Worker.Run on lines 9–13.
                first = next(r for r in env["data"]["callers"] if r["sites"][0]["line"] == 5)
                first["symbol"] = env["data"]["target"]
            with self.assertRaises(ValueError):
                review.collect(ROOT, WORKER, 1, 10, False, lambda *_: json.dumps(env))

    def test_leave_original_index_untouched(self):
        with TemporaryDirectory() as work:
            folder = Path(work) / "sample"
            shutil.copytree(ROOT, folder, ignore=shutil.ignore_patterns(".ggctx"))
            cache = folder / ".ggctx"
            cache.mkdir()
            (cache / "manifest.json").write_text("not a database")
            g, _ = review.fresh(folder, WORKER)
            self.assertEqual(len(g["edges"]), 6)
            self.assertEqual((cache / "manifest.json").read_text(), "not a database")
            self.assertEqual(len(list(cache.iterdir())), 1)
            f = folder / "api/launch.go"
            f.write_text(f.read_text().replace("Start(w)", "w.Run()"))
            changed, _ = review.fresh(folder, WORKER, depth=1)
            self.assertEqual(len(changed["edges"]), 4)
