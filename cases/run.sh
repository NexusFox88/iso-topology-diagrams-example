#!/usr/bin/env bash
# Run in a new temporary directory. No database, collector or credentials.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
case "${1:-}" in
  drizzle) kit=relations ;;
  jaeger) kit=trace ;;
  *) echo 'Use bash run.sh drizzle or bash run.sh jaeger.' >&2; exit 2 ;;
esac
out=$(mktemp -d)
echo "Output: $out"
cd "$out"
archive="iso-topology-$kit-0.1.0.tar.gz"
if [[ -n "${ARCHIVES:-}" ]]; then
  cp "$ARCHIVES/$archive" .
else
  curl -fsSL --retry 3 "https://github.com/NexusFox88/iso-topology/releases/download/reviews-v0.1.0/$archive" -o "$archive"
fi
grep -F "  $archive" "$here/../diagram-reviews/SHA256SUMS" | shasum -a 256 -c -
tar xzf "$archive"
tool="$kit/integrations/$kit"
if [[ "$1" == drizzle ]]; then
  url=https://raw.githubusercontent.com/openstatusHQ/openstatus/fc000ce0880e6a6ff0884cc72df127b1a5424540/packages/db/drizzle/meta
  for i in 0106 0107; do
    curl -fsSL --retry 3 "$url/${i}_snapshot.json" -o "${i}_snapshot.json"
  done
  shasum -a 256 -c "$here/drizzle/digests"
  render=(node "$tool/cli.mjs" drizzle 0106_snapshot.json 0107_snapshot.json)
  "${render[@]}" saved
  node "$here/drizzle/check.mjs" move saved
  "${render[@]}" report --previous saved
  cmp saved/layout.json report/layout.json
  node "$here/drizzle/check.mjs" verify report
else
  url=https://raw.githubusercontent.com/jaegertracing/jaeger-ui/ba9177f137297b8a3352f8192091251a76866dfd/packages/jaeger-ui/src/model/service-hops/synced/fixtures
  mkdir fixtures
  while read -r hash file; do
    curl -fsSL --retry 3 "$url/$file" -o "fixtures/$file"
  done < "$here/jaeger/digests"
  (cd fixtures && shasum -a 256 -c "$here/jaeger/digests")
  node "$tool/conformance.mjs" fixtures
  node "$tool/cli.mjs" fixtures/F06-statistics.otlp.json direct
  node "$tool/cli.mjs" fixtures/F06-statistics.otlp.json report --mode jaeger
  node "$tool/cli.mjs" "$tool/example/incident.json" checkout --mode jaeger --aliases "$tool/example/aliases.json"
fi
test -s report/index.html
if [[ -n "${GITHUB_OUTPUT:-}" ]]; then echo "report=$out/report" >> "$GITHUB_OUTPUT"; fi
