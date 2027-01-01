import json
from pathlib import Path
import sqlite3
from tempfile import TemporaryDirectory
import unittest

from draw import steps
from offline import routes
from simulate import CENTS, KEY, exercise, post, receive, replay, run


class Payments(unittest.TestCase):
    def setUp(self):
        self.plan = json.loads(Path("plan.json").read_text())

    def test_direct_and_recovered_payments(self):
        for outcome, size, deliveries, attempts in [("normal", 8, 1, 1), ("lost", 20, 2, 4),
                                                      ("rollback", 20, 2, 4)]:
            with self.subTest(outcome=outcome):
                trace = steps(self.plan, outcome)
                self.assertEqual(len(trace), size)
                self.assertEqual({s["event"] for s in trace}, {"evt_42"})
                self.assertEqual(max(s["postings"] for s in trace), 1)
                self.assertEqual(trace[-1]["deliveries"], deliveries)
                self.assertEqual(trace[-1]["attempt"], attempts)
                self.assertEqual(trace[-1]["state"], "done")
                self.assertEqual(trace[-1]["cents"], 2500)
                self.assertEqual(trace[3]["state"], "pending")
                self.assertEqual(trace[3]["postings"], 0)

    def test_timeout_does_not_reveal_commit(self):
        lost, rollback = run("lost"), run("rollback")
        for trace in (lost, rollback):
            self.assertEqual([i+1 for i, s in enumerate(trace) if s["lost"]], [4, 11, 14])
            self.assertEqual(trace[10]["title"], "No receipt before timeout")
            self.assertEqual(trace[14]["state"], "parked")
            self.assertEqual(trace[16]["state"], "leased")
        self.assertEqual([s["postings"] for s in lost], [0]*9 + [1]*11)
        self.assertEqual([s["postings"] for s in rollback], [0]*17 + [1]*3)

    def test_reopen_after_replay(self):
        for case in ("normal", "lost", "rollback"):
            with self.subTest(case=case), TemporaryDirectory() as tmp:
                jobs, ledger = (Path(tmp) / f for f in ("jobs", "ledger"))
                first, second = sqlite3.connect(jobs), sqlite3.connect(ledger)
                try:
                    exercise(first, second, case)
                finally:
                    first.close()
                    second.close()
                a, b = sqlite3.connect(jobs), sqlite3.connect(ledger)
                try:
                    self.assertEqual(receive(a), 0)
                    self.assertEqual(post(b), 0)
                    with self.assertRaises(ValueError):
                        replay(a)
                    self.assertEqual(a.execute("SELECT * FROM jobs").fetchall(), [(KEY, "done")])
                    self.assertEqual(b.execute("SELECT * FROM postings").fetchall(), [(KEY, CENTS)])
                finally:
                    a.close()
                    b.close()

    def test_parked_job_has_one_owner(self):
        db = sqlite3.connect(":memory:")
        self.addCleanup(db.close)
        db.execute("CREATE TABLE jobs(id TEXT PRIMARY KEY, state TEXT NOT NULL)")
        db.execute("INSERT INTO jobs VALUES (?, 'parked')", (KEY,))
        self.assertEqual(receive(db), 0)
        replay(db)
        with self.assertRaises(ValueError):
            replay(db)

    def test_plan_and_diagram_agree(self):
        traces = [steps(self.plan, case) for case in ("lost", "rollback", "normal")]
        self.assertEqual(json.loads(Path("trace.json").read_text()), traces)
        self.assertEqual({s["flow"] for t in traces for s in t},
                         {f["name"] for f in self.plan["flows"]})
        for f in self.plan["flows"]:
            self.assertEqual(f["step_count"], len(f["step_outline"]))
        svg = Path("payment.svg").read_text()
        pairs = routes(svg, traces[0])
        self.assertEqual(len(pairs), 11)
        for trace in traces:
            self.assertTrue(all(s["src"] + ">" + s["dst"] in pairs for s in trace))
        with self.assertRaises(ValueError):
            routes(svg.replace('marker-end=', 'data-missing=', 1), traces[0])

    def test_reversed_or_missing_step_fails(self):
        lines = self.plan["flows"][0]["step_outline"]
        lines[0] = "receiver → provider: Reversed"
        with self.assertRaises(ValueError):
            steps(self.plan, "normal")
        lines.clear()
        with self.assertRaises(ValueError):
            steps(self.plan, "lost")
