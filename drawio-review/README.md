# Did the queue change anything else?

[Original drawing](https://github.com/NexusFox88/iso-topology-diagrams-example/blob/d33ca1354d677f51a6e83b47c3259e08ce830e07/drawio-review/orders.drawio) · [Proposed drawing](orders.drawio) · [Check runs](https://github.com/NexusFox88/iso-topology-diagrams-example/actions/workflows/drawio-review.yml)

Open both files in draw.io. The worker still writes to Postgres. Only the direct API → Worker path should become API → Queue → Worker. The [workflow](../.github/workflows/drawio-review.yml) reads this file at the original commit and at the current commit. It checks cell IDs, node geometry, labels and styles, and the directed connections.

The [one-pixel counterexample](moved-worker.drawio) came from pressing the right arrow once on Worker in the draw.io editor. Its x coordinate changes from 480 to 481. In a fork, replace orders.drawio with that file. Commit the change to main and inspect the failing check. Keep the page uncompressed, on one layer, without groups or manual bends. Unsupported inputs fail the check with an unverified result. The checker leaves both files untouched. It does not compare edge styling or rendered pixels.

[Run the CLI and adapt the check for pull requests](https://github.com/NexusFox88/iso-topology/tree/main/integrations/drawio-review)
