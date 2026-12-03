# Keep two architecture views consistent with a shared inventory

One application can need a request diagram and an ownership diagram. Editing a
Pod name or replica list independently in each drawing makes the views drift.
This example authors the shared Pod inventory once, then generates two diagram
documents and their SVGs with a pinned iso-topology renderer.

It is a maintainer-created teaching example, not a live Kubernetes inventory,
automatic cluster importer, or independent adoption report.

## The two questions

![Request view: Client connects through a Service abstraction to alternative Pod backends](../docs/multi-view/request.svg)

**Request arrows mean possible request direction.** The Service branches represent
alternative backends, not broadcast. Client is an in-cluster caller. The Service
is an access abstraction, not a separate application process on every packet path.

![Ownership view: Deployment owns a ReplicaSet that owns the same Pod replicas](../docs/multi-view/ownership.svg)

**Ownership arrows mean owner to managed dependent.** The Pod IDs refer to the same
conceptual replicas in both views. This is a steady state with one active
ReplicaSet; a rollout needs its own state-specific view.

The [Kubernetes tutorial](https://iso-topology.mintlify.site/examples/kubernetes-architecture)
explains the domain relationships and links to the official Kubernetes sources.
This repository focuses on keeping the two authored models consistent.

## Which files should I edit?

| File | Role | Edit directly? |
| --- | --- | --- |
| `multi-view/inventory.json` | Shared Pod IDs, labels, scope and state | Yes |
| `scripts/views.py` | View-specific objects, edges and placement rules | Yes, when changing the model |
| `multi-view/generated/request.json` | Generated request diagram source | No; regeneration replaces it |
| `multi-view/generated/ownership.json` | Generated ownership diagram source | No; regeneration replaces it |
| `multi-view/generated/scope.md` | Generated scope note and arrow legend | No |
| `docs/multi-view/*.svg` | Rendered images | No |

The inventory is an example-specific format. The generated JSON files are
iso-topology diagram documents. Neither is a Kubernetes resource manifest; do not
pass them to `kubectl apply`.

The compact layout accepts one to three Pods. IDs must be unique, labels contain
1–24 characters, and the generator reserves its fixed component IDs. This bound
keeps the example reviewable; it is not a renderer limit or a general layout solver.

## Run locally

You need Python 3.10 or later and an iso-topology CLI. The workflow pins the
renderer to commit `d9da59f4e810644db79b3623ae30a5e101bc63c9`.
Use that revision to reproduce the committed output; a different renderer version
may change layout or SVG bytes.

```bash
python3 -m unittest discover -s scripts -p test_views.py -v
python3 scripts/views.py
python3 scripts/views.py --check
ISOTOPO_BIN=/absolute/path/to/isotopo bash scripts/render-views.sh
```

The Python generator uses only the standard library. `--check` reports missing or
stale generated models without writing. The render script regenerates the models,
validates both, and redraws both SVGs. Review its validation output and the images.

## Make one edit and inspect both results

Rename one Pod in `inventory.json` without changing its ID. Then run the render
script and inspect:

```bash
git diff -- multi-view/inventory.json multi-view/generated docs/multi-view
```

Both generated documents should contain the changed label. The request view must
still connect Service to that Pod; the ownership view must still connect
ReplicaSet to it. Shared identity does not make those edges interchangeable.

You can also add a third Pod with a distinct ID. If three Pods are already present,
rename a label or remove one for the exercise. The generator updates the shared
replica list and recalculates this example's simple placement in both views.

To change a generated document by hand in Studio, **copy it outside the generated
directory first**. That copy becomes a separate authored model; it no longer
inherits changes from this inventory. Do not promise automatic round trips between
arbitrary canvas edits and this small generator.

## What CI does

The [shared-inventory workflow](../.github/workflows/multi-view.yml) runs the
propagation, drift-detection and identity tests, builds the pinned renderer,
generates both documents, validates them, and uploads the JSON/SVG bundle as
`shared-inventory-views`.

Pull requests produce an artifact and never push generated changes. On main, the
workflow commits only the generated view files and SVGs when they change. A
source-only inventory edit can therefore be reviewed through the PR artifact and
then receive its generated updates after merge. Branch protection may reject the
bot push; use the artifact and normal review process if that happens. The workflow
does not bypass branch rules.

## What this does not prove

The shared inventory prevents one specific maintenance error: representing the
same authored replica list with different IDs or labels in these two views. It
does not establish actual Service selectors, owner references, readiness,
scheduling, traffic, or cluster state. Those require evidence from your system.

Changing the generator can still introduce a modeling error. Keep its tests and
human review focused on the intended relationship meanings. Compare the diagrams
at their actual display size; use separate views when more detail makes them hard
to read.
