#!/usr/bin/env bash
# Basics: check the server, list remotes and files, copy a file, read it back.
set -euo pipefail
cd "$(dirname "$0")" && source ./_rc.sh

rc rc/noop '{"hello": "world"}'            # echoes its input: auth and JSON work
rc core/version
rc config/listremotes
rc operations/list '{"fs": "data:", "remote": "", "opt": {"recurse": true, "filesOnly": true}}'
rc operations/copyfile '{"srcFs": "data:", "srcRemote": "hello.txt", "dstFs": "mem:", "dstRemote": "copy-of-hello.txt"}'
rc operations/stat '{"fs": "mem:", "remote": "copy-of-hello.txt"}'
rc operations/getfile '{"fs": "mem:", "remote": "copy-of-hello.txt"}'
rc operations/size '{"fs": "data:"}'
