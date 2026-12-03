#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
python3 scripts/views.py
output=$(mktemp -d)
trap 'rm -rf "$output"' EXIT
mkdir -p docs/multi-view
for view in request ownership; do
  "${ISOTOPO_BIN:-isotopo}" validate "multi-view/generated/$view.json"
  "${ISOTOPO_BIN:-isotopo}" render "multi-view/generated/$view.json" "$output/$view"
  cp "$output/$view/topology.svg" "docs/multi-view/$view.svg"
done
