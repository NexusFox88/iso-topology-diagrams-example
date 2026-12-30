# Which connection changed?

A cable reaches the right switch, one jack off. A payment service still gets an event, but now it waits for fraud clearance. Both changes are easy to miss when the nodes stay in place.

[Download the offline viewer](https://raw.githubusercontent.com/NexusFox88/iso-topology-diagrams-example/main/network-events/index.html) · [43-second recording](https://raw.githubusercontent.com/NexusFox88/iso-topology-diagrams-example/main/network-events/movies/atlas.mp4) · [EventCatalog adapter](EVENTCATALOG.md) · [中文接入说明](GUIDE.zh-CN.md)

![The same cable moves from A08 to the wrong jack B07 and finally to B08](preview/wire.gif)

Save [index.html](index.html) with **Download raw file** and open it locally. Pick a step below the drawing. Select a device, then switch between **Flat** and **Isometric** to keep its neighbors in view. Press Escape to clear the selection. Use the arrow keys to step through the cases. The network examples include a **Mermaid** view rendered from the corresponding flowchart.

| Question | Inspect a frame | Edit the project | Watch |
| --- | --- | --- | --- |
| Did C17 land on B08? | [Flat](maps/wire2/top.svg) · [Isometric](maps/wire2/iso.svg) | [Approved](maps/wire2/diagram.isotopo.json) | [Repatch](movies/wire.mp4) |
| What serves requests during an outage? | [Flat](maps/wan1/top.svg) · [Isometric](maps/wan1/iso.svg) | [Backup active](maps/wan1/diagram.isotopo.json) | [Failover](movies/wan.mp4) |
| What happens when a route disappears? | [Flat](maps/vpn1/top.svg) · [Isometric](maps/vpn1/iso.svg) | [A withdrawn](maps/vpn1/diagram.isotopo.json) | [Route selection](movies/vpn.mp4) |
| Who still consumes OrderCreated? | [Flat](maps/catalog1/top.svg) · [Isometric](maps/catalog1/iso.svg) | [Fraud check](maps/catalog1/diagram.isotopo.json) | [Change](movies/catalog.mp4) |
| Do the teams refer to the same event version? | [Flat](maps/upstream0/top.svg) · [Isometric](maps/upstream0/iso.svg) | [Version split](maps/upstream0/diagram.isotopo.json) | [Two teams](movies/upstream.mp4) |

## Run locally

The viewer and videos work without installing anything. To replay the experiments, use Node 24, Python 3.12 and the iso-topology CLI. The commands below install dependencies within the example.

```sh
git clone --depth 1 https://github.com/NexusFox88/iso-topology-diagrams-example.git
cd iso-topology-diagrams-example/network-events
npm ci --ignore-scripts
python3 -m venv .venv
. .venv/bin/activate
python3 -m pip install -r requirements.txt
npm install --prefix .venv --no-save @nexusfox88/iso-topology@0.31.0
export PATH="$PWD/.venv/node_modules/.bin:$PATH"
isotopo version
```

## A jack belongs to the switch

In [the original inventory](inputs/original.yaml), C17 connects access_a:A08 to build02:eth0. The work order moves only the switch end to access_b:B08. Compare [the rejected proposal](inputs/rejected.yaml) to [the accepted proposal](inputs/approved.yaml). Both describe the same device pair and the same sides of the drawing.

```sh
python3 tests/ports.py
diff -u maps/wire1/architecture.mmd maps/wire2/architecture.mmd
cmp maps/wire1/architecture.svg maps/wire2/architecture.svg
isotopo network verify inputs/original.yaml inputs/approved.yaml C17 access_a:A08 access_b:B08
```

Expect one changed comment from diff (exit 1), identical SVG from cmp, and 11 preserved cables. Repeat the last command with inputs/rejected.yaml to see the failure. [Trace and validation output](evidence/wire.json) · [Cable schedule](evidence/approved.csv)

The [minimal Mermaid 13 test](tests/ports.py) changes only B07 to B08. In architecture-beta the R and L specify drawing sides. Putting the jack in a comment leaves the rendered drawing unchanged, as expected. A flowchart edge label shows the difference. The inventory lets a reviewer check the jack independently of either layout. The full walkthrough also colors the decision. Both syntaxes are generated from the same example data. This example adds no syntax to Mermaid.

## One link down, nine successful requests

![Fiber listener stops, the LTE path takes over and the primary returns](preview/wan.gif)

[The lab](labs.py) runs HTTP proxies on loopback. Each request tries the primary listener first. Closing that listener produces a refused connection, so the next three requests take the backup. Rebinding the port restores the original path. Fiber and LTE name the simulated paths. [Read the nine responses](evidence/wan.json) · [Mermaid source](maps/wan1/flow.mmd)

## A route can disappear while a cable stays put

![The /16 now carries traffic for the app after the /24 is withdrawn](preview/vpniso.png)

[Look up](inputs/routes.json) 10.42.8.21 and 10.42.19.42. The first destination matches both prefixes and takes the more specific /24. The second only matches the /16. Withdraw the /24 and both choose B. Withdraw B too and neither has a route. This is an offline longest-prefix calculation with illustrative cloud components. [Results](evidence/vpn.json) · [Mermaid source](maps/vpn1/flow.mmd)

## Rebuild and edit

```sh
python3 labs.py
python3 render.py all
python3 mermaid.py
python3 package_demo.py
python3 tests/check.py
cp maps/wan1/diagram.isotopo.json outage.isotopo.json
isotopo studio outage.isotopo.json
```

Run these commands in the example directory. The generators replace the sample exports. Keep your edits in a separate copy. Each state has one editable project. The two static SVGs use the same endpoints. [The viewer builder](package_demo.py) adds CSS animation along their actual paths. Pulses identify the selected route or dependency. The glow on C17 marks a work order. Playback honors reduced motion. The viewer replays saved results and never polls a live network.

[EventCatalog export and federation replay](EVENTCATALOG.md) · [Source Sans Pro license](SourceSansPro-OFL.txt)
