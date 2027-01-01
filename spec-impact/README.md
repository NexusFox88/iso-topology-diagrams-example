# Why did this spec run again?

Change the delivery fee and only [one refund example](demo/spec/refund_spec.rb#L9) runs.
Change the tax rate and all four examples run, including that same refund example.
Open it and you'll find no call to `Rate`. The trace can include code loaded by an earlier example.

![Three independent edits. Delivery selects one refund test. Rate selects all four by recorded use. The tracer configuration selects all four by a suite rule.](expected/impact.svg)

Each row starts from the same passing suite. The dashed line marks a whole-suite rule.
Check the reason before using a large rerun count as evidence of coupling.

[Watch the 19-second walkthrough](expected/review.mp4) ·
[Download the offline report](https://raw.githubusercontent.com/NexusFox88/iso-topology-diagrams-example/main/spec-impact/expected/refund.html) ·
[Open the editable project source](expected/impact.isotopo.json)

Save `refund.html` and open it locally. Pick line 9, then `lib/delivery.rb`.
The left column covers just this spec. The count on a file covers the entire suite.
Filter by path or line, press Escape to clear a selection, or zoom and drag the background.
For dense results the viewer switches to a matrix.

## Check the predictions against real reruns

This standalone reader targets [RSpec Tracer 2.0.0.rc.1](https://rubygems.org/gems/rspec-tracer/versions/2.0.0.rc.1).
It uses that release candidate's snapshot helpers. The separate `bin/rspec-tracer-graph` command runs after RSpec finishes.
The terminal and offline report need only Ruby and the bundle. To render the review diagram, put
[isotopo v0.36.0](https://github.com/NexusFox88/iso-topology/releases/tag/v0.36.0) on PATH.

```sh
git clone --depth 1 https://github.com/NexusFox88/iso-topology-diagrams-example.git
cd iso-topology-diagrams-example/spec-impact
# Tested with Ruby 4.0 and Bundler 4.0.16
export BUNDLE_PATH="$PWD/.bundle/gems" BUNDLE_FROZEN=true
bundle install
bundle exec ruby check.rb
bundle exec ruby replay.rb reports
```

`replay.rb` creates a fresh copy for each edit on JSON and SQLite. It runs the suite,
records the native `blast-radius` predictions, verifies that an unchanged rerun skips all four
examples, appends a comment to one file, and runs RSpec again. It checks the example IDs,
locations and run reasons in the actual report. It also checks that reading the snapshot
left its files unchanged and that all seven arrows meet the correct boxes.

The output directory must be new. Open `reports/refund.html` to explore the trace,
or load `reports/impact.isotopo.json` in Studio to edit the review diagram.

## Inspect a single snapshot

From `spec-impact/`, with the same bundle environment:

```sh
work=$(mktemp -d)
cp -R demo/. "$work/"
export BUNDLE_GEMFILE="$PWD/Gemfile"
reader="$PWD/bin"
(
  cd "$work" || exit 1
  export TRACE_STORE=json
  bundle exec rspec spec --order defined &&
  bundle exec ruby "$reader/rspec-tracer-graph" spec/refund_spec.rb --html refund.html &&
  bundle exec rspec-tracer blast-radius --json lib/delivery.rb lib/rate.rb .rspec-tracer > facts.json &&
  bundle exec ruby "$reader/impact-map" < facts.json > impact.isotopo.json &&
  isotopo render --no-repair impact.isotopo.json export
)
echo "$work"
```

Use `TRACE_STORE=sqlite` in a fresh directory to compare backends.
The diagram reads each file's selection independently. For a combined change use the union
reported by `blast-radius`. The compact map accepts one to six tracked changes with short
project paths and up to three spec rows per ordinary change. If it rejects a large or
untracked input, inspect the native JSON and the spec report.

Run only inside a trusted project. Ruby loads the project's configuration. The report omits
example descriptions and absolute paths, but relative filenames can be sensitive.
Keep raw caches and `facts.json` private. Re-run tests before relying on stale results.
Removing the scratch directory, local bundle and generated reports removes this example.
There is no added test hook or hosted service.

The SVG embeds Source Sans Pro Semibold under the [SIL Open Font License](expected/SourceSansPro-OFL.txt).
