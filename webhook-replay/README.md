# Did we charge twice?

The sender tried twice. The worker timed out. An operator found the job in dead letters. Is it safe to replay the $25 payment?

[Download the offline replay](https://github.com/NexusFox88/iso-topology-diagrams-example/raw/refs/heads/main/webhook-replay/replay.html) · [Watch 21 seconds](replay.mp4) · [Editable Studio project](payment.isotopo.json)

Open `replay.html` in a browser. Start at step 11 and switch **Scenario**. The worker sees the same timeout in both runs. Watch the ledger total in the corner.

![The worker timed out after the ledger committed. The crossed line marks a missing reply.](timeout.png)

| First write | Rows at the timeout | What happens on replay | Final balance |
| --- | ---: | --- | ---: |
| Committed, reply lost | 1 | The key already exists. No insert. | $25 |
| Rolled back | 0 | Insert the missing posting. | $25 |
| No failures | No timeout | The first attempt completes. | $25 |

Choose **Replay** and use the arrow keys to step through the last five actions. At step 19, switch scenarios again. The totals now agree, but only one replay inserted a row. Choose **No failures** for the eight-step control. On a phone, the diagram follows the active pair. Choose **Full map** to see the whole system.

## Why the second key matters

An inbox key prevents two deliveries from creating two jobs. It cannot tell the worker whether the ledger committed before a timeout. In this example the ledger independently enforces uniqueness on `evt_42`. The operator reuses that key. Parking updates the original job in place.

The demo runs two separate SQLite databases per scenario. The first write actually commits or rolls back. [The tests](test_replay.py) close and reopen both databases and try another receipt and posting. The [saved traces](trace.json) include the observed row counts and amounts in cents. The offline viewer only reads those traces.

Delivery, signatures, leases, timeouts, backoff and operator authorization are simulated. No customer data or external payment service is involved. The second failed attempt is condensed into the transition to step 13. This fixture has one sender, account, currency and fixed amount. In a real integration, check how the provider scopes IDs, distinguishes conflicting payloads and retains idempotency keys.

## Reproduce locally

Use Python 3.12 and Go 1.27. In a fresh checkout, from this directory on macOS or Linux, run

```sh
work=$(mktemp -d)
python3 -m venv "$work/env"
. "$work/env/bin/activate"
python -m pip install PyYAML==6.0.3
GOBIN="$work/env/bin" go install github.com/NexusFox88/iso-topology/cmd/isotopo@v0.36.0

python draw.py
python -m unittest -v
git diff --exit-code -- payment.isotopo.json payment.svg replay.html trace.json
```

After installation the run works offline. It replaces those four generated files. Temporary databases are removed automatically. To uninstall, run `deactivate` and remove the temporary directory you created.

## Follow the source

[plan.json](plan.json) is the same six-flow example we [contributed to Architecture Diagram Skill](https://github.com/NexusFox88/architecture-diagram-skill/blob/3ac7973ae6afee336f3fe6dc20e1c95297abbb82/skills/architecture-diagram/examples/webhook-recovery.json). The plan describes a Postgres design. This separate experiment uses SQLite for local reproduction. It exercises that specific plan and makes no changes to the host template.

- [simulate.py](simulate.py) runs the database operations for each branch.
- [draw.py](draw.py) checks step count and direction against the plan and builds a single project for seven participants. iso-topology renders the [static SVG](payment.svg).
- [offline.py](offline.py) matches the actual start and end of every arrow to a node boundary. Missing, extra and ambiguous links stop the build. The [player](player.html) highlights those paths and marks a lost response with a cross.

To change the drawing, open `payment.isotopo.json` in [Studio](https://iso-topology.beauty/guides/studio) and save a copy. To change the experiment, edit the scenario and its matching plan, then regenerate. The diagram alone cannot prove that another implementation handles retries safely.
