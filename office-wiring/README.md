# Check a cable move in a pull request

Build 02 moves from Access A, jack A08, to Access B, jack **B08**. Keep
every device in place and leave the other eight routes alone.

Both proposals connect Access B to Build 02. A topology check alone can miss
a wrong jack label. This example also pins the approved source and layout.

| Proposal | Endpoints | Cable label | Expected CI decision |
| --- | --- | --- | --- |
| [Wrong jack](proposals/wrong-jack.isotopo.json) | Access B → Build 02 | C17 · B07 | Reject |
| [Approved](proposals/approved.isotopo.json) | Access B → Build 02 | C17 · B08 | Pass |

## Inspect a completed run

[Pull request #3](https://github.com/NexusFox88/iso-topology-diagrams-example/pull/3)
contains both revisions. In the [rejected run](https://github.com/NexusFox88/iso-topology-diagrams-example/actions/runs/52262845699),
the endpoints pass but the label reads B07. The
[corrected run](https://github.com/NexusFox88/iso-topology-diagrams-example/actions/runs/52263121636)
keeps the same eight other routes and moves zero devices.

| B07 · rejected | B08 · approved |
| --- | --- |
| [![Plan with C17 marked B07](results/wrong-jack/after-top.svg)](results/wrong-jack/after-top.svg) | [![Plan with C17 corrected to B08](results/approved/after-top.svg)](results/approved/after-top.svg) |
| [Isometric SVG](results/wrong-jack/after-iso.svg) · [Receipt](results/wrong-jack/receipt.json) | [Isometric SVG](results/approved/after-iso.svg) · [Receipt](results/approved/receipt.json) |

The links above keep the exported drawings and decisions available after the
run artifacts expire. To reproduce the change with an interactive replay,
try the two revisions below.

## Try both revisions

Fork the repository and enable Actions in your copy. From the repository root,
make a branch and replace only the project file.

```sh
git switch -c check-c17
cp office-wiring/proposals/wrong-jack.isotopo.json office-wiring/network.isotopo.json
git add office-wiring/network.isotopo.json
git commit -m "Move Build 02 to Access B"
git push -u origin check-c17
```

Open a pull request against the main branch of your fork. In **Check the
C17 wiring change**, download **wiring-review** even when the check fails.
Extract the ZIP and open `index.html`. Select **Focus on cable endpoints**
to compare the devices at the same scale in each view. Open `player.html`
to replay the change.

Now fix the label on that branch.

```sh
cp office-wiring/proposals/approved.isotopo.json office-wiring/network.isotopo.json
git add office-wiring/network.isotopo.json
git commit -m "Correct the jack label to B08"
git push
```

The same check should pass. Close the practice PR without merging to keep
the original A08 baseline available.

## Use your own ticket

[The workflow](../.github/workflows/office-wiring.yml) pins the
[review action](https://github.com/NexusFox88/iso-topology-action/tree/a9dca61c8b09bdad2ec5ecd9bbd1c2d5c18c0b8f)
and the renderer by commit. It checks out the base and fetches the proposed
Git objects without checking out the proposed tree. The action reads
[the policy](policy.json) from the base. Only repository read access is
requested. It never posts comments.

Keep the policy and workflow under maintainer control. A change to the
workflow in a PR can change what runs. For enforcement, use a protected
required workflow and configure the check as required before merging.
Replace the lab's exact source digest when approving a different change.
See the [office network walkthrough](https://iso-topology.beauty/solutions/office-network)
for the distinction between drawing ports and physical jack labels.
