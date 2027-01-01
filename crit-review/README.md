# Review a cable in Crit

Did C17 land on B08? Pick the cable, check its ports and leave a comment on the exact YAML lines in [Crit](https://github.com/tomasz-tomczyk/crit). Pick a comment from Crit to see the cable it refers to in plan or isometric view. Your draft stays with the cable when you switch.

![A Crit comment about B08 beside the selected C17 cable and its highlighted YAML label](workspace.png)

## Try it locally

Use Go 1.25 or newer and the [Crit v0.25.1 CLI](https://github.com/tomasz-tomczyk/crit/releases/tag/v0.25.1) on your PATH. This is an independent example maintained by iso-topology. It runs beside the unmodified Crit binary.

```sh
git clone --depth 1 https://github.com/NexusFox88/iso-topology-diagrams-example.git
cd iso-topology-diagrams-example/crit-review
go install .
crit office.isotopo.yaml
```

Leave the review open. In another terminal **in the same directory**, run the installed viewer.

```sh
bin=$(go env GOBIN)
"${bin:-$(go env GOPATH)/bin}/crit-review" office.isotopo.yaml
```

1. Open the loopback URL printed by the viewer. Select a line with the mouse, use Tab and Enter, or pick the connection by line number when cables overlap.
2. Select **C17 · B08**, open **YAML**, then switch to **Plan**. Both views point to the [same block on lines 1093–1105](office.isotopo.yaml#L1093-L1105). Check the ports before adding a comment.
3. Choose **Add comment to Crit**. Open Crit's review tab and navigate to the comment. The returned ID comes from `crit comments --json`. Repeating the same text on that block reuses the existing comment while it is listed.
4. Stop the viewer with Ctrl+C. Finish or discard the review in Crit. For an example with one-line entries, repeat both commands using [service.isotopo.yaml](service.isotopo.yaml).

## Follow a comment back to a cable

During the office review, add a line comment in Crit or run this in the same directory.

```sh
crit comment office.isotopo.yaml:1100 "The patch list says B09. Can you check the label before we move C17?"
```

Click **Refresh**, choose **C17 · B08** and click **L1100** to inspect the label. Use **Next comment** to walk through comments across connections. An open viewer reads comments at startup, after submitting a comment and when you refresh. It doesn't poll Crit.

The viewer shows top-level line comments, including resolved ones. A range must fit inside one connector and its original lines must match uniquely in the current file. A note on a repeated `from` line stays in Crit. Check the count of other line comments there. File comments, replies and resolution controls stay in Crit too. For reviews over 1,024 comments or 8 MiB of comment JSON, use Crit directly.

## What gets saved

The viewer renders the same file twice in memory. It checks each SVG connection index and direction against the parsed YAML, then checks that each excerpt parses back to the same mapping. To add a comment, the browser sends the connection index and comment text. The viewer supplies the path, range and quote to `crit comment` and verifies the saved anchor, text and ID through Crit's CLI. Your source file stays untouched.

- Use **one active single-file review**, with the same relative path in both commands. File changes or a closed or replaced session require restarting the viewer. Drafts only live in that tab. If the file changes during a write, check the comment in Crit before retrying. The two processes cannot lock a source edit and a comment together.
- Use trusted local `.isotopo.yaml` files with one composite scene and a block list of explicit connectors. Each entry must start on its own line. Limits are 256 KiB of UTF-8 source, 256 connections and 8 MiB per rendered SVG. Static built-in glyph references are supported. Packed projects, external assets, YAML aliases, motion and ambiguous source ranges fall back to reviewing the source in Crit.
- The viewer binds to 127.0.0.1 on a random port. Keep its URL private. It does not upload or share reviews. Crit controls review storage. A shared Crit page will not embed this viewer.

## Reproduce the checks

```sh
go vet ./...
go test -race ./...
bin=$(go env GOBIN)
python3 verify.py "$(command -v crit)" "${bin:-$(go env GOPATH)/bin}/crit-review"
```

The Python 3 check runs both installed binaries in temporary workspaces on macOS or Linux. It checks LF and CRLF, a service diagram, parallel and reverse links, and a shifted source block. Each run verifies concurrent submissions, duplicate prevention, incoming line comments, a stale file and a stopped session. The parallel case checks that a repeated port line never picks the wrong cable.

The [office network](https://github.com/NexusFox88/iso-topology/blob/v0.36.0/docs/assets/office-network/office-network.yaml) and [service map](https://github.com/NexusFox88/iso-topology/blob/v0.36.0/integrations/examples/service-map/service.yaml) come from iso-topology. See [Apache 2.0](LICENSE) and the [embedded font license](FONT-LICENSE.txt).
