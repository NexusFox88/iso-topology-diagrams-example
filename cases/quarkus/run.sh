#!/usr/bin/env bash
# Run from anywhere with JDK 21+, Chrome, Python with Playwright, and Maven 3.9.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
work=$(mktemp -d)
echo "Output: $work"
cd "$work"
name=iso-topology-quarkus-0.1.0
curl -fsSL --retry 3 "https://github.com/NexusFox88/iso-topology/releases/download/reviews-v0.1.0/$name.tar.gz" -o "$name.tar.gz"
grep -F "  $name.tar.gz" "$here/../../diagram-reviews/SHA256SUMS" | shasum -a 256 -c -
tar xzf "$name.tar.gz"
cd "$name"
opts=(-B -ntp "-Dmaven.repo.local=$work/m2" -Dquarkus.analytics.disabled=true)
bash install.sh "${opts[@]}"
cd example
# Resolve build plugins and dev-mode dependencies before timing server startup.
plugin=io.quarkus:quarkus-maven-plugin:4.0.2
echo "Preparing Quarkus dev mode in the isolated Maven repository..."
mvn "${opts[@]}" -Pcomponent-map test-compile "$plugin:go-offline"

if curl -s -o /dev/null http://localhost:18349/; then echo 'Port 18349 is busy.' >&2; exit 1; fi
# Skip background extension catalog resolution while the Dev UI reloads Java sources.
# This smoke test does not install or remove extensions through the UI.
mvn "${opts[@]}" -Ddebug=false -Dquarkus.console.enabled=false -Dquarkus.http.port=18349 \
  -Dquarkus.dev-ui.allow-extension-management=false \
  -Pcomponent-map "$plugin:dev" > "$work/dev.log" 2>&1 &
pid=$!
trap 'kill "$pid" 2>/dev/null || true' EXIT
echo "Waiting for the parcel endpoint on port 18349..."
for _ in {1..360}; do
  if ! kill -0 "$pid"; then tail -80 "$work/dev.log"; exit 1; fi
  if curl -fs --max-time 10 http://localhost:18349/parcels/QK-104 | grep -q 'DESK-QK104'; then
    python3 -B "$here/check.py" || { tail -60 "$work/dev.log"; exit 1; }
    if grep -qF 'Timed out trying to set fork join ClassLoader' "$work/dev.log"; then
      tail -60 "$work/dev.log"
      exit 1
    fi
    exit 0
  fi
  sleep 1
done
echo "Parcel endpoint did not become ready after 360 attempts." >&2
tail -80 "$work/dev.log"
exit 1
