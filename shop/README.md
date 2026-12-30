# Which message comes back to Shop?

[Download the offline viewer](https://raw.githubusercontent.com/NexusFox88/iso-topology-diagrams-example/main/shop/shop.html) · [Editable project](shop.isotopo.json)

Save `shop.html` and open it in a browser. Select **shipments**, then switch from **Flat** to **Isometric**. Both views keep the arrow pointing from Kafka to Shop. Select **orders** to follow the opposite direction. **All** or Escape clears the selection.

![The same selection survives projection changes. Kafka delivers shipments to Shop, and Shop publishes orders to Kafka.](directions.gif)

This Shop map follows a prototype screenshot. To inspect data from a running service, try the [Quarkus JSON adapter and Parcel Desk app](../quarkus-arch/).

## Why these two arrows?

In the [Shop prototype screenshot](https://github.com/jnbdz/quarkus-arch-visualiser-screenshots/blob/bb9d83072c7cba7e59dbb307c73d0d2c8c378e36/L2-container.png), two messages travel in opposite directions between the same containers. The [prototype layout](https://github.com/SiteNetSoft/quarkus/blob/caddd61f0df8b8f4cc344f37eb535d382d78538f/extensions/devui/resources/src/main/resources/dev-ui/qwc/qwc-architecture.js#L812-L825) already groups edges by ordered endpoints. The viewer keeps the selection by that same rule. A pair identifies one folded direction here. To distinguish multiple topics going the same way, include a channel ID too.

The prototype leaves 120 units between columns. Its [label calculation](https://github.com/SiteNetSoft/quarkus/blob/caddd61f0df8b8f4cc344f37eb535d382d78538f/extensions/devui/resources/src/main/resources/dev-ui/qwc/qwc-architecture.js#L631-L635) gives `delivers shipments` a width of 120.2. Even before drawing the arrowhead, that uses the entire gap. Using the same formula, `shipments` takes 67.1. This example also gives the two lines separate ports. The full sentence appears on hover and in the selection readout.

This is an independent layout study for the [Quarkus Dev UI discussion](https://github.com/quarkusio/quarkus/issues/57878). It recreates five relationships by hand. It leaves out the system perimeter, component counts and Dev Service badges. The highlights show selection only. No live telemetry or Quarkus integration is involved.

## Reproduce

With iso-topology 0.31.0 on your PATH, run these commands from this directory.

```sh
isotopo render --projection top --report shop.isotopo.json /tmp/shop-flat
isotopo render --projection iso --report shop.isotopo.json /tmp/shop-iso
python3 refresh.py
```

The first two commands write standalone SVGs. The last command regenerates both views directly from the project and checks their directed edges and labels before updating the offline HTML. The GIF shows four browser states from the example. The phone crop is tailored to the supplied Shop and Kafka positions.

The PostgreSQL and Apache Kafka symbols come from [Simple Icons](https://github.com/simple-icons/simple-icons/blob/bdb4f106a53f2468024038146b41b590200caa87/LICENSE.md) (CC0). Trademarks belong to their owners. The viewer embeds [Source Sans Pro and its license](../atlas/SourceSansPro-OFL.txt).
