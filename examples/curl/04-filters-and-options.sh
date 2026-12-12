#!/usr/bin/env bash
# Per-call options with _config and _filter, and checking what rclone understood.
set -euo pipefail
cd "$(dirname "$0")" && source ./_rc.sh

# What would a call with these overrides use? (nothing is copied)
rc options/local '{"_config": {"DryRun": true, "Transfers": 2}, "_filter": {"IncludeRule": ["*.jpg"]}}' \
  | field "['filter']['IncludeRule']"

# Dry run: only photos, nothing actually copied
rc sync/copy '{"srcFs": "data:", "dstFs": "mem:only-photos", "_config": {"DryRun": true}, "_filter": {"IncludeRule": ["*.jpg"]}}'

# For real, with the same filter in flat CLI-style names
rc sync/copy '{"srcFs": "data:", "dstFs": "mem:only-photos", "include": ["*.jpg"]}'
rc operations/list '{"fs": "mem:only-photos", "remote": "", "opt": {"recurse": true}}'
