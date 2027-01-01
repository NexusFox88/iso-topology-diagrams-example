"""One payment, two independent commits. The transport and clock are simulated."""
from contextlib import closing
from pathlib import Path
import sqlite3
from tempfile import TemporaryDirectory

KEY = "evt_42"
CENTS = 2500


def receive(db):
    with db:
        return db.execute(
            "INSERT INTO jobs(id, state) VALUES (?, 'pending') ON CONFLICT(id) DO NOTHING",
            (KEY,),
        ).rowcount


def post(db, *, rollback=False):
    with db:
        added = db.execute(
            "INSERT INTO postings VALUES (?, ?) ON CONFLICT(id) DO NOTHING", (KEY, CENTS)
        ).rowcount
        if rollback:
            db.rollback()
            return 0
        return added


def change(db, expected, state):
    with db:
        updated = db.execute(
            "UPDATE jobs SET state=? WHERE id=? AND state=?", (state, KEY, expected)
        ).rowcount
        if updated != 1:
            raise ValueError(f"Expected exactly one {expected} job")


def replay(db):
    change(db, "parked", "leased")


def exercise(jobs, ledger, outcome):
    jobs.execute("CREATE TABLE jobs(id TEXT PRIMARY KEY, state TEXT NOT NULL)")
    ledger.execute("CREATE TABLE postings(id TEXT PRIMARY KEY, cents INTEGER NOT NULL)")
    trace = []
    attempt = 0
    deliveries = 0

    def record(src, dst, title, detail, *, lost=False):
        if jobs.in_transaction or ledger.in_transaction:
            raise RuntimeError("Cannot record uncommitted changes")
        status = jobs.execute("SELECT state FROM jobs WHERE id=?", (KEY,)).fetchone()
        count, cents = ledger.execute(
            "SELECT COUNT(*), COALESCE(SUM(cents),0) FROM postings"
        ).fetchone()
        trace.append(dict(src=src, dst=dst, title=title, detail=detail, event=KEY,
                          lost=lost, state=status[0] if status else "absent", attempt=attempt,
                          deliveries=deliveries, postings=count, cents=cents))

    deliveries += 1
    record("provider", "receiver", "Payment arrives", "The sender is waiting for a receipt.")
    receive(jobs)
    record("receiver", "inbox", "Save the job", "Commit the receipt before responding.")
    record("inbox", "receiver", "Commit confirmed", "The worker can pick up this job now.")
    if outcome == "normal":
        record("receiver", "provider", "202 received", "The job is durable. Work can finish later.")
    else:
        record("receiver", "provider", "The 202 gets lost", "The sender has no way to see the committed row.", lost=True)

        deliveries += 1
        record("provider", "receiver", "Same event, second delivery", "The sender retries with the original event ID.")
        if receive(jobs):
            raise ValueError("Duplicate job")
        record("receiver", "inbox", "Insert skipped", "The job already exists. Keep its current state.")
        record("inbox", "receiver", "One job is pending", "The uniqueness check protected the inbox.")
        record("receiver", "provider", "202 received", "The sender stops. The worker still has work to do.")

    attempt = 1
    change(jobs, "pending", "leased")
    record("inbox", "worker", "Worker takes the job", "The worker has its own three-attempt budget.")
    if outcome == "normal":
        post(ledger)
        record("worker", "ledger", "Post $25", "Use the event ID as the posting key.")
        record("ledger", "worker", "Write confirmed", "The worker knows the ledger committed.")
        change(jobs, "leased", "done")
        record("worker", "inbox", "One payment posted", "One delivery and one attempt. No replay needed.")
        return trace

    committed = outcome == "lost"
    post(ledger, rollback=not committed)
    record("worker", "ledger", "Try to post $25", "The worker sends the event ID with the amount.")
    record("ledger", "worker", "No receipt before timeout",
           "The row exists, but the worker never got a reply." if committed else
           "The write never landed. The worker sees the very same timeout.", lost=True)
    change(jobs, "leased", "pending")
    record("worker", "inbox", "Schedule a retry", "Retry the job without asking the sender to redeliver.")

    # The storyboard compresses the second failed attempt between timeout and park.
    attempt = 2
    change(jobs, "pending", "leased")
    change(jobs, "leased", "pending")
    attempt = 3
    change(jobs, "pending", "leased")
    record("inbox", "worker", "Last automatic attempt", "Attempt two also failed while the ledger was offline.")
    record("worker", "ledger", "Ledger still unavailable", "Three attempts used. Do not infer a balance from this error.", lost=True)
    change(jobs, "leased", "parked")
    record("worker", "dead", "Park the original job", "Dead letters are a view of the inbox. No second job was created.")

    record("ops", "dead", "Operator approves replay", "Reuse the parked event and its original key.")
    replay(jobs)
    attempt += 1
    record("dead", "worker", "Claim the parked job", "A second replay cannot claim this job again.")
    added = post(ledger)
    record("worker", "ledger", "Post under the same key", "The ledger checks its own unique constraint.")
    record("ledger", "worker", "Existing entry returned" if not added else "New entry confirmed",
           "No second charge. The original $25 is still there." if not added else
           "This is the first successful write. The ledger now holds $25.")
    change(jobs, "leased", "done")
    record("worker", "inbox", "One payment posted", "Two deliveries, three automatic attempts and one manual replay.")
    return trace


def run(outcome):
    if outcome not in ("normal", "lost", "rollback"):
        raise ValueError("Unknown outcome")
    with TemporaryDirectory() as tmp:
        with closing(sqlite3.connect(Path(tmp) / "jobs.db")) as jobs, \
             closing(sqlite3.connect(Path(tmp) / "ledger.db")) as ledger:
            return exercise(jobs, ledger, outcome)
