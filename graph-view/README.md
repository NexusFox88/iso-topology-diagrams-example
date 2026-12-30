# Put an architecture view on a service page

Pick **Fraud cleared**. Switch to 2.5D. The event stays selected and both connections stay visible. Save the project and reopen it in Studio. The original catalog remains untouched.

## Run the host

From the repository root, use Node 24.2+ and Python 3. The example uses a pinned CLI at build time. Visitors only need a browser.

```sh
npm install --prefix graph-view --no-save @nexusfox88/iso-topology@0.31.0
export PATH="$PWD/graph-view/node_modules/.bin:$PATH"
node --test graph-view/render.test.mjs
node graph-view/render.mjs network-events/focused/payment/diagram.isotopo.json graph-view/bundle.json
python3 -m http.server 8080 --bind 127.0.0.1 --directory graph-view
```

Open [localhost](http://127.0.0.1:8080/). To try the [Quarkus project](../quarkus-arch/), use `quarkus-arch/demo/architecture.isotopo.json` as input. Choose a fresh output path, then point the fetch in [index.html](index.html) at it. The CLI refuses to overwrite a previous bundle.

## Connect a host application

Run [the EventCatalog export](../network-events/EVENTCATALOG.md) when the catalog changes. On the build server, import the helper from [render.mjs](render.mjs).

```js
import { renderViews } from './graph-view/render.mjs'
const bundle = await renderViews('network-events/out/payment/diagram.isotopo.json')
```

Publish the JSON result only after the promise resolves. One snapshot produces both SVGs. The build checks node IDs and directed endpoint pairs across projections. Preserve the previous good artifact on failure. Use trusted self-contained input from these two adapters with one composite scene. External files, arbitrary uploads and other document shapes are outside this example.

Copy [graph-view.mjs](graph-view.mjs) into your static app. Serve your generated JSON and module from that app.

```html
<architecture-view></architecture-view>
<script type="module">
  import './graph-view.mjs'
  const panel = document.querySelector('architecture-view')
  const response = await fetch('./bundle.json')
  if (!response.ok) throw new Error('Missing dependency graph')
  const data = await response.json()
  panel.bundle = data
  panel.selectedId = data.nodes[1].id
  panel.view = 'iso'
  panel.addEventListener('node-change', event => console.log(event.detail.id))
</script>
```

Use the adapter ID to join a selection to your sidebar. An empty ID clears focus. Only a user selection fires the event, so a sidebar can set `selectedId` without creating a loop. A refreshed bundle keeps the ID if still present. Use `view = 'top'` for a plan. Download saves the original project with its layout, independent of the selected node.

The browser loads the drawings as images. Allow `data:` in your image policy if your site permits it. Protect the bundle like the catalog itself. It includes the entire project, including hidden or dimmed content. Deploy only the host assets and bundle, with your own authentication.
