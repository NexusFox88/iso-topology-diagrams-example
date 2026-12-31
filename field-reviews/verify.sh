#!/usr/bin/env bash
set -euo pipefail
manifest="$(cd "$(dirname "$0")" && pwd)/SHA256SUMS"
base=https://github.com/NexusFox88/iso-topology/releases/download/field-tools-v0.1.0
kit=${1:-all}
case "$kit" in all|reports|browser|energy) ;; *) echo "Choose reports, browser, energy or all" >&2;exit 2;;esac
dest=$(mktemp -d)
cd "$dest"
echo "Working directory: $dest"
count=0
while read -r hash name;do
  id=${name#iso-topology-}
  id=${id%-0.1.0.tar.gz}
  case "$id" in
    eventcatalog|replay|dependencies|pipe) group=reports ;;
    gitea|whiteboard|vector|headlamp) group=browser ;;
    energy) group=energy ;;
    *) exit 2 ;;
  esac
  if [[ "$kit" != all && "$group" != "$kit" ]];then continue;fi
  if [[ -n "${ARCHIVES:-}" ]];then cp "$ARCHIVES/$name" .
  else curl -fsSL --proto '=https' --retry 4 -o "$name" "$base/$name";fi
  echo "$hash  $name" | shasum -a 256 -c -
  tar xzf "$name"
  count=$((count+1))
done <"$manifest"
case "$kit" in
  all) test "$count" = 9 ;;
  energy) test "$count" = 1 ;;
  *) test "$count" = 4 ;;
esac
isotopo version
if [[ $kit == all || $kit == reports ]];then
  (cd pipe/integrations/pipe
   python3 -B check.py
   test -s playback/diagram.motion.svg
   test -s studio.mp4)
  (cd eventcatalog/integrations/eventcatalog
   command -v resvg >/dev/null
   node --test test.mjs
   node export.mjs orders.json orders/events/OrderCreated@1.0.0 1 first --png
   node export.mjs orders.json orders/events/OrderCreated@2.0.0 1 second --png
   test -s first/index.html
   test -s second/index.html
   node -e 'const a=require("node:assert/strict");a.equal(require("./first/evidence.json").edges.length,4);a.equal(require("./second/evidence.json").edges.length,1)'
   if [[ -n "${CATALOG_EXPORT:-}" ]];then
     mkdir "$CATALOG_EXPORT"
     cp -R first "$CATALOG_EXPORT/OrderCreated-1.0.0"
     cp -R second "$CATALOG_EXPORT/OrderCreated-2.0.0"
   fi)
  (cd replay/integrations/replay
   node --test test.mjs
   node cli.mjs hubble examples/flows.jsonl network shop
   node cli.mjs langgraph examples/retry.json quote
   node cli.mjs langfuse examples/observations.json tree
   node cli.mjs adk examples/tools.json restock
   node cli.mjs signoz examples/payment.json checkout
   if [[ -n "${ADK_PYTHON:-}" ]]; then
     cp "$(dirname "$manifest")/adk.py" ./adk.py
     OTEL_SDK_DISABLED=true "$ADK_PYTHON" adk.py
     node cli.mjs adk adk.json dispatch
     node <<'NODE'
const assert = require('node:assert/strict')
const {events, inactive} = require('./dispatch/evidence.json')
assert.deepEqual(events.map(e => [e.to, e.status]), [
  ['supply / inventory / search', 'ok'],
  ['supply / archive / search', 'failed'],
  ['supply / archive / search', 'ok']
])
assert.deepEqual(inactive, ['functions / local / sort'])
NODE
   fi
   for f in network quote tree restock checkout;do test -s "$f/index.html";test -s "$f/evidence.json";done)
  (cd dependencies/integrations/dependencies
   npm ci --prefix "$PWD" --ignore-scripts --no-audit --no-fund
   node --test test.mjs
   node cli.mjs plan examples/east.json examples/west.json changes
   node cli.mjs tofu example.dot graph
   node actions.mjs examples/base examples/next main.yml jobs
   node -e 'const r=require("./changes/evidence.json"),a=require("node:assert/strict");a.equal(r.resources.length,60);a.deepEqual(r.findings.delta.map(e=>e.status+" "+e.to).sort(),["added module.west.output.target","removed module.east.output.target"])'
   test -s jobs/index.html
   test -s graph/dependencies.mmd)
fi
if [[ $kit == all || $kit == browser ]];then
  (cd gitea/integrations/gitea
   python3 -B test_preview.py
   node prepare.mjs example.isomap example
   test -s example/README.md
   test -n "$(find example -name '*.png' -size +1k)")
  (cd vector/integrations/vector
   python3 -B test_vector.py
   python3 -B paths.py payment.svg steps.json live.svg
   node fixture.mjs > wide.json
   for f in wide.json hubble.svg patternfly.json;do
     python3 -B poster.py "$f" "$f-result" chrome
     test -s "$f-result/sheets.pdf"
   done
   node -e 'const c=require("./wide.json-result/coverage.json"),a=require("node:assert/strict");a.equal(Object.keys(c.nodes).length,120);a.equal(Object.keys(c.edges).length,109)')
  (cd whiteboard/integrations/whiteboard
   bash cloud.sh "$dest/rebuild"
   for cloud in aws azure gcp;do
     for view in iso top;do
       test -s "$cloud-$view.png"
       test -s "$dest/rebuild/$cloud-$view.png"
     done
     cmp "$cloud.isotopo.json" "$dest/rebuild/$cloud.isotopo.json"
   done)
  (cd headlamp && python3 -B check.py . chrome)
fi
if [[ $kit == all || $kit == energy ]];then
  (cd energy
   npm install --prefix "$PWD/integrations" --ignore-scripts --no-save --no-audit --no-fund esbuild@0.25.12
   node --test integrations/energy/test.mjs
   python3 -B integrations/energy/check.py demo chrome
   export ISOTOPO_BINARY="$(command -v isotopo)"
   node integrations/energy/build.mjs fresh
   python3 -B integrations/energy/check.py fresh chrome
   node integrations/grafana/build.mjs panels integrations/energy/home.isotopo.json integrations/energy/mapping.json
   test -s panels/nexusfox88-isotopology-panel/module.js)
fi
echo "Verified $kit from $count archive(s)."
