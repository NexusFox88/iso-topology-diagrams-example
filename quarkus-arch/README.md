# Inspect a Quarkus dependency in two views

Which endpoint depends on H2? Parcel Desk calculates postage for a parcel stored in a database. Follow `ParcelApi → Dispatch → ParcelStore → H2` through a real build of the sample app. One experimental `/q/arch` response supplies both views.

![Select H2 and keep the ParcelStore dependency in focus when switching projections](assets/views.gif)

[Download the viewer](https://raw.githubusercontent.com/NexusFox88/iso-topology-diagrams-example/main/quarkus-arch/demo/index.html) · [MP4 walkthrough](https://raw.githubusercontent.com/NexusFox88/iso-topology-diagrams-example/main/quarkus-arch/walkthrough.mp4) · [Isometric screenshot](assets/overview.png) · [Flat screenshot](assets/flat.png)

Save the viewer as `parcel.html` and open it locally. If GitHub shows source, use **Download raw file** on [index.html](demo/index.html). Select **What depends on H2?** and click the incoming relationship from ParcelStore. Switch to **Flat**. Follow the same dependency back to ParcelApi. **Escape** clears the selection. On a phone use **Zoom in** to pan the drawing, or use the component list.

The [second snapshot](changed/index.html) adds one CDI injection. Search for Tracking and check which relationship appeared. The saved diagrams describe build-time dependencies. They do not measure request order, latency or how often a method runs.

[中文接入说明](GUIDE.zh-CN.md) · [Original JSON](snapshots/before.json) · [Changed JSON](snapshots/changed.json) · [Editable project](demo/architecture.isotopo.json)

## Get the example

```sh
git clone --depth 1 https://github.com/NexusFox88/iso-topology-diagrams-example.git
cd iso-topology-diagrams-example/quarkus-arch
```

Run the following commands from this directory. Start with a saved snapshot or [run Parcel Desk](#run-the-sample-application) to capture your own.

## Bring a snapshot

The Python adapter runs outside Quarkus. It needs Python 3.10+ and the `isotopo` CLI (tested with 0.31.0). No Python packages are required. Run one of these commands with a **new** output directory.

```sh
python3 adapter.py snapshots/before.json initial --strict
python3 adapter.py http://127.0.0.1:18088/q/arch captured --strict
cat snapshots/changed.json | python3 adapter.py - revised --strict
```

If you use the npm distribution, you can run the adapter with the CLI on PATH for just one invocation.

```sh
npx --yes --package=@nexusfox88/iso-topology@0.31.0 -- python3 adapter.py snapshots/before.json my-map --strict
```

The URL option accepts loopback HTTP with no credentials, query, fragment or redirect. Supply the actual route if your non-application root differs. For a remote development system, export JSON on the trusted machine first. Never expose the dev server publicly.

| Output | How to use it |
|---|---|
| `index.html` | Copy this single file to view and inspect both diagrams offline. The selection survives a projection switch. |
| `architecture.isotopo.json` | Run `isotopo studio initial/architecture.isotopo.json` to edit a copy. |
| `top.svg`, `iso.svg` | Standalone exports of the complete graph without the viewer’s selection. Keep the font license when distributing. |
| `graph.json` | Inspect normalized nodes, directed relations and render diagnostics. |

Both SVGs come from one generated project. Every exported node ID and ordered endpoint pair is checked against the snapshot. Source IDs become stable hashed identifiers. Repeated labels use separate IDs. The adapter preserves relation direction, kind and label, and can represent the special application source `app`. It does not infer calls or add a synthetic user. The inspector displays one shortest directed path from a detected entry component when reachable. The full edge list remains in graph.json.

Rerun after the application rebuilds. Each import is a new snapshot. Do not expect it to merge manual Studio edits. A bad response or a mismatched projection produces no partial output folder. `--strict` also rejects render diagnostics. Without it, inspect the warning banner and graph.json. A validation failure always stops generation.

**Scope.** This prototype targets small component maps. Inputs are limited to 4 MiB, 1–80 input nodes and 240 edges. Long titles are shortened on the canvas. The list retains full names. Cycles or dense fan-out can need manual layout. Self-edges, duplicate IDs and unknown endpoints are rejected. The original details and className fields are omitted from the viewer. Names, versions, diagram labels, endpoints encoded in names and topics can still be sensitive. Review artifacts before sharing.

## Run the sample application

The experimental [Architecture visualiser](https://github.com/quarkusio/quarkus/issues/57878) is the source of the model. A stock Quarkus 4.0.2 dev server did not contain this prototype in our check. If your app already serves compatible JSON, skip the example bridge.

The sample uses the Quarkus 4.0.2 REST, CDI, Agroal and H2 extensions. Reproduction was tested on macOS arm64 with Python 3.12, Maven 3.9.11 and OpenJDK 27 compiling for Java 21. Set JAVA_HOME and put java, javac, mvn, curl and python3 on PATH.

```sh
sh example/start.sh
```

Maven resolves dependencies into example/.maven-local by default. A first run requires network access. The script downloads six Java sources from [the pinned prototype](https://github.com/SiteNetSoft/quarkus/tree/caddd61f0df8b8f4cc344f37eb535d382d78538f/extensions/devui) and checks the digests in [upstream.json](example/upstream.json). You may pass a directory holding the six original Java files by basename to skip source downloads. For a dedicated Maven cache elsewhere set ARCH_REPO to an absolute path. Use PORT to override 18088.

The optional bridge compiles local runtime and deployment JARs under dev.shop in that cache. It retains the upstream scanner, document generation and HTTP routes. It omits the Dev UI menu step and skips non-class nodes before the entity pass calls Jandex. See [the bridge](example/bridge.py). The second change avoids a null class name for the database created by DataSource injection. These are local changes to a temporary copy. The bridge is enabled via the sample’s architecture profile and registers routes only in local development. The separate HTML viewer does not install a Dev UI panel.

In another terminal run the following.

```sh
curl -fsS http://127.0.0.1:18088/parcels/QK-104
curl -fsS http://127.0.0.1:18088/q/arch > parcel-snapshot.json
python3 adapter.py parcel-snapshot.json local-map --strict
ARCH_URL=http://127.0.0.1:18088/q/arch python3 -m unittest discover -s tests -v
```

Expect `QK-104 | 740 g | 395 cents | DESK-QK104` and a graph with seven components and six edges. The optional ARCH_URL test compares this particular example to the baseline. Stop Maven with Ctrl+C. The exported viewer stays usable.

## Reproduce the scanner failure

Stop the sample first. From `quarkus-arch`, run the bridge with the [original scanner](https://github.com/SiteNetSoft/quarkus/blob/caddd61f0df8b8f4cc344f37eb535d382d78538f/extensions/devui/deployment/src/main/java/io/quarkus/devui/deployment/arch/ArchitectureScanner.java#L543-L550).

```sh
ARCH_SCANNER=original sh example/start.sh
```

In another terminal run `curl -sS -o /dev/null -w '%{http_code}\n' http://127.0.0.1:18088/q/arch`. Dev mode returns 500 after the build fails with `IllegalArgumentException: Local name must not be null` at `ArchitectureScanner.java:546`.

[ParcelStore](example/src/main/java/dev/shop/ParcelStore.java#L11) injects a DataSource. The scanner creates an external `db:<default>` node without a Java class. Jandex rejects the null name before the existing check for a missing class can run.

Stop the process and run `sh example/start.sh` again. The default bridge adds this check inside `addEntityRelations()` immediately before the lookup. Both runs omit the menu registration.

```java
if (node.className == null) {
    continue;
}
```

Repeat the request and expect 200. Run `python3 tests/check_reload.py before` to verify the parcel response and the full graph, including the `queries` edge from ParcelStore to H2.

## Reproduce the edit

Apply [the two-file change](example/check-digit.patch) in the example directory while dev mode runs. The patch adds a check digit to the tracking code. It only targets the supplied sample.

```sh
python3 tests/check_reload.py before
(cd example && patch -f -p1 < check-digit.patch)
python3 tests/check_reload.py changed
python3 adapter.py http://127.0.0.1:18088/q/arch changed-map --strict
(cd example && patch -f -R -p1 < check-digit.patch)
python3 tests/check_reload.py before
```

This step needs the `patch` utility. The check polls until the parcel and graph both match the requested revision. If you overrode PORT, export it in this terminal too. The code gains a trailing `-5`. There are eight nodes, seven edges and one added injection from Tracking to CheckDigit. Reverting restores the baseline after the next request.

## Checks

```sh
python3 -m unittest discover -s tests -v
python3 tests/check_viewer.py
```

The browser test is optional and uses Python Playwright with Chromium, Firefox and WebKit installed. It exercises both supplied snapshots at desktop and phone widths with network requests blocked. For an application you own, first check for HTTP 200 and application/json. A 404 usually means the prototype route is missing or served elsewhere. A 500 with `Local name must not be null` at ArchitectureScanner.addEntityRelations is the prototype issue described above.
