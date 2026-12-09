"""
Minimal auth proxy for SearXNG.
Runs on $PORT (default 10000); forwards authenticated GET requests to SearXNG on 8080.
Uses only Python stdlib — no additional dependencies beyond what ships in the venv.
"""
import base64
import hmac
import http.client
import http.server
import os
import signal
import sys
import threading
import time

_API_KEY: str = os.environ.get("SEARXNG_API_KEY", "")
_PORT: int = int(os.environ.get("PORT", "10000"))
_UPSTREAM_HOST = "127.0.0.1"
_UPSTREAM_PORT = 8080

# Fail-closed: refuse to start without a key — no fail-open path exists
if not _API_KEY:
    print("[proxy] ERROR: SEARXNG_API_KEY must be set", file=sys.stderr, flush=True)
    sys.exit(1)

# Hop-by-hop and sensitive headers — strip before forwarding upstream
_STRIP_UPSTREAM = frozenset([
    "authorization", "connection", "host", "keep-alive",
    "proxy-authenticate", "proxy-authorization",
    "te", "trailer", "transfer-encoding", "upgrade",
])

# Headers to strip from upstream response (we set content-length ourselves)
_STRIP_RESPONSE = frozenset([
    "connection", "keep-alive", "transfer-encoding", "content-length",
])

# Upstream liveness flag — updated by _watchdog thread
_upstream_alive = True
_alive_lock = threading.Lock()


def _probe_upstream() -> bool:
    try:
        conn = http.client.HTTPConnection(_UPSTREAM_HOST, _UPSTREAM_PORT, timeout=3)
        conn.request("GET", "/")
        conn.getresponse().read()
        return True
    except Exception:
        return False


def _watchdog() -> None:
    global _upstream_alive
    while True:
        alive = _probe_upstream()
        with _alive_lock:
            _upstream_alive = alive
        time.sleep(5)


def _authorized(header_value: str) -> bool:
    if not header_value or not header_value.startswith("Basic "):
        return False
    try:
        decoded = base64.b64decode(header_value[6:]).decode("utf-8", errors="strict")
        username, _, password = decoded.partition(":")
        # Constant-time comparison to prevent timing attacks
        return hmac.compare_digest(username, "api") and hmac.compare_digest(password, _API_KEY)
    except Exception:
        return False


class _Handler(http.server.BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, fmt: str, *args: object) -> None:
        # Suppress access log — avoids leaking query strings or auth headers
        pass

    def _send(self, status: int, body: bytes, content_type: str = "text/plain") -> None:
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Connection", "close")
        self.end_headers()
        self.wfile.write(body)

    def _health_status(self) -> int:
        with _alive_lock:
            return 200 if _upstream_alive else 503

    def do_GET(self) -> None:  # noqa: N802
        if self.path == "/health":
            status = self._health_status()
            body = b"ok\n" if status == 200 else b"Search provider unavailable\n"
            self._send(status, body)
            return

        if not _authorized(self.headers.get("Authorization", "")):
            self.send_response(401)
            self.send_header("WWW-Authenticate", 'Basic realm="Private"')
            self.send_header("Content-Length", "13")
            self.send_header("Connection", "close")
            self.end_headers()
            self.wfile.write(b"Unauthorized\n")
            return

        try:
            conn = http.client.HTTPConnection(_UPSTREAM_HOST, _UPSTREAM_PORT, timeout=35)
            forward_headers = {
                k: v for k, v in self.headers.items()
                if k.lower() not in _STRIP_UPSTREAM
            }
            forward_headers["Host"] = f"{_UPSTREAM_HOST}:{_UPSTREAM_PORT}"
            conn.request("GET", self.path, headers=forward_headers)
            resp = conn.getresponse()
            body = resp.read()

            self.send_response(resp.status)
            for name, value in resp.getheaders():
                if name.lower() not in _STRIP_RESPONSE:
                    self.send_header(name, value)
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Connection", "close")
            self.end_headers()
            self.wfile.write(body)
        except (ConnectionRefusedError, TimeoutError, OSError):
            self._send(503, b"Search provider unavailable\n")

    def do_HEAD(self) -> None:  # noqa: N802
        if self.path == "/health":
            status = self._health_status()
            body_len = 3 if status == 200 else 28  # matches GET body lengths
            self.send_response(status)
            self.send_header("Content-Length", str(body_len))
            self.send_header("Connection", "close")
            self.end_headers()
            return
        if not _authorized(self.headers.get("Authorization", "")):
            self.send_response(401)
            self.send_header("WWW-Authenticate", 'Basic realm="Private"')
            self.send_header("Connection", "close")
            self.end_headers()
            return
        self.send_response(200)
        self.send_header("Connection", "close")
        self.end_headers()


def _main() -> None:
    t = threading.Thread(target=_watchdog, daemon=True)
    t.start()

    server = http.server.ThreadingHTTPServer(("0.0.0.0", _PORT), _Handler)
    print(f"[proxy] Auth proxy listening on 0.0.0.0:{_PORT}", flush=True)

    def _shutdown(signum: int, frame: object) -> None:
        print("[proxy] Shutting down", flush=True)
        server.shutdown()
        sys.exit(0)

    signal.signal(signal.SIGTERM, _shutdown)
    signal.signal(signal.SIGINT, _shutdown)
    server.serve_forever()


if __name__ == "__main__":
    _main()
