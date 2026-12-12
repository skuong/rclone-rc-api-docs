#!/usr/bin/env bash
# Start a WebDAV server on a remote, use the plain HTTP endpoints, then stop it.
set -euo pipefail
cd "$(dirname "$0")" && source ./_rc.sh

id=$(rc serve/start '{"type": "webdav", "fs": "data:", "addr": ":8081"}' | field "['id']")
rc serve/list
echo "--- PROPFIND on the new WebDAV server (port 8081 is published by the playground)"
curl -sS -X PROPFIND -H 'Depth: 1' http://localhost:8081/ | head -c 300; echo
rc serve/stop "{\"id\": \"$id\"}"

echo "--- --rc-serve: read files with plain GET (supports Range)"
curl -sS -u "$RC_USER:$RC_PASS" "$RC_URL/%5Bdata:%5D/hello.txt"
curl -sS -u "$RC_USER:$RC_PASS" -H 'Range: bytes=0-4' "$RC_URL/%5Bdata:%5D/hello.txt"; echo

echo "--- --rc-enable-metrics: Prometheus metrics"
curl -sS -u "$RC_USER:$RC_PASS" "$RC_URL/metrics" | grep '^rclone_' | head -5
