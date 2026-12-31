#!/usr/bin/env bash
set -euo pipefail
: "${DATABASE_URL:?Missing DATABASE_URL}" "${SUPABASE_URL:?Missing SUPABASE_URL}" "${SUPABASE_PUBLISHABLE_KEY:?Missing SUPABASE_PUBLISHABLE_KEY}"
case "$DATABASE_URL" in postgres://*|postgresql://*|postgresql+psycopg://*) ;; *) echo "PostgreSQL connection required"; exit 1;; esac
unset WORKBRIDGE_LOCAL_DEMO
cd backend
python -c 'from app.auth import public_config; public_config()'
alembic upgrade head
uvicorn app.main:app --host 127.0.0.1 --port 8000 --no-access-log &
api=$!
cd ..
unset DATABASE_URL SUPABASE_URL SUPABASE_PUBLISHABLE_KEY
HOSTNAME=0.0.0.0 PORT="${PORT:-10000}" node server.js &
web=$!
trap 'kill "$web" "$api" 2>/dev/null || true' EXIT
trap 'exit 0' TERM INT
wait -n "$api" "$web"
