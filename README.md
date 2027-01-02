# Editable architecture, kept current by CI

A small, working iso-topology example: edit `architecture.yaml`, push the change,
and GitHub Actions redraws `docs/architecture.svg`. This repository contains working examples
maintained by the iso-topology team.

[Compare flat and isometric diagrams](two-views/) for Kubernetes, an office network, a data pipeline, Google Cloud and Azure. [Test a Claude Code handoff](cloud-handoff/claude-code.md) where one connection can change and four must stay put.

[Run five more examples](cases/) with Quarkus Dev UI, Excalidraw, Jaeger traces, Drizzle migrations and Google ADK.

[Embed two views in a service page](graph-view/) · [Trace the payment event](network-events/EVENTCATALOG.md) · [Move reporting reads to Replica while Orders keeps writing to Primary](https://nexusfox88.github.io/iso-topology/?example=replica&utm_source=github&utm_medium=example&utm_campaign=replica)

![Service architecture](docs/architecture.svg)

[Explore 20 editable diagrams](atlas/) · [Follow Kafka messages across two views](shop/) · [Test a one-pixel move, a cross-zone write and a SQL bypass](field-tests/)

[Which SAS hop do two shelves share?](truenas-jbod/) · Trace a failed path and a missing path from a TrueNAS JBOD UI snapshot. [Watch the 14-second replay](truenas-jbod/walkthrough/bay05.gif).

[Follow a Medusa cancellation into its refund branch](flow-replay/understand-anything/) · [Find the chat responsible for an Orca worker](flow-replay/agent-panorama/). Both examples include offline replays and editable projects.

[Check a cable move and replay a WAN outage](network-events/) · [Export an EventCatalog payment flow to Mermaid, SVG or PNG](network-events/EVENTCATALOG.md)

[Which handoffs were logged?](handoff-review/) · Compare an MAS Office team plan with its event log, then follow a return trip back to the sender.

[Did we charge twice?](webhook-replay/) · Replay the same payment after a timeout and see when a second write is safe.

[Inspect a running Quarkus app](quarkus-arch/) · Follow ParcelStore’s H2 dependency in two views, change a CDI injection and compare the next build.

[Check C17 against its work order](diagram-reviews/) · [Compare two versions of OrderCreated or replay a retry](field-reviews/) · Both examples download a pinned release and verify its checksum.

[Which Start calls Worker.Run?](caller-review/) · Read two hops of GoGraphCtx evidence, including an inferred interface call and a retry cycle.

[Review a cable in Crit](crit-review/) · Select a connection in either view and comment on its exact YAML lines.

[Why did this spec run again?](spec-impact/) · Compare RSpec Tracer predictions with the actual tests run after three independent edits.

## Try an edit

Drag a component and compare the plan and isometric views in your browser. Save the project to keep both in sync.

[AWS online editor](https://nexusfox88.github.io/iso-topology/aws/) · [Trace a cross-zone write](aws-editor/) · [Azure](https://nexusfox88.github.io/iso-topology/azure/) · [Google Cloud](https://nexusfox88.github.io/iso-topology/gcp/) · [Office wiring](https://nexusfox88.github.io/iso-topology/network/)

Already have a draw.io file? [Check a queue insertion in GitHub Actions](drawio-review/) without converting the drawing.

## Explore the diagram in your editor

[Install iso-topology in VS Code](https://marketplace.visualstudio.com/items?itemName=NexusFox88.iso-topology). Open `architecture.yaml` and run **iso-topology: Open Preview to the Side**. Click a service to find its definition. For a change you can review, [move cable C17](office-wiring/try.md) and compare its two endpoints.

[VS Code walkthrough](https://iso-topology.beauty/integrations/vscode) · [Cursor](https://iso-topology.beauty/integrations/cursor) · [Obsidian vault](https://iso-topology.beauty/integrations/obsidian)

## Try a review

These exercises come from the iso-topology maintainers. Use the supplied
files under [Apache-2.0](LICENSE). Third-party marks belong to their owners.
[Report a mismatch](https://github.com/NexusFox88/iso-topology/issues) with a public
reproducer, the version and what you observed. No account is needed to download.

- **AWS · 5 min.** [Open both slides and the project](https://nexusfox88.github.io/iso-topology/files/7a54f0c031b5440b3ba4d6cf82bf5d30726f28824dc07051794df0794b607487/aws-briefing.zip). Cover slide 2. Which write crosses zones? If the primary becomes unavailable, which direction does the replication arrow show before failover? [Check the two views](https://iso-topology.beauty/guides/agent-isometric-cloud-architecture).
- **Claude Code · guided edit.** [Compare the draft, Studio save and reviewed change](https://nexusfox88.github.io/claude-code-architecture-diagrams/). [Clone the command and MCP setup](https://github.com/NexusFox88/claude-code-architecture-diagrams) to run `/move-reads` locally. The check rejects writes to the replica.
- **Claude Code · 15 min.** [Unpack the inputs](https://nexusfox88.github.io/iso-topology/files/51884a6aa263e1d21a1b8994c9acd7be63bd558979d7da768153f3fdce7571f9/handoff.zip). Start in an empty folder with only `topology.tf` and `application.json`. Ask the first session to diagram them. Rename Reports to Insights, drag it and lock it in Studio. Give a second session only the saved project. [Move the query](https://iso-topology.beauty/guides/claude-code-architecture-diagram#continue-from-a-saved-cloud-diagram). Check the order write, label and lock. [Offline replay](cloud-handoff/) uses no model.
- **Editor · 10 min.** [Download the task files](https://nexusfox88.github.io/iso-topology/files/de14e73132f05393f807c2e0c72d7006b9aa11a17a3159d8534e6f47061aac26/reviewer-v2.zip). [Insert a queue](https://iso-topology.beauty/articles/edit-architecture-diagrams-with-ai), then grade your copy. Compare your verdict with the moved worker, incorrect destination and misplaced order write in `answers/`. [Run the checker](https://iso-topology.beauty/evaluation).

## Which file should I send?

| Who asked? | Open this first | What to check |
| --- | --- | --- |
| A manager asking why writes cross zones | [AWS slides and project](https://nexusfox88.github.io/iso-topology/files/7a54f0c031b5440b3ba4d6cf82bf5d30726f28824dc07051794df0794b607487/aws-briefing.zip) | Follow API B to the writer on slide 2. |
| An installer moving a server cable | [Rack drawings and patch list](https://nexusfox88.github.io/iso-topology/files/738a4c143fd6f1f94b8bee6651461edfebf437517ed8b42a569647303ac1e17e/rack-briefing.zip) | C17 moves from A08 to B08. Leave eth0 connected. |
| An operator planning a switch shutdown | [Offline rehearsal](https://iso-topology.beauty/guides/switch-shutdown) | Compare the unplugged state with the [approved inventory](switch-window/). |
| Support asking why the return page loaded before the order existed | [Five views of checkout](https://nexusfox88.github.io/iso-topology/files/9fe5677364a4f5de0fab0126a0dda1bbfb7302ad8bdc3ca2d02166d875e52dc3/payment-views.zip) | Open views.html. Follow the customer and the payment event separately. |
| A developer resuming a saved diagram | [Reporting replica](cloud-handoff/) | Keep the locked Insights node and change only its read path. |
| A reviewer checking an agent edit | [Redis replay](cache-change/) | [Check the missing service](https://iso-topology.beauty/guides/add-cache-without-reflow) and preserve the original 24 positions. |

[Editor and SDK downloads](https://github.com/NexusFox88/iso-topology-diagrams-example/releases/tag/handoff-preview.1) · [Install the CLI](https://iso-topology.beauty/getting-started/01-install)

## Can a correct connection still fail review?

[Try the 60-second cable check](office-wiring/try.md) · [中文练习](office-wiring/try.zh-CN.md) · [Watch the review](https://github.com/NexusFox88/iso-topology-diagrams-example/releases/download/office-c17-preview.1/C17.mp4)

[Move cable C17 from Access A to Access B](office-wiring/README.md).
Two proposals connect the same devices. Only one names the correct jack.
The read-only workflow compares both drawings with the ticket on the base branch.

[Keep both changes when two editors save the same project](office-wiring/recover.md) · [双编辑器冲突恢复](office-wiring/recover.zh-CN.md)

## Which cable did the agent remove?

[Replay a network change in Git](network-review/README.md). One project renders
a flat topology for checking links and a 2.5D diagram for locating racks.
Both proposed edits remove one cable. Only one leaves Rack 01 connected.

## Try a change

1. Fork this repository and enable Actions. Change the API label in
   `architecture.yaml` to the name of your service.
2. Open a pull request. CI builds the pinned renderer and attaches the updated
   SVG as `architecture-svg`; inspect that artifact before merging.
3. After merging, the main-branch workflow commits the regenerated image. Reload
   this README and check that the label matches your source.

Fork pull requests never push changes. Branch protection may reject the bot's
main-branch update; in that case download the artifact and commit it through your
normal review process. The workflow does not bypass repository rules.

## Keep multiple views consistent

The [shared-inventory example](multi-view/README.md) generates a Kubernetes
request view and an ownership view from one Pod list. Change an ID or label once,
then regenerate both JSON documents and SVGs. Its separate workflow tests shared
identity and drift detection and attaches both views to pull requests.

This example-specific generator is included in the repository; it is not an
automatic cluster-import or cross-view synchronization feature of the renderer.

## Local workflow

Install the renderer from the pinned revision in `.github/workflows/diagrams.yml`,
then run `scripts/render.sh`. Or set `ISOTOPO_BIN=/absolute/path/to/isotopo`.
Retain both the YAML and SVG in Git. Use `isotopo serve architecture.yaml` for
local Studio; parseable source edits automatically save to the bound file.

- [Try without installing](https://nexusfox88.github.io/iso-topology/)
- [Renderer and license](https://github.com/NexusFox88/iso-topology)
- [Workflow evidence](https://iso-topology.beauty/evaluation)

Apache-2.0. No credentials, source uploads, or model API calls are needed to render.
