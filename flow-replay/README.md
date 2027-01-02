# Two questions to ask of a graph

- [Does cancelling an order always send a refund?](understand-anything/) Follow the code into a parallel group, then compare the two ways out of the balance check.
- [Which chat owns the worker I'm looking at?](agent-panorama/) Follow a worker back to a question without losing the other handoff.

Each folder includes a screen recording, an HTML file you can open offline and the input for every scene. These are independent prototypes. Neither requires installing a plugin or connecting to a workspace.

## Rebuild both examples

Use Node 24, Go 1.26 and a local Chromium installation provided by Playwright. From the root of this checkout run the following in a POSIX shell.

```sh
cd flow-replay
export GOBIN="$(mktemp -d)"
go install github.com/NexusFox88/iso-topology/cmd/isotopo@v0.36.0
export CLI="$GOBIN/isotopo"
npm ci --ignore-scripts --no-audit --no-fund
npx --no-install playwright install chromium
npm run build
npm test
```

If you already have isotopo 0.36.0, set `CLI` to its absolute path and skip the Go install. To edit the drawing, open a copy of a project in Studio. Rebuilding replaces the generated files in both example folders.

```sh
cp understand-anything/refund.isotopo.json /tmp/my-refund.isotopo.json
"$CLI" studio /tmp/my-refund.isotopo.json
```

## What belongs in the host

[The adapters](src/adapters.mjs) take plain data. Run them before choosing a renderer. A host can use the returned node IDs and edges for its existing inspector. [The build](src/render.mjs) assigns positions for these particular stories and renders both projections through the Node SDK. Changing the number or arrangement of nodes requires revisiting those positions. The [React viewer](src/app.jsx) adds the controls, path highlighting and source inspector. Opening a project in Studio gives you the diagram geometry and labels. The player controls live in the HTML.

Use reviewed inputs only. The build embeds text, identifiers and links in a portable file. Never ship real prompts, workspace paths or session data in public reports. Opening source links requires internet access.

[Checks](src/verify.mjs) reopen seven projects, compare fourteen SVG renders with a fresh build, then exercise the standalone pages offline at 390, 1024 and 1440 pixels. [Adapter tests](src/adapters.test.mjs) cover incomplete data and ambiguous paths.

[Third-party notices](THIRD_PARTY.txt) cover source excerpts, fixtures, marks, libraries and fonts. The project names identify the upstream use cases.
