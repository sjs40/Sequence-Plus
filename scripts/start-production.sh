#!/usr/bin/env bash
set -e

export PORT="${PORT:-8080}"
export FASTAPI_PORT="${FASTAPI_PORT:-8001}"

echo "Starting FastAPI backend on port $FASTAPI_PORT..."
cd /home/runner/workspace/backend
DATA_MODE=production FASTAPI_PORT="$FASTAPI_PORT" python main.py &
FASTAPI_PID=$!

echo "Waiting for FastAPI to be ready..."
for i in $(seq 1 30); do
  if curl -sf "http://127.0.0.1:${FASTAPI_PORT}/healthz" > /dev/null 2>&1; then
    echo "FastAPI is ready after ${i} attempts."
    break
  fi
  if ! kill -0 $FASTAPI_PID 2>/dev/null; then
    echo "ERROR: FastAPI process exited unexpectedly."
    exit 1
  fi
  echo "  waiting... ($i/30)"
  sleep 2
done

echo "Starting Express API proxy on port $PORT..."
cd /home/runner/workspace
exec node --enable-source-maps artifacts/api-server/dist/index.mjs
