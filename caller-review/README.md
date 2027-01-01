# Which Start calls Worker.Run?

You're changing the retry policy for a Go worker. Searching for `Start` turns up two functions. One calls the worker directly. The other accepts any implementation of `Runner`. Should you run the same tests for both?

![Two hops of callers. The API calls Worker.Run directly. The app goes through the Runner interface. Worker.Run and Retry call each other.](expected/review.svg)

Read the arrows from caller to callee. The file location under a symbol points to its **definition**. An edge marked **L18** starts at the caller and points to the call made on line 18.

- [api.Start](retry/api/launch.go#L5) calls a concrete Worker. Follow the solid line to Run.
- [app.Start](retry/app/retry.go#L22) calls an interface. GoGraphCtx reports the link to Worker.Run as `LIKELY_CALLS`. The dashed line keeps that distinction on paper.
- [Run](retry/app/retry.go#L11) calls Retry after failure. [Retry](retry/app/retry.go#L18) can call Run again. Both directions matter. [TestStop](retry/app/retry_test.go) verifies that two retries produce three attempts on persistent failure.

[Editable project](expected/review.isotopo.json) · [Raw analyzer responses](expected/raw/) · [Call sites, symbol IDs and file hashes](expected/evidence.json)

## Where would you add a fee?

An invoice has two five-cent lines. A 10% fee rounded down on each line adds nothing.
Applying it once to the subtotal adds one cent. The quote should still be ten cents.

![Invoice calls Subtotal directly. Quote goes through an interface. The arrow at L14 returns to Subtotal for each nested line.](subtotal/review.svg)

Follow [line 14](billing/charge.go#L14) first. A subtotal can contain another subtotal.
Adding the fee there would also change the value of nested extras. [Invoice](billing/charge.go#L22)
applies the fee once. [Quote](billing/charge.go#L28) accepts any Pricer, so its dashed
link to Cart is a possibility. The [two tests](billing/charge_test.go) use a real Cart
and check both prices.

[Download the offline report](https://raw.githubusercontent.com/NexusFox88/iso-topology-diagrams-example/main/caller-review/subtotal/review.html) ·
[Watch a 19-second review](subtotal/review.mp4) · [Raw queries](subtotal/raw/) ·
[Editable project](subtotal/review.isotopo.json)

Save the HTML file and open it locally. Select a caller to check its source line and
the analyzer's reason. On a phone the target appears first. Scroll left to trace the
path or choose **Fit the whole diagram**. Both downloads come from the saved file.
The report includes file names and analysis details, so review it before sharing.

## Reproduce the sheet

From this directory, use Go 1.26 and Python 3.12. A first install needs internet access. The example then runs locally.

```sh
python3 -m venv .venv
. .venv/bin/activate
python -m pip install PyYAML==6.0.3
export GOBIN="$VIRTUAL_ENV/bin"
go install github.com/roshankumar0036singh/gographctx/cmd/gographctx@v0.3.1-0.20270101033312-4eb9b20dfbdf
go install github.com/NexusFox88/iso-topology/cmd/isotopo@v0.36.0
(cd retry && go test ./...)
python review.py retry app::Worker::Run out
(cd billing && go test ./...)
python review.py billing billing::Cart::Subtotal out-billing --html
python -m unittest -v
```

Open `out/review.svg` in a browser. Zoom in to inspect call sites on a phone. Open `out/review.isotopo.json` with `isotopo studio out/review.isotopo.json` to change the diagram. Regenerate from Go to change the underlying evidence. Each run requires a fresh output directory.

Open `out-billing/review.html` to check the invoice and quote paths. Add `--html`
to any of the other commands for the same single-file report. The SVG embeds
[Source Sans Pro Semibold](SourceSansPro-OFL.txt).

Version 0.36.0 warns that a connection back to the same symbol has zero length.
For this fixture the arrow leaves and returns at distinct ports. The test reads
both endpoints and the two bends in the SVG. [The diagnostic fix](https://github.com/NexusFox88/iso-topology/pull/94)
preserves the picture.

## Try a narrower question

```sh
python review.py retry app::Worker::Run out-strict --strict
python review.py retry app::Worker::Run out-one --depth 1
python review.py retry app::Worker::Run out-limited --limit 1
python review.py retry cycle::Acquire out-cycle --depth 3
python review.py billing billing::Cart::Subtotal out-fees --strict --html
```

Strict mode drops the interface edge and the test reached through it. A one-hop walk stops before querying Retry, so it doesn't discover the return edge. The limit applies **per query**. A partial response marks the sheet PARTIAL and records each returned and total count in `evidence.json`. The three-phase example closes a cycle without querying the first symbol twice.

## What the diagram can establish

This independent example uses [GoGraphCtx at 4eb9b20](https://github.com/roshankumar0036singh/gographctx/tree/4eb9b20dfbdf94f060b9a95b7d2b0d37b8aaf169) and its existing `query get_callers` command. Each query walks one hop in reverse. The arrows always follow the call itself. All evidence comes from the returned rows. Static inference alone cannot prove which branch executed.

The example stages a fresh copy of the small module's Go files, go.mod and go.sum. It leaves the original index alone. Repository-specific ignore rules and configuration are outside this fixture. Keep private source and generated evidence local. The sheet targets small examples, with at most 20 symbols and 30 relationships. Recursive callers get a return arrow and are queried once. The sheet supports up to three such edges per symbol. Unknown relationships, out-of-range call sites and ambiguous symbols stop the export. Inspect dense layouts manually.

The tests check arrow endpoints and line styles in the actual SVG against the analyzer's directed edges. They also replay shuffled responses, compare source hashes and exercise filtered, truncated, cyclic and invalid inputs. Raw response timestamps vary. The editable project and picture should remain stable.

To remove the example tools, deactivate the virtual environment and delete the local `.venv` and generated `out` directories. No service or plugin is installed.
