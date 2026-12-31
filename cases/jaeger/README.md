# Can we tell whether the cache received the request?

[Watch the checkout replay](timeout.mp4) · [Trace input and aliases](https://github.com/NexusFox88/iso-topology/tree/371a8ed6f6270fb2b8622325f2c5615af9cba827/integrations/trace/example)

In the checkout fixture, Cart → Payment has a receiver span and a timeout. Cart → Cache has a caller-side hint only. A caller naming the cache cannot tell you that the cache received the call. The report keeps those two cases separate.

From the repository root, use Node 24, Bash, curl, shasum and tar.

```sh
tools=$(mktemp -d)
npm install --prefix "$tools" --no-save @nexusfox88/iso-topology@0.32.0
PATH="$tools/node_modules/.bin:$PATH" bash cases/run.sh jaeger
```

Open `checkout/index.html` in the printed directory. Try **Errors and timeouts only**, then turn it off and inspect the cache row. The report runs outside Jaeger. No changes to the UI, storage or collector are required.

The same run downloads six [Jaeger UI service-hop fixtures](https://github.com/jaegertracing/jaeger-ui/tree/ba9177f137297b8a3352f8192091251a76866dfd/packages/jaeger-ui/src/model/service-hops/synced/fixtures) and checks them against the upstream expectations. For F06, compare `direct/index.html` (9 directed pairs) with `report/index.html` (11). The latter applies Jaeger's service-hop rules. Check `evidence.json` for the invalid or incomplete interval and inspect each span before drawing conclusions. The checkout recording uses the smaller, separate incident fixture.

For a local trace, from the output directory run `node trace/integrations/trace/cli.mjs trace.json private-report --mode jaeger`. Use a single OTLP JSON export or one Jaeger v3 trace response. Keep the original and the report private. The layout and timing can reveal infrastructure even with service names hidden.
