#!/bin/sh
set -eu
cd "$(dirname "$0")"
repo="${ARCH_REPO:-$PWD/.maven-local}"
case "$repo" in /*) ;; *) echo 'ARCH_REPO must be absolute' >&2; exit 2;; esac
mvn -B -ntp -Dmaven.repo.local="$repo" -Dquarkus.analytics.disabled=true -Pcompile-bridge compile
python3 bridge.py "$repo" "$@"
exec mvn -B -ntp -Dmaven.repo.local="$repo" -Dquarkus.analytics.disabled=true -Parchitecture \
  -Ddebug=false -Dquarkus.console.enabled=false -Dquarkus.http.port="${PORT:-18088}" \
  io.quarkus:quarkus-maven-plugin:4.0.2:dev
