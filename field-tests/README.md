# Three small architecture reviews you can repeat

Try these on a disposable checkout with Python 3.10+ and the [iso-topology CLI v0.31.0](https://github.com/NexusFox88/iso-topology/releases/tag/v0.31.0). The fixtures are controlled edits from the maintainers, created with AI assistance. They measure how one version of the reviewer handles these inputs. They tell us nothing about how often an agent makes a mistake.

```sh
cd field-tests
isotopo version
python3 check.py
```

The script checks the CLI results against explicit expectations and compares input hashes at the end. It makes no model requests. The examples below also work individually.

## 1. Does a one-pixel change matter?

Suppose the ticket permits inserting Queue on the API → Worker connection. Worker must still write to Postgres. It takes just one more edit to turn a correct insertion into a different proposal.

```sh
isotopo review before.drawio queued.drawio --insert api queue worker --json
isotopo review before.drawio reversed.drawio --insert api queue worker --json
```

![The edit on the right also moves the worker from x 480 to 481](../drawio-review/compare.png)

Keep the original fixed. Substitute the following candidates as the second file.

| Candidate | Difference relative to the requested edit | Status | Exit |
| --- | --- | --- | --- |
| queued.drawio | Only the insertion | pass | 0 |
| reindented.drawio | XML indentation | pass | 0 |
| moved-worker.drawio | Worker moves one pixel right | violation | 2 |
| renamed.drawio | Postgres is relabeled Redis | violation | 2 |
| reversed.drawio | The database edge points back at Worker | violation | 2 |
| unsupported.drawio | A placeholder body with no readable graph | unverified | 2 |

Read the status before explaining a failure. An unreadable file gives no evidence about a particular move. This exercise covers a restricted single-page, single-layer, uncompressed XML format. Check bends, label placement and the exported image separately.

## 2. Which instance crosses a zone boundary?

In the [editable example](two-zones.isotopo.json), two Confluence instances sit behind an internal load balancer. Trace the path from instance B to the database. The nearest database is the standby. The write crosses into A.

![Plan view with the two connections entering Primary](plan.png)

![Isometric view of the two zones and the standby](isometric.png)

```sh
isotopo render --projection top --report two-zones.isotopo.json plan
isotopo render --projection iso --report two-zones.isotopo.json spatial
```

The same five connections feed both projections. Follow both arrowheads into Primary on the plan. Use the raised platforms to locate the application and database in different zones. The dashed edge goes from Primary to Standby. Neither drawing establishes replication lag or failover readiness.

The measured SVG viewports are 1068 × 682 and 1464 × 889 respectively. Those extents describe the exported drawing, not reader comprehension. Both render reports returned zero residual defects on the pinned version.

## 3. Who can call Run SQL?

A reviewer asks to rename Check to Lint SQL. One proposal changes the label. The other still shows a check but connects Draft SQL directly to Run SQL.

![The intended path from question through validation to execution](../atlas/field-notes-langchain-sql-agent/diagram.png)

```sh
isotopo review initial.isotopo.json rename.isotopo.json --json
isotopo review initial.isotopo.json bypass.isotopo.json --json
```

The rename keeps six connections. The bypass keeps five. Compare the removed and added inputs to `run.port-right` in the second report. The report also flags a short approach to an arrowhead. The change in predecessor is the reason to reject this edit.

[check.py](check.py) contains a separate, deliberately small runtime test. A spy receives no call on a rejected fixture and exactly one on an accepted fixture. That second assertion catches a dispatcher that simply drops everything. The test exercises only the example dispatcher. To test your service, put the spy at the actual execution boundary and call your real entry point. Nothing here executes SQL or establishes that a deployed agent enforces a policy.
