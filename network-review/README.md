# Two spines, one last cable

A maintenance ticket asks for **Spine A → Leaf A** to go offline. An agent
removes one link. Five remain. Can Rack 01 still reach the network?

| Trace the links in plan view | Locate the rack in 2.5D |
|---|---|
| ![Both spines reach Leaf A, which has a single path to Rack 01](https://iso-topology.beauty/assets/solutions/fabric-plan.png) | ![Rack 01 sits behind the blue Leaf A switch on the right](https://iso-topology.beauty/assets/solutions/fabric.png) |

Both exports come from [fabric.isotopo.json](fabric.isotopo.json).
[Compare them at full size](https://iso-topology.beauty/solutions/data-center-network).

## Check the two proposals

| A · Take one uplink offline | B · Disconnect the rack |
|---|---|
| [![Spine B still reaches Leaf A and Rack 01](results/uplink/top/topology.svg)](results/uplink/top/topology.svg) | [![The white link to Rack 01 is gone](results/rack/top/topology.svg)](results/rack/top/topology.svg) |
| [2.5D view](results/uplink/iso/topology.svg) · [Project](results/uplink/after.isotopo.json) · [Source diff](results/uplink/source.diff) · [Review](results/uplink/review.txt) | [2.5D view](results/rack/iso/topology.svg) · [Project](results/rack/after.isotopo.json) · [Source diff](results/rack/source.diff) · [Review](results/rack/review.txt) |

These snapshots came from [the first CI replay](https://github.com/NexusFox88/iso-topology-diagrams-example/actions/runs/51581519212).
The workflow compares them with a fresh replay on the pinned CLI.

## Replay both edits

From the root of this repository, with Python 3.9+, Node.js 20+ and tar available, run

```sh
npm install -g @nexusfox88/iso-topology@0.28.0
python3 network-review/check.py
```

Open `tmp/network-review/uplink/` and `tmp/network-review/rack/`.
Each contains the edited project, the YAML diff, the review and both
`top/topology.svg` and `iso/topology.svg`. The replay creates two alternative
changes from the original project. It leaves the original alone.

| Removed connection in the review | What the drawing now shows | Ticket |
|---|---|---|
| `spine_a.port-right → leaf_a.port-left` | Spine B still reaches Rack 01 via Leaf A | Matches |
| `leaf_a.port-right → rack_a.port-left` | Both upstream paths end at Leaf A | Reject |

Both edits preserve five routes and move zero saved nodes. Read the port pair.
The ticket rule lives in [check.py](check.py). The CLI reports changes and
flags uncertain clearance in the isometric view. Inspect the SVG for occlusion.
Live reachability and physical ports need separate checks.

## Review your agent's edit in Git

In a clean clone, ask your coding agent to make one change on a branch.

```text
Edit network-review/fabric.isotopo.json. Remove only Spine A → Leaf A.
Keep every node in place and leave the other five connections alone.
Render both projections with iso-topology and show me the removed ports.
Leave the edit uncommitted.
```

Read the committed version from Git and compare it with the working file.

```sh
mkdir -p tmp
git show HEAD:network-review/fabric.isotopo.json > tmp/base.isotopo.json
python3 network-review/check.py tmp/base.isotopo.json network-review/fabric.isotopo.json
```

Inspect `tmp/network-review/candidate/source.diff` for unrelated label or style
edits. The check covers node changes reported by the CLI, connections and
preserved routes. If you adjust the drawing in local Studio, save it and rerun
the check before committing.

[GitHub Actions](../.github/workflows/network-review.yml) compares a pull
request with its base and attaches the two SVGs, source diff and review even
when the ticket check rejects the cable. This exercise models a single ticket.
For another network, change the expected ports and counts in the check.
