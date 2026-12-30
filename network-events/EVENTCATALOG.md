# Export an EventCatalog dependency graph

Payment used to consume OrderCreated directly. After an extra check it consumes FraudCleared instead. Inventory and notifications keep their original subscription. Compare the [old catalog](catalog/before/services/PaymentService/index.mdx) and [new catalog](catalog/after/services/PaymentService/index.mdx).

![Switch from the direct subscription to a fraud check and inspect the result in two views](preview/catalog.gif)

[Recording](movies/catalog.mp4) · [Before](maps/catalog0/diagram.isotopo.json) · [After](maps/catalog1/diagram.isotopo.json) · [Mermaid](maps/catalog1/events.mmd) · [PNG](maps/catalog1/iso.png)

[Keep the event selected in your service page](../graph-view/) · [Rebuild the two views](https://iso-topology.beauty/guides/embed?utm_source=github&utm_medium=adapter&utm_campaign=payment)

## Get Mermaid on stdout with Node alone

Run from network-events with Node 24. The [standalone adapter](adapter.mjs) reads local MDX through @eventcatalog/sdk 2.35.0. It needs no running site. Its flags belong to this example, independently of the EventCatalog CLI.

```sh
npm ci --ignore-scripts
node adapter.mjs catalog/after --resource services/PaymentService@2.0.0 --depth 2 --stdout > payment.mmd
node node_modules/mermaid/dist/cli.js render payment.mmd --format svg > payment.svg
```

The [expected subgraph](focused/payment/events.mmd) contains FraudService → FraudCleared → PaymentService. One hop reaches the event. Two reach its publisher. Depth 1–8 counts incident edges in either direction and retains original arrows. The default is two hops. Omit --resource for the whole resolved graph. Use events/OrderCreated for a message-centered view.

## Export the editable project and both projections

Complete [local setup](README.md#run-locally). Supply a new destination directory. Replace catalog/after with the root of your local catalog.

```sh
node adapter.mjs catalog/before out/before
node adapter.mjs catalog/after out/after
node adapter.mjs catalog/after out/payment --resource services/PaymentService --depth 2
isotopo studio out/payment/diagram.isotopo.json
```

Add --png to a directory export with resvg on PATH (tested with 0.47.0). Each invocation writes graph.json, events.mmd, diagram.isotopo.json, map.json, top.svg, iso.svg and their motion SVGs. PNGs are 1920 pixels wide. Check the top and iso diagnostics in map.json, especially on large graphs. Review exported service names and relationships before sharing. Editing a project locally leaves the catalog untouched.

[Before](maps/catalog0/graph.json) has 5 nodes and 4 links. [After](maps/catalog1/graph.json) has 7 and 6. Compare [the original CLI export](evidence/payment-before.ec) with [the revised one](evidence/payment-after.ec). To reproduce either, run the following inside the corresponding catalog directory with @eventcatalog/cli 1.4.9.

```sh
eventcatalog export --resource service --id PaymentService --stdout
```

## Check a version mismatch

![Two versions of payment-captured drawn as separate events](preview/upstreamiso.png)

The [federation fixture](https://github.com/event-catalog/eventcatalog/tree/f33485ac14b187b363e771523120ccebe8f5d1c3/examples/federation) has four service and event documents across two teams. Payment sends payment-captured without specifying a version. This adapter selects 2.0.0. Fulfilment subscribes to 1.0.0. The two event nodes remain distinct. These are declared dependencies. Delivery and compatibility require separate evidence.

The selected files also reference shipment-dispatched without a definition. A strict export fails before writing output. With --allow-missing, warnings go to stderr and directory exports list omissions in [graph.json](maps/upstream0/graph.json). This check runs across the selected catalog before filtering a neighborhood.

To reproduce using a local EventCatalog checkout at the linked revision, run the test below. It combines the teams’ services in a temporary directory and checks both outcomes.

```sh
python3 tests/federation.py /path/to/eventcatalog
```

## Scope

The SDK loads the latest services and all available event versions. Service identity persists across edits. Event identity includes the version. Exact references select the named version. Ranges and unpinned references select the highest matching semantic version. A requested service version must match the loaded service. The adapter skips resources marked visualiser false and rejects repeated endpoint pairs. It handles services and their event references only. It does not expand commands, queries, channels, domains or systems, or attempt pixel parity with the web visualiser.

The order and federation examples have dedicated layouts. Other graphs use dependency ranks with a deterministic cycle break. Exports are limited to 50 nodes and 120 edges. [Run the regression checks](tests/check.py) with python3 tests/check.py.
