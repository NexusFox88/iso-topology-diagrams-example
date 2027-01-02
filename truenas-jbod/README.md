# Which SAS hop do bays 02 and 05 share?

Two shelves report a fault on the same controller. Bay 02 has a **failed** member. Bay 05 has a **missing** member one expander farther down the chain. Both bays still have an active path through the other controller.

[Download the offline report](https://raw.githubusercontent.com/NexusFox88/iso-topology-diagrams-example/main/truenas-jbod/core/index.html) · [Wiring plan](core/plan.svg) · [Isometric view](core/iso.svg) · [Editable project](core/fabric.isotopo.json) · [MP4](walkthrough/bay05.mp4)

![Follow two affected paths, switch to isometric, then compare both controllers on bay 05. Cable tags in this walkthrough are illustrative.](walkthrough/bay05.gif)

The walkthrough uses browser screenshots of the [example patch list](survey/index.html). Tags A01–B02 and socket names are illustrative. The [unannotated report](core/index.html) uses only the synthetic CORE fixture from [TrueNAS JBOD UI](https://github.com/gcs8/truenas-jbod-ui/issues/937). This is an independent, off-box example maintained by the iso-topology team.

## Try it without installing anything

Save a report as an HTML file and open it locally. If your browser displays the source, use **Save link as** or run the following command.

```sh
curl -fL https://raw.githubusercontent.com/NexusFox88/iso-topology-diagrams-example/main/truenas-jbod/survey/index.html -o sas-report.html
```

1. Select **Affected paths**. Both routes use the first hop out of mpr1. Only one continues to level 2.
2. Switch to **Isometric**. The same routes stay highlighted.
3. Select **05** on the second shelf. Compare **mpr1** with **mpr0**. Snapshot slot 05 maps to local MPR slot 1 in this fixture. Neither number identifies a disk across snapshots.
4. Check **PHY evidence** for the exact pairs. **All paths** clears the filter.

| Snapshot | Report | Plan | Isometric | Studio project | Evidence |
| --- | --- | --- | --- | --- | --- |
| CORE, two shelves | [HTML](core/index.html) | [SVG](core/plan.svg) | [SVG](core/iso.svg) | [JSON](core/fabric.isotopo.json) | [JSON](core/evidence.json) |
| Same snapshot with example rear sockets | [HTML](survey/index.html) | [SVG](survey/plan.svg) | [SVG](survey/iso.svg) | [JSON](survey/fabric.isotopo.json) | [JSON](survey/evidence.json) |
| SCALE, parent-side PHYs only | [HTML](scale/index.html) | [SVG](scale/plan.svg) | [SVG](scale/iso.svg) | [JSON](scale/fabric.isotopo.json) | [JSON](scale/evidence.json) |

## What the snapshot establishes

![Two HBAs and two levels of expanders. The first hop on mpr1 carries both affected members.](core/plan.svg)

| Hop on mpr1 | Reported PHY pairs | Members crossing this hop |
| --- | --- | --- |
| HBA → L1 (…0e11) | 0→32, 1→33, 2→34, 3→35 | 1 fail, 1 missing, 6 passive |
| L1 → L2 (…0e12) | 28→0, 29→1, 30→2, 31→3 | 1 missing, 3 passive |

Bay 02 branches off before the cascade. A fault confined to the second hop cannot explain both observations. The shared hop narrows the search, but the snapshot cannot identify a failed cable, connector or disk. Passive members remain separate from failures. The first hop here is ×4, distinct from the ×8 system described in the issue.

The solid bands show reported lanes. Rates are per PHY. Dotted lines group bay members behind an expander. Positions show topology rather than measured chassis geometry. On SCALE, **?** preserves an unread remote PHY. There is no inferred pairing or bay assignment.

## Reproduce on a workstation

Use Node.js 20+ and isotopo v0.36.0 on PATH. The commands below install the renderer in a temporary directory using Go 1.26. Skip the three GOBIN/PATH lines if you already have that version.

```sh
git clone --depth 1 https://github.com/NexusFox88/iso-topology-diagrams-example.git
cd iso-topology-diagrams-example/truenas-jbod
export GOBIN="$(mktemp -d)"
go install github.com/NexusFox88/iso-topology/cmd/isotopo@v0.36.0
export PATH="$GOBIN:$PATH"
npm ci --ignore-scripts
npm test
npm run verify
```

The replay regenerates the project, JSON evidence, both SVGs and HTML for all three cases in a temporary directory. It compares all 15 files byte for byte. To keep the outputs, use fresh directories.

```sh
node export.mjs fixtures/core.json out-core
node export.mjs fixtures/core.json out-survey fixtures/example-survey.json
node export.mjs fixtures/scale.json out-scale
```

## Connect a snapshot

1. Supply one available `SasFabricSnapshot` or a JSON object with a single `fabric` property. Use a trusted, sanitized copy on a workstation. The adapter has no NAS connection or credentials. Exports can contain hardware IDs and inventory labels. Review them before sharing.
2. [fabric.mjs](fabric.mjs) follows controller and expander parent links, joins the two enclosure observations, and verifies the bay trace against device and path states. Missing or contradictory evidence leaves a gap and suppresses shared-hop inference. No joins across separate captures.
3. [engine.mjs](engine.mjs) opens one project with the [Node SDK](https://www.npmjs.com/package/@nexusfox88/iso-topology-sdk) and renders top and iso projections. [artwork.mjs](artwork.mjs) paints the drive faces and PHY bundles on those surfaces and checks connector endpoints. [viewer.mjs](viewer.mjs) embeds both views, controls and evidence in one offline file.
4. Open `fabric.isotopo.json` in Studio to edit the underlying geometry, labels, ports and connectors. The CLI also writes the two original SDK renders as `sdk-plan.svg` and `sdk-iso.svg`. Bay indicators, path filters and patch labels belong to the adapter. Regenerate them from the snapshot. A manual drawing edit does not change the evidence.

### Optional rear patch list

Copy [example-survey.json](fixtures/example-survey.json) and set `kind` to `operator`. Use the hop ID in `evidence.json`, a unique tag up to ten characters, site-wide source and destination socket labels, and explicit PHY pairs. [survey.mjs](survey.mjs) rejects duplicate endpoints, overlapping claims and pairs absent from the reciprocal rows. It cannot authenticate a physical label. A tag appears on a straight hop only if one record covers the whole group. Split mappings stay in the table.

### Coverage and provenance

Detailed trays require two symmetric controller chains, matched enclosures, unique global slots and up to 24 observed bays per enclosure. Other supported trees show the backbone only. Bent links use the evidence table for width. Dense fan-outs may raise a layout warning. Cycles, ambiguous parents, a missing backbone and more than 64 controllers plus expanders are rejected. No live counters, history, pool membership or real hardware were used.

Inputs come from the upstream [synthetic fixtures at 0f4b0c0](https://github.com/gcs8/truenas-jbod-ui/tree/0f4b0c0e9b2ee7beeff9f40f2f61abf0e885be6c/tests/fixtures/sas_fabric) under their [MIT license](fixtures/LICENSE). Use `core_cascade.fabric` from `topology_fabric.json` and the `cascade3-top` entry's `fabric` from `topology_generality.json`. The example survey is separate. The adapter follows this repository's [Apache-2.0 license](../LICENSE). [Source Sans Pro terms](SourceSansPro-OFL.txt) apply to fonts embedded by the renderer.
