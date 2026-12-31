#!/usr/bin/env bash
# Replay the published examples without a source checkout of iso-topology.
set -euo pipefail
if (( $# == 0 )); then echo "Choose all, quarkus, excalidraw or reports" >&2; exit 2; fi
if [[ "$1" == reports ]]; then set -- trace relations n8n mermaid netbox rackula; fi
for arg in "$@";do case "$arg" in all|quarkus|excalidraw|trace|relations|n8n|mermaid|netbox|rackula) ;; *) exit 2;; esac; done
here="$(cd "$(dirname "$0")" && pwd)"
dest="$(mktemp -d)"
cd "$dest"
echo "Working directory: $dest"
base=https://github.com/NexusFox88/iso-topology/releases/download/reviews-v0.1.0
while read -r hash name;do
  case " $* " in
    *" all "*) ;;
    *) id=${name#iso-topology-}; id=${id%-0.1.0.tar.gz}; [[ " $* " == *" $id "* ]] || continue ;;
  esac
  if [[ -n ${ARCHIVES:-} ]];then cp "$ARCHIVES/$name" .
  else curl --proto '=https' -fsSL --retry 4 -o "$name" "$base/$name";fi
  echo "$hash  $name" | shasum -a 256 -c -
  # Omit macOS extended-attribute sidecars on non-Apple hosts.
  tar -xzf "$name" --exclude='._*' --exclude='*/._*'
done < "$here/SHA256SUMS"
if [[ -d iso-topology-quarkus-0.1.0 ]];then
  (cd iso-topology-quarkus-0.1.0
   bash install.sh
   cd example
   mvn -B -ntp -Pcomponent-map package
   git apply --check check-digit.patch
   mvn -B -ntp clean package)
fi
if [[ -d excalidraw ]];then
  (cd excalidraw/integrations/excalidraw
   npm ci --ignore-scripts
   npm run build
   npm test
   node cli.mjs example/order.excalidraw example/replay.json output
   test -n "$(find output -name '*.svg' -size +1k)")
fi
if [[ -d trace ]];then
  (cd trace/integrations/trace
   node cli.mjs example/incident.json checkout --mode jaeger --aliases example/aliases.json
   test -s checkout/index.html)
fi
if [[ -d relations ]];then
  (cd relations/integrations/relations
   unset DISPLAY WAYLAND_DISPLAY
   python3 -B test_catalog.py
   python3 examples/example.py work
   node cli.mjs catalog work/base.json before
   node cli.mjs catalog work/next.json after --previous before
   node cli.mjs drizzle work/base.json work/next.json changes
   node cli.mjs drizzle examples/base.json examples/next.json review
   node cli.mjs dbt examples/manifest.json examples/output.json billing
   for f in after changes review billing;do test -s "$f/index.html";done)
fi
if [[ -d n8n ]];then
  (cd n8n/integrations/n8n
   node cli.mjs examples/before examples/after C review --instance demo --aliases examples/aliases.json
   test -s review/index.html)
fi
if [[ -d mermaid ]];then
  (cd mermaid/integrations/mermaid
   for f in aws azure gcp; do
     node cli.mjs "examples/$f.mmd" "$f"
     test -s "$f/diagram-top.svg" && test -s "$f/diagram-iso.svg" || exit 1
   done)
fi
if [[ -d netbox ]];then
  (cd netbox
   node example/prepare.mjs work
   node import.mjs --file work/base.json before
   if node import.mjs --file work/wrong.json --previous before --ticket example/c17.json wrong; then exit 1; fi
   node import.mjs --file work/requested.json --previous before --ticket example/c17.json after
   REVIEW_GUIDE="$here/README.md" node <<'NODE'
const assert = require('node:assert/strict')
const fs = require('node:fs')
const ticket = require('./after/ticket.json')
assert.equal(ticket.label, 'C17')
assert.equal(ticket.onSite, 'unverified')
assert.deepEqual(ticket.before.map(p => p.name), ['A08', 'eth1'])
assert.deepEqual(ticket.after.map(p => [p.device, p.interface, p.name]), [[3, 38, 'B08'], [4, 41, 'eth1']])
assert.deepEqual(require('./after/changes.json').map(x => [x.kind, x.after.id]), [['physical', 17]])
const xml = fs.readFileSync('after/cables.drawio', 'utf8')
assert.match(xml, /id="c17-d3-i38"[^>]+B08/)
assert.match(xml, /id="c17-d4-i41"[^>]+eth1/)
assert.match(fs.readFileSync('work/wrong.json', 'utf8'), /"B07"/)
const guide = fs.readFileSync(process.env.REVIEW_GUIDE, 'utf8')
assert.match(guide, /rejects B07/)
assert.match(guide, /A08 to the requested B08/)
NODE
  )
fi
if [[ -d rackula ]];then
  args=()
  if [[ -d netbox ]]; then args=(--mapping examples/map.json --inventory "$dest/netbox/after/inventory.json"); fi
  (cd rackula/integrations/rackula
   npm ci --ignore-scripts
   node cli.mjs examples/campus.rackula.yaml handoff "${args[@]}"
   test -s handoff/index.html)
fi
