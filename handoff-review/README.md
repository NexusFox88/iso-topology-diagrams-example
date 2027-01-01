# Which handoffs actually made it into the log?

In the MAS Office headphone example, two agents look up prices. Both are supposed to send their findings to the checker. One finishes with the message “Handed over”. Only the other has a recorded handoff.

[Open the offline example](https://github.com/NexusFox88/iso-topology-diagrams-example/raw/refs/heads/main/handoff-review/example.html) · [Watch the walkthrough](walkthrough.mp4) · [See the original log](fixtures/01-staged-team.jsonl)

Save the HTML file and open it locally. The interactive example is a separate, scripted run through the [MAS Office](https://github.com/weixijia/mas-office) Node SDK. Select **#4** to see the checker send an offer back to retail. Select **retail → checker** to find both trips in the other direction, at #2 and #5.

![The extra trip back to retail has a dashed arrow. The two forward trips share one solid arrow.](return.png)

- **Blue** means the plan and the log agree on this direction.
- **Gray** means the plan lists the route but there is no matching handoff event. The team might have passed a result another way.
- **Dashed orange** means the log contains a handoff outside the explicit plan.

Choose a sequence number or route with the mouse or keyboard. Escape clears the selection. The diagram switches to a vertical layout on narrow screens. Save the full SVG or the editable iso-topology project in the layout you are viewing. The exported project can also switch to an isometric view in Studio.

## Review a log

This independent exporter runs only when invoked. It works with a copy of a workspace log and leaves the MAS Office panel and workspace untouched. Use Node 24 and iso-topology v0.36.0. If you already have the repository, start in this directory.

```sh
npm ci --ignore-scripts --no-audit --no-fund
go install github.com/NexusFox88/iso-topology/cmd/isotopo@v0.36.0
export PATH="$(go env GOPATH)/bin:$PATH"

node review.js fixtures/01-staged-team.jsonl headphones.html
node review.js fixtures/02-dynamic-and-failure.jsonl research.html
node review.js --demo rehearsal.html
npm test
```

With the tools installed, generation works offline. For a real project, choose a **new** file outside the workspace.

```sh
node review.js /path/to/project/mas/events.jsonl my-review.html
```

If the file covers multiple runs, the command lists the opening sequence numbers. Pass the one to inspect as a third argument, for example `node review.js events.jsonl run-21.html 21`. The report covers that `run.started` through the event before the next start. Interleaved run IDs are rejected. The source log may change as the team works. Generate a new report for each snapshot.

## What qualifies as evidence?

| Input | Planned routes | Logged handoffs | Log-only routes |
| --- | ---: | ---: | ---: |
| Upstream headphone fixture | 3 | 1 | 0 |
| Upstream dynamic team fixture | 0 | 1 | 1 |
| Scripted SDK rehearsal | 3 | 5 | 1 |

The exporter uses the SDK to read sequence order. It takes explicit `handsTo` values from the latest declared structure at the start of the run. A missing `handsTo`, implicit lead default, later registration, parent, command, status or chat message creates no plan edge. Only `handoff` records count. A newly observed agent can appear without a prior declaration. An unknown planned target stops the export.

The report contains agent IDs, directed pairs, sequence numbers and the opening and closing sequence bounds. Review IDs before sharing. Prompts, names, reasons, results, raw payloads and the local path stay out of the report. The diagram is a snapshot. Manual edits in Studio do not modify the evidence.

The example targets small teams. It rejects self-handoffs, malformed records, duplicate sequence numbers, more than 50,000 events, more than 24 agents or more than 48 routes. Large layouts may require scrolling. The report checks that both projections of the plan for wide and narrow screens have the expected nodes, arrows, directions and line styles.

Studio v0.36.0 can draw oversized arrowheads in its interactive preview. Saved SVGs and the standalone report are unaffected. See [the Studio fix](https://github.com/NexusFox88/iso-topology/pull/95).

To remove this example, delete its local directory and any reports you created. There is no server, hook or change to MAS Office to undo.

## Sources

The two JSONL files are unchanged copies from the [MAS Office conformance suite](https://github.com/weixijia/mas-office/tree/5a768ecac2260ba4cb21c5450593ad1b7d190041/spec/conformance) under its [MIT license](fixtures/LICENSE). The rehearsal runs [sample.js](sample.js) against `mas-office@0.3.0` with a temporary filesystem workspace. It demonstrates a controlled event sequence. No live agents or store accounts are involved.
