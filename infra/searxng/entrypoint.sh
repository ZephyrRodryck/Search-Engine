#!/bin/sh
# Starts nginx (Basic Auth on $PORT) in front of SearXNG (port 8080).
# SEARXNG_API_KEY must be set; it becomes the Basic Auth password for username "api".
set -e

PORT="${PORT:-10000}"

if [ -z "$SEARXNG_API_KEY" ]; then
  echo "[entrypoint] ERROR: SEARXNG_API_KEY is not set" >&2
  exit 1
fi

# Create the htpasswd file (username: api, password: $SEARXNG_API_KEY)
htpasswd -cb /etc/nginx/.htpasswd api "$SEARXNG_API_KEY"
chmod 600 /etc/nginx/.htpasswd

# Write nginx config — nginx pid goes to /tmp so it doesn't need /run access
cat > /tmp/nginx.conf << NGINXCFG
worker_processes 1;
pid /tmp/nginx.pid;
error_log /dev/stderr warn;

events { worker_connections 256; }

http {
  access_log off;

  server {
    listen ${PORT};

    # Unauthenticated health probe for Render's health check
    location /health {
      return 200 "ok\n";
      add_header Content-Type text/plain;
    }

    # All other paths require Basic Auth
    location / {
      auth_basic "Private";
      auth_basic_user_file /etc/nginx/.htpasswd;

      proxy_pass         http://127.0.0.1:8080;
      proxy_set_header   Host \$http_host;
      proxy_set_header   X-Forwarded-Proto https;
      proxy_read_timeout 30s;
      proxy_send_timeout 10s;
    }
  }
}
NGINXCFG

# Start SearXNG (original tini + entrypoint) in the background.
# The script drops to the searxng user internally via su.
/sbin/tini -- /usr/local/searxng/dockerfiles/docker-entrypoint.sh &

# Give SearXNG time to bind before nginx begins proxying
echo "[entrypoint] Waiting for SearXNG to start on port 8080..."
for i in $(seq 1 30); do
  if wget -q --spider http://127.0.0.1:8080/ 2>/dev/null; then
    echo "[entrypoint] SearXNG is up"
    break
  fi
  sleep 2
done

# Start nginx in the foreground; becomes the container's main process
echo "[entrypoint] Starting nginx on port $PORT"
exec nginx -c /tmp/nginx.conf -g "daemon off;"
