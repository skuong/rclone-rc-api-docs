# Shared helper for the walkthrough scripts. Source it, then call:
#   rc <command> '<json body>'
# Works against the Docker playground by default; override with env vars:
#   RC_URL=http://localhost:5572 RC_USER=admin RC_PASS=rcadminpass
RC_URL=${RC_URL:-http://localhost:5572}
RC_USER=${RC_USER:-admin}
RC_PASS=${RC_PASS:-rcadminpass}

rc() {
  local cmd=$1 body=${2:-'{}'}
  echo "\$ POST /$cmd $body" >&2
  curl -sS -u "$RC_USER:$RC_PASS" -X POST "$RC_URL/$cmd" \
    -H 'Content-Type: application/json' -d "$body"
  echo
}

# Pull one field out of a JSON response without needing jq.
field() { python3 -c "import json,sys; print(json.load(sys.stdin)$1)"; }
