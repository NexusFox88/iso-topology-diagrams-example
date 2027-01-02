# Flat and isometric architecture diagrams from one project

Start with the plan to check an arrow. Switch to 2.5D to see where the components sit.
Each pair below comes from one editable iso-topology project. Click either drawing to enlarge it.

[Run the checks](#verify-both-views) · [Hand a saved layout to Claude Code](../cloud-handoff/claude-code.md)

## Kubernetes Service

**Can a request reach either Pod?** Follow Client → Service. The branches are eligible backends. A request goes to one Pod. The Service is a logical destination, not an extra process on the packet path.

| Plan | Isometric |
|:---:|:---:|
| [![Kubernetes Service in plan view](kubernetes-top.svg)](kubernetes-top.svg) | [![Kubernetes Service in 2.5D](kubernetes-iso.svg)](kubernetes-iso.svg) |

[Editable project](kubernetes.isotopo.json) · [Download JSON](https://raw.githubusercontent.com/NexusFox88/iso-topology-diagrams-example/main/two-views/kubernetes.isotopo.json) · [Plan SVG](kubernetes-top.svg) · [Isometric SVG](kubernetes-iso.svg)

## Office network

**Does Build 02 have a second uplink?** Follow the orange C17 cable back to B08 on Access B. Build 02 has no second uplink in this drawing. The two NAS links belong to a different device.

| Plan | Isometric |
|:---:|:---:|
| [![Office network in plan view](network-top.svg)](network-top.svg) | [![Office network in 2.5D](network-iso.svg)](network-iso.svg) |

[Editable project](../atlas/office-network-office-network/diagram.isotopo.json) · [Download JSON](https://raw.githubusercontent.com/NexusFox88/iso-topology-diagrams-example/main/atlas/office-network-office-network/diagram.isotopo.json) · [Plan SVG](network-top.svg) · [Isometric SVG](network-iso.svg)

## Data quality pipeline

**Can a rejected order change reported revenue?** The reject path terminates at Quarantine. Only curated orders feed Revenue BI and Risk features. A direct edge from the raw log to either consumer would bypass the gate.

| Plan | Isometric |
|:---:|:---:|
| [![Data quality pipeline in plan view](data-top.svg)](data-top.svg) | [![Data quality pipeline in 2.5D](data-iso.svg)](data-iso.svg) |

[Editable project](data.isotopo.json) · [Download JSON](https://raw.githubusercontent.com/NexusFox88/iso-topology-diagrams-example/main/two-views/data.isotopo.json) · [Plan SVG](data-top.svg) · [Isometric SVG](data-iso.svg)

## Google Cloud event pipeline

**Does the archive receive a copy from BigQuery?** Follow Pub/Sub across the project boundary. Dataflow writes to both BigQuery and Archive. Both branches start at the same processor.

| Plan | Isometric |
|:---:|:---:|
| [![Google Cloud event pipeline in plan view](gcp-top.svg)](gcp-top.svg) | [![Google Cloud event pipeline in 2.5D](gcp-iso.svg)](gcp-iso.svg) |

[Editable project](../atlas/cloud-gcp-pipeline/diagram.isotopo.json) · [Download JSON](https://raw.githubusercontent.com/NexusFox88/iso-topology-diagrams-example/main/atlas/cloud-gcp-pipeline/diagram.isotopo.json) · [Plan SVG](gcp-top.svg) · [Isometric SVG](gcp-iso.svg)

## Azure read paths

**Which backend feeds the search index?** The solid lines are Web App reads. The dotted arrows show Azure SQL feeding Redis and Cosmos DB feeding the search index. An index refresh is a separate path from a search request.

| Plan | Isometric |
|:---:|:---:|
| [![Azure read paths in plan view](azure-top.svg)](azure-top.svg) | [![Azure read paths in 2.5D](azure-iso.svg)](azure-iso.svg) |

[Editable project](../atlas/field-notes-azure-reads/diagram.isotopo.json) · [Download JSON](https://raw.githubusercontent.com/NexusFox88/iso-topology-diagrams-example/main/atlas/field-notes-azure-reads/diagram.isotopo.json) · [Plan SVG](azure-top.svg) · [Isometric SVG](azure-iso.svg)

## Verify both views

Use Node 20+, Python 3.10+ and a checkout of this example repository. Run from the root.

~~~sh
npm install -g @nexusfox88/iso-topology@0.36.0
python3 -m pip install PyYAML==6.0.2
python3 two-views/check.py
python3 -m unittest discover -s two-views -v
~~~

The check compares each SVG's part IDs and directed endpoint pairs against the source,
including repeated connections. It also compares the output bytes to the saved previews.
Try replacing Pod B with a second edge to Pod A. The edge count stays at three, but
the check rejects that drawing. Group IDs count as parts. For a port-level assertion
use the [cable change](../office-wiring/try.md).

### Edit a copy

~~~sh
cp two-views/kubernetes.isotopo.json trial.isotopo.json
isotopo studio trial.isotopo.json
~~~

Rename Pod B to Canary in Studio, save the copy and stop the local server.
Render that saved file twice.

~~~sh
isotopo render --no-repair --projection top trial.isotopo.json trial-plan
isotopo render --no-repair --projection iso trial.isotopo.json trial-iso
~~~

Open topology.svg in each directory. Both drawings should say Canary.
To refresh committed previews after an intentional source edit, run
~~~sh
python3 two-views/check.py --write
~~~
Review the source change separately. An accurate drawing of an incorrect design
will still pass the projection check.

The iso-topology maintainers created these teaching examples. See [artwork credits](../atlas/ARTWORK.md)
and the [font license](../atlas/SourceSansPro-OFL.txt). The Kubernetes mark uses Simple Icons.
The [Kubernetes](https://github.com/NexusFox88/iso-topology/blob/c75c99f8929d15e9a00cd6ad927707d9c9598f1b/docs/assets/plates/kubernetes-request.isotopo.json)
and [data](https://github.com/NexusFox88/iso-topology/blob/c75c99f8929d15e9a00cd6ad927707d9c9598f1b/docs/assets/plates/data-pipeline.isotopo.json)
sources come from the main repository. The Service omits a face effect that only applies to boxes.
