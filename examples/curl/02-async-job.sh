#!/usr/bin/env bash
# Run a copy in the background (_async), watch its progress, read the result.
set -euo pipefail
cd "$(dirname "$0")" && source ./_rc.sh

job=$(rc sync/copy '{"srcFs": "data:", "dstFs": "s3:playground/backup", "_async": true, "_group": "demo-backup"}' | field "['jobid']")
echo "started job $job"

while :; do
  status=$(rc job/status "{\"jobid\": $job}")
  if [ "$(echo "$status" | field "['finished']")" = "True" ]; then break; fi
  rc core/stats '{"group": "demo-backup"}' | field "['bytes']" | xargs echo "bytes so far:"
  sleep 1
done
echo "$status"
echo "success: $(echo "$status" | field "['success']")"

rc core/transferred '{"group": "demo-backup"}'   # per-file results for the group
rc operations/check '{"srcFs": "data:", "dstFs": "s3:playground/backup"}'
