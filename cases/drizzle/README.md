# Three references, one table pair

[Watch the review](escalation.mp4) · [Open the editable sheet](pairs-2.isotopo.json) · [Inspect the migration snapshots](https://github.com/openstatusHQ/openstatus/tree/fc000ce0880e6a6ff0884cc72df127b1a5424540/packages/db/drizzle/meta)

![The table view groups three distinct user references on one row](pairs.png)

The OpenStatus SQLite migration from 0106 to 0107 adds 3 tables, 47 columns and 11 foreign keys. There are 8 directed table pairs. Collapsing to one line per pair hides which user acknowledged, canceled or resolved an escalation.

Run from the repository root with Node 24, Bash, curl, shasum and tar. No database connection is needed.

```sh
tools=$(mktemp -d)
npm install --prefix "$tools" --no-save @nexusfox88/iso-topology@0.32.0
PATH="$tools/node_modules/.bin:$PATH" bash cases/run.sh drizzle
```

Open `report/index.html` in the printed directory. Start at **Table impact · 5**. Check `escalation_run → user` against **Foreign key columns · 2** and **3**. The three fields `acknowledged_by`, `canceled_by` and `resolved_by` each reference `user.id`.

The [test](check.mjs) also changes one saved node's x coordinate to 18. The second render reads `--previous saved` and verifies the coordinate and slot index. To retain edits, keep `layout.json` and the corresponding `*.isotopo.json` sheets together. Refreshing carries over coordinates for matched IDs. It does not infer renames or write back to the database.

For your own adjacent SQLite v6 or PostgreSQL v7 snapshots, run `node relations/integrations/relations/cli.mjs drizzle before.json after.json fresh` in the printed directory. A broken parent chain is reported as separate inventories. Keep private schema names out of public artifacts.
