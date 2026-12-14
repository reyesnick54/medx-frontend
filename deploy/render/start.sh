#!/usr/bin/env bash
# Starts the MEDX synthetic demo inside one Render container:
#   1. seeds a fresh synthetic demo database
#   2. runs the S3M-Core API on localhost only
#   3. runs the access-code gate on $PORT (the only public listener)
# If either process exits, the container exits so Render restarts it.
set -euo pipefail

export S3M_MEDX_DEPLOYMENT_PROFILE="${S3M_MEDX_DEPLOYMENT_PROFILE:-synthetic_demo}"
export S3M_MEDX_WORKFLOW_ENABLED="${S3M_MEDX_WORKFLOW_ENABLED:-1}"
export S3M_MEDX_FIXTURE_AUTH="${S3M_MEDX_FIXTURE_AUTH:-1}"
export S3M_MEDX_KNOWLEDGE_LIVE="${S3M_MEDX_KNOWLEDGE_LIVE:-0}"
export MEDX_DATA_DIR="${MEDX_DATA_DIR:-/var/lib/medx}"
export S3M_MEDX_DEMO_DB="${S3M_MEDX_DEMO_DB:-$MEDX_DATA_DIR/medx_demo.db}"
export MEDX_API_PORT="${MEDX_API_PORT:-8000}"
export MEDX_API_UPSTREAM="http://127.0.0.1:${MEDX_API_PORT}"
export S3M_HOME="${S3M_HOME:-/opt/s3m}"
export PYTHONPATH="$S3M_HOME"
GATE_ENTRY="${MEDX_GATE_ENTRY:-/opt/medx/gate/gate.mjs}"

if [[ "$S3M_MEDX_DEPLOYMENT_PROFILE" != "synthetic_demo" ]]; then
  echo "[start] refusing to start: this image is for the synthetic demo only" >&2
  exit 1
fi

mkdir -p "$MEDX_DATA_DIR"
rm -f "$MEDX_DATA_DIR"/*.db "$MEDX_DATA_DIR"/*.db-* "$MEDX_DATA_DIR"/*.sqlite3 "$MEDX_DATA_DIR"/*.sqlite3-*

cd "$S3M_HOME"
echo "[start] seeding synthetic demo data"
python scripts/medical/seed_medx_demo.py --db "$S3M_MEDX_DEMO_DB" --reset > /dev/null

echo "[start] starting MEDX API on 127.0.0.1:${MEDX_API_PORT}"
python -m uvicorn src.api.server:app --host 127.0.0.1 --port "$MEDX_API_PORT" \
  --workers 1 --no-access-log --no-server-header &
api_pid=$!

echo "[start] starting access gate on :${PORT:-10000}"
node "$GATE_ENTRY" &
gate_pid=$!

term() {
  kill -TERM "$gate_pid" "$api_pid" 2>/dev/null || true
}
trap term TERM INT

set +e
wait -n "$api_pid" "$gate_pid"
code=$?
set -e
echo "[start] a process exited (code $code); stopping" >&2
term
wait || true
exit "$code"
