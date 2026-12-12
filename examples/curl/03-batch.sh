#!/usr/bin/env bash
# Run several commands in one request with job/batch.
set -euo pipefail
cd "$(dirname "$0")" && source ./_rc.sh

rc job/batch '{
  "concurrency": 2,
  "inputs": [
    {"_path": "operations/mkdir", "fs": "mem:", "remote": "reports"},
    {"_path": "operations/copyfile", "srcFs": "data:", "srcRemote": "notes/todo.md", "dstFs": "mem:", "dstRemote": "reports/todo.md"},
    {"_path": "operations/size", "fs": "data:photos"},
    {"_path": "operations/list", "fs": "data:", "remote": "does-not-exist"}
  ]
}'
# Each entry in "results" is that command's own output or error.
