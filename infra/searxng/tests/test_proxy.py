"""
Tests for infra/searxng/proxy.py

Run inside the Docker container (or any Linux env with the venv):
  python -m pytest infra/searxng/tests/test_proxy.py -v

Tests 1-2 use subprocess so they can test the module-level sys.exit check.
Tests 3-15 use a live proxy server backed by a fake upstream.
"""
import base64
import http.client
import os
import socket
import subprocess
import sys
import tempfile
import threading
import time
import unittest

# Must set the env var before importing proxy (module-level sys.exit check)
os.environ.setdefault("SEARXNG_API_KEY", "test-secret")
os.environ.setdefault("PORT", "0")

# proxy.py lives one directory above this file
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import proxy  # noqa: E402

_KEY = "test-secret"
_AUTH = "Basic " + base64.b64encode(b"api:test-secret").decode()
_WRONG_AUTH = "Basic " + base64.b64encode(b"api:wrong").decode()
_PROXY_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def _free_port() -> int:
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


def _get(port, path, auth=None):
    conn = http.client.HTTPConnection("127.0.0.1", port, timeout=5)
    headers = {"Authorization": auth} if auth else {}
    conn.request("GET", path, headers=headers)
    resp = conn.getresponse()
    body = resp.read()
    return resp, body


def _head(port, path, auth=None):
    conn = http.client.HTTPConnection("127.0.0.1", port, timeout=5)
    headers = {"Authorization": auth} if auth else {}
    conn.request("HEAD", path, headers=headers)
    resp = conn.getresponse()
    resp.read()
    return resp


# ---------------------------------------------------------------------------
# Tests 1-2: startup failure
# ---------------------------------------------------------------------------

class TestStartupFailure(unittest.TestCase):
    def _run_import(self, key):
        env = {k: v for k, v in os.environ.items() if k != "SEARXNG_API_KEY"}
        if key is not None:
            env["SEARXNG_API_KEY"] = key
        env["PORT"] = "0"
        return subprocess.run(
            [sys.executable, "-c",
             "import sys; sys.path.insert(0, '.'); import proxy"],
            capture_output=True,
            env=env,
            cwd=_PROXY_DIR,
        )

    def test_1_missing_key_causes_startup_failure(self):
        result = self._run_import(None)
        self.assertNotEqual(result.returncode, 0,
                            "proxy must exit non-zero when SEARXNG_API_KEY is unset")

    def test_2_empty_key_causes_startup_failure(self):
        result = self._run_import("")
        self.assertNotEqual(result.returncode, 0,
                            "proxy must exit non-zero when SEARXNG_API_KEY is empty")


# ---------------------------------------------------------------------------
# Shared fixture: live proxy + fake upstream
# ---------------------------------------------------------------------------

class _FakeUpstreamHandler(proxy.http.server.BaseHTTPRequestHandler):
    captured_headers = {}

    def do_GET(self):
        _FakeUpstreamHandler.captured_headers = dict(self.headers)
        body = b'{"results":[]}'
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, *a):
        pass


class _ProxyTestBase(unittest.TestCase):
    def setUp(self):
        # Fake upstream
        self._upstream_port = _free_port()
        self._upstream = proxy.http.server.ThreadingHTTPServer(
            ("127.0.0.1", self._upstream_port), _FakeUpstreamHandler
        )
        t = threading.Thread(target=self._upstream.serve_forever, daemon=True)
        t.start()

        # Patch proxy module to point at our fake upstream and mark it alive
        self._orig_port = proxy._UPSTREAM_PORT
        self._orig_alive = proxy._upstream_alive
        proxy._UPSTREAM_PORT = self._upstream_port
        proxy._upstream_alive = True

        # Proxy server
        self._proxy_port = _free_port()
        self._server = proxy.http.server.ThreadingHTTPServer(
            ("127.0.0.1", self._proxy_port), proxy._Handler
        )
        t2 = threading.Thread(target=self._server.serve_forever, daemon=True)
        t2.start()
        time.sleep(0.05)

    def tearDown(self):
        self._server.shutdown()
        self._upstream.shutdown()
        proxy._UPSTREAM_PORT = self._orig_port
        proxy._upstream_alive = self._orig_alive


# ---------------------------------------------------------------------------
# Tests 3-7: authentication
# ---------------------------------------------------------------------------

class TestAuth(_ProxyTestBase):
    def test_3_missing_authorization_returns_401(self):
        resp, _ = _get(self._proxy_port, "/")
        self.assertEqual(resp.status, 401)
        self.assertIn("WWW-Authenticate", dict(resp.getheaders()))

    def test_4_invalid_basic_auth_returns_401(self):
        resp, _ = _get(self._proxy_port, "/", auth="Basic !!!notbase64!!!")
        self.assertEqual(resp.status, 401)

    def test_5_wrong_password_returns_401(self):
        resp, _ = _get(self._proxy_port, "/", auth=_WRONG_AUTH)
        self.assertEqual(resp.status, 401)

    def test_6_correct_credentials_reach_upstream(self):
        resp, body = _get(self._proxy_port, "/search?q=test&format=json", auth=_AUTH)
        self.assertEqual(resp.status, 200)
        self.assertIn(b"results", body)

    def test_7_authorization_header_not_forwarded_upstream(self):
        _FakeUpstreamHandler.captured_headers = {}
        _get(self._proxy_port, "/search?q=test", auth=_AUTH)
        time.sleep(0.05)
        headers_lower = {k.lower() for k in _FakeUpstreamHandler.captured_headers}
        self.assertNotIn("authorization", headers_lower,
                         "Authorization must be stripped before forwarding")


# ---------------------------------------------------------------------------
# Tests 8-9: /health endpoint
# ---------------------------------------------------------------------------

class TestHealth(_ProxyTestBase):
    def test_8_health_200_when_upstream_alive(self):
        proxy._upstream_alive = True
        resp, body = _get(self._proxy_port, "/health")
        self.assertEqual(resp.status, 200)
        self.assertEqual(body, b"ok\n")

    def test_9_health_503_when_upstream_down(self):
        proxy._upstream_alive = False
        resp, _ = _get(self._proxy_port, "/health")
        self.assertEqual(resp.status, 503)


# ---------------------------------------------------------------------------
# Test 10: entrypoint exits if SearXNG never starts (shell-level)
# ---------------------------------------------------------------------------

class TestEntrypointTimeout(unittest.TestCase):
    @unittest.skipUnless(sys.platform != "win32", "requires sh (Linux/Docker)")
    def test_10_startup_fails_if_searxng_never_ready(self):
        """entrypoint.sh must exit non-zero when SearXNG never comes up."""
        with tempfile.TemporaryDirectory() as tmpdir:
            # Stub wget to always fail
            fake_wget = os.path.join(tmpdir, "wget")
            with open(fake_wget, "w") as f:
                f.write("#!/bin/sh\nexit 1\n")
            os.chmod(fake_wget, 0o755)
            # Stub sh to prevent the real SearXNG entrypoint from running
            fake_sh = os.path.join(tmpdir, "sh")
            with open(fake_sh, "w") as f:
                f.write("#!/bin/sh\nexit 0\n")
            os.chmod(fake_sh, 0o755)

            env = {
                **os.environ,
                "SEARXNG_API_KEY": "test",
                "PORT": "0",
                "PATH": tmpdir + ":" + os.environ.get("PATH", ""),
            }
            entrypoint = os.path.join(_PROXY_DIR, "entrypoint.sh")
            result = subprocess.run(
                ["/bin/sh", entrypoint],
                capture_output=True,
                env=env,
                timeout=15,
            )
            self.assertNotEqual(result.returncode, 0,
                                "entrypoint must exit non-zero when SearXNG never starts")


# ---------------------------------------------------------------------------
# Test 11: upstream termination detected
# ---------------------------------------------------------------------------

class TestUpstreamTermination(_ProxyTestBase):
    def test_11_upstream_termination_detected(self):
        """Simulates SearXNG dying — health must return 503."""
        proxy._upstream_alive = False
        resp, _ = _get(self._proxy_port, "/health")
        self.assertEqual(resp.status, 503)


# ---------------------------------------------------------------------------
# Test 12: concurrent requests
# ---------------------------------------------------------------------------

class TestConcurrency(_ProxyTestBase):
    def test_12_concurrent_requests_all_succeed(self):
        results = []
        lock = threading.Lock()

        def worker():
            try:
                resp, _ = _get(self._proxy_port, "/search?q=hi", auth=_AUTH)
                with lock:
                    results.append(resp.status)
            except Exception as e:
                with lock:
                    results.append(f"error: {e}")

        threads = [threading.Thread(target=worker) for _ in range(10)]
        for t in threads:
            t.start()
        for t in threads:
            t.join(timeout=10)

        self.assertEqual(len(results), 10, "all 10 concurrent requests must complete")
        for status in results:
            self.assertEqual(status, 200, f"expected 200, got {status}")


# ---------------------------------------------------------------------------
# Test 13: upstream connection error returns controlled 503
# ---------------------------------------------------------------------------

class TestUpstreamError(unittest.TestCase):
    def setUp(self):
        # Use a port where nothing is listening → ConnectionRefusedError → 503
        self._dead_port = _free_port()
        # Don't bind anything to self._dead_port

        self._orig_port = proxy._UPSTREAM_PORT
        self._orig_alive = proxy._upstream_alive
        proxy._UPSTREAM_PORT = self._dead_port
        proxy._upstream_alive = True

        self._proxy_port = _free_port()
        self._server = proxy.http.server.ThreadingHTTPServer(
            ("127.0.0.1", self._proxy_port), proxy._Handler
        )
        t = threading.Thread(target=self._server.serve_forever, daemon=True)
        t.start()
        time.sleep(0.05)

    def tearDown(self):
        self._server.shutdown()
        proxy._UPSTREAM_PORT = self._orig_port
        proxy._upstream_alive = self._orig_alive

    def test_13_upstream_unavailable_returns_503(self):
        resp, _ = _get(self._proxy_port, "/search?q=test", auth=_AUTH)
        self.assertEqual(resp.status, 503)


# ---------------------------------------------------------------------------
# Test 14: HEAD correctness
# ---------------------------------------------------------------------------

class TestHEAD(_ProxyTestBase):
    def test_14_head_health_no_body_correct_status(self):
        proxy._upstream_alive = True
        resp = _head(self._proxy_port, "/health")
        self.assertEqual(resp.status, 200)
        # HEAD must not send a body — http.client reads 0 bytes for HEAD
        # Verify Content-Length is present and matches GET body
        headers = dict(resp.getheaders())
        cl = headers.get("Content-Length") or headers.get("content-length")
        self.assertIsNotNone(cl, "HEAD /health must include Content-Length")
        self.assertEqual(cl, "3")  # "ok\n" is 3 bytes

    def test_14b_head_unauth_returns_401(self):
        resp = _head(self._proxy_port, "/search?q=test")
        self.assertEqual(resp.status, 401)


# ---------------------------------------------------------------------------
# Test 15: no duplicate Content-Length in proxied responses
# ---------------------------------------------------------------------------

class TestNoDuplicateContentLength(_ProxyTestBase):
    def test_15_no_duplicate_content_length_header(self):
        resp, body = _get(self._proxy_port, "/search?q=test", auth=_AUTH)
        self.assertEqual(resp.status, 200)
        # http.client's getheaders() returns all header instances — count them
        cl_count = sum(1 for name, _ in resp.getheaders()
                       if name.lower() == "content-length")
        self.assertEqual(cl_count, 1,
                         f"expected exactly 1 Content-Length, got {cl_count}")


if __name__ == "__main__":
    unittest.main(verbosity=2)
