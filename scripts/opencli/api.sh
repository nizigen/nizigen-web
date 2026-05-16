#!/usr/bin/env bash
# scripts/opencli/api.sh — thin wrapper around `opencli nizigen <command>`
# Sets sensible defaults for the local dev stack.
#
# Usage:
#   ./scripts/opencli/api.sh health
#   ./scripts/opencli/api.sh circle-list -f json
#   NIZIGEN_USER_ID=test_user_b ./scripts/opencli/api.sh dashboard
set -euo pipefail

: "${NIZIGEN_BACKEND:=http://127.0.0.1:4000}"
: "${NIZIGEN_FRONTEND:=http://127.0.0.1:3000}"
: "${NIZIGEN_USER_ID:=test_user_a}"
export NIZIGEN_BACKEND NIZIGEN_FRONTEND NIZIGEN_USER_ID

if [[ $# -lt 1 ]]; then
  echo "usage: $0 <command> [args...]" >&2
  echo "       $0 list                 # list all nizigen commands" >&2
  exit 2
fi

if [[ "$1" == "list" ]]; then
  exec opencli list -f json
fi

exec opencli nizigen "$@"
