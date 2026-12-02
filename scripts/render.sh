#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
output=$(mktemp -d)
trap 'rm -rf "$output"' EXIT
"${ISOTOPO_BIN:-isotopo}" render --readable architecture.yaml "$output" >/dev/null
mkdir -p docs
cp "$output/topology.svg" docs/architecture.svg
