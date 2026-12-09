#!/bin/sh
# Starts the original SearXNG server in the background (port 8080),
# then starts the Python auth proxy as the foreground process (PID 1) on $PORT.
set -e

PORT="${PORT:-10000}"
PYTHON="/usr/local/searxng/.venv/bin/python"
PROXY="/usr/local/searxng/proxy.py"
SEARXNG_ENTRYPOINT="/usr/local/searxng/entrypoint.sh"

# SEARXNG_API_KEY is required unconditionally — proxy.py also enforces this
if [ -z "${SEARXNG_API_KEY:-}" ]; then
  echo "[entrypoint] ERROR: SEARXNG_API_KEY is required" >&2
  exit 1
fi

# Start SearXNG using its own entrypoint script (backgrounded).
# The original script ends with 'exec granian ...', replacing the subshell's
# process — the background job eventually becomes the granian process.
sh "$SEARXNG_ENTRYPOINT" &

echo "[entrypoint] Waiting for SearXNG on port 8080..."
i=1
while [ "$i" -le 30 ]; do
  if wget -q --timeout=2 --spider http://127.0.0.1:8080/ 2>/dev/null; then
    echo "[entrypoint] SearXNG is up"
    break
  fi
  sleep 2
  i=$((i + 1))
done

# Exit if SearXNG never became ready within the 60-second window
if ! wget -q --timeout=2 --spider http://127.0.0.1:8080/ 2>/dev/null; then
  echo "[entrypoint] ERROR: SearXNG did not start within 60 seconds" >&2
  exit 1
fi

echo "[entrypoint] Starting auth proxy on port $PORT"
exec "$PYTHON" "$PROXY"
