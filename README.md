# Editable architecture, kept current by CI

A small, working iso-topology example: edit `architecture.yaml`, push the change,
and GitHub Actions redraws `docs/architecture.svg`. This repository contains working examples
maintained by the iso-topology team.

![Service architecture](docs/architecture.svg)

[Check which hosts lose their uplink during a switch shutdown](switch-window/) · [Add Redis without moving 24 existing nodes](cache-change/)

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
