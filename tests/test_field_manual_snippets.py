import email.utils
import ipaddress
import json
import pathlib
import random
import re
import socket
import time
import unittest
from datetime import datetime, timedelta, timezone
from urllib.parse import urlparse

REPO_ROOT = pathlib.Path(__file__).resolve().parents[1]
CODEX_PATH = REPO_ROOT / "public" / "js" / "data" / "codexEntries.js"


def extract_good_pattern(title: str) -> str:
    text = CODEX_PATH.read_text(encoding="utf-8")
    pattern = re.compile(
        r"title:\s*'" + re.escape(title) + r"'.*?goodPattern:\s*(\"(?:\\.|[^\"\\])*\")",
        re.DOTALL,
    )
    match = pattern.search(text)
    if not match:
        raise AssertionError(f"Could not extract goodPattern for {title!r} from {CODEX_PATH}")
    return json.loads(match.group(1))


class FieldManualSnippetExecutionTests(unittest.TestCase):
    def _load_safe_https_get(self, addrinfo_fn, client_mock):
        code = extract_good_pattern("Unrestricted Outbound Egress")
        self.assertNotIn("ip.ipv4_mapped", code, "must not use bare ip.ipv4_mapped (raises AttributeError on IPv4Address)")
        self.assertIn('getattr(ip, "ipv4_mapped", None) or ip', code)

        class MockSocket:
            SOCK_STREAM = socket.SOCK_STREAM
            getaddrinfo = staticmethod(addrinfo_fn)

        ns = {
            "urlparse": urlparse,
            "socket": MockSocket,
            "ipaddress": ipaddress,
            "pinned_tls_client": client_mock,
        }
        exec(compile(code, "codexEntries:Unrestricted Outbound Egress", "exec"), ns)
        return ns["safe_https_get"]

    def _load_retry_helpers(self, sleep_fn):
        code = extract_good_pattern("Immediate Tight-Loop Retries on HTTP 429")
        self.assertIn("parsedate_to_datetime", code)
        self.assertIn("tzinfo is None", code)

        class MockTime:
            time = staticmethod(time.time)
            sleep = staticmethod(sleep_fn)

        ns = {
            "email": email,
            "time": MockTime,
            "random": random,
            "timezone": timezone,
        }
        exec(compile(code, "codexEntries:Immediate Tight-Loop Retries on HTTP 429", "exec"), ns)
        return ns["parse_retry_after"], ns["post_with_backoff"], ns["MAX_BACKOFF_SECS"], ns["MAX_RETRIES"]

    def test_safe_https_get_allows_public_ipv4_without_attribute_error(self):
        calls = []

        class MockClient:
            def get(self, url, **kwargs):
                calls.append((url, kwargs))
                return {"ok": True, "url": url, "kwargs": kwargs}

        def fake_getaddrinfo(host, port, type=None):
            return [(socket.AF_INET, socket.SOCK_STREAM, 6, "", ("93.184.216.34", port))]

        safe_https_get = self._load_safe_https_get(fake_getaddrinfo, MockClient())
        res = safe_https_get("https://api.example.com/v1/items", {"api.example.com"})
        self.assertTrue(res["ok"])
        self.assertEqual(len(calls), 1)
        _, kwargs = calls[0]
        self.assertEqual(kwargs["pinned_ip"], "93.184.216.34")
        self.assertEqual(kwargs["sni"], "api.example.com")
        self.assertIs(kwargs["allow_redirects"], False)

    def test_safe_https_get_rejects_scheme_host_and_blocked_ips(self):
        class MockClient:
            def get(self, url, **kwargs):
                raise AssertionError("client.get should not be called for blocked destinations")

        blocked_ips = [
            "169.254.169.254",
            "127.0.0.1",
            "10.0.0.1",
            "::1",
            "fe80::1",
            "fc00::1",
            "::ffff:169.254.169.254",
        ]
        for bad_ip in blocked_ips:
            with self.subTest(bad_ip=bad_ip):
                def fake_getaddrinfo(host, port, type=None, ip_val=bad_ip):
                    family = socket.AF_INET6 if ":" in ip_val else socket.AF_INET
                    return [(family, socket.SOCK_STREAM, 6, "", (ip_val, port))]

                safe_https_get = self._load_safe_https_get(fake_getaddrinfo, MockClient())
                with self.assertRaises(PermissionError):
                    safe_https_get("https://api.example.com/v1/items", {"api.example.com"})

        safe_https_get = self._load_safe_https_get(
            lambda host, port, type=None: [(socket.AF_INET, socket.SOCK_STREAM, 6, "", ("93.184.216.34", port))],
            MockClient(),
        )
        with self.assertRaises(PermissionError):
            safe_https_get("http://api.example.com/v1/items", {"api.example.com"})
        with self.assertRaises(PermissionError):
            safe_https_get("https://evil.example.net/v1/items", {"api.example.com"})

    def test_retry_after_parser_handles_all_edge_cases(self):
        parse_retry_after, _, max_backoff, _ = self._load_retry_helpers(lambda s: None)

        self.assertEqual(parse_retry_after("12"), 12.0)
        self.assertEqual(parse_retry_after("999999"), max_backoff)
        self.assertEqual(parse_retry_after("-5"), 0.0)
        self.assertIsNone(parse_retry_after(None))
        self.assertIsNone(parse_retry_after(""))
        self.assertIsNone(parse_retry_after("not-a-valid-header"))

        aware_future = datetime.now(timezone.utc) + timedelta(seconds=10)
        aware_hdr = email.utils.format_datetime(aware_future, usegmt=True)
        aware_wait = parse_retry_after(aware_hdr)
        self.assertIsNotNone(aware_wait)
        self.assertGreaterEqual(aware_wait, 0.0)
        self.assertLessEqual(aware_wait, max_backoff)

        naive_hdr = aware_future.strftime("%a, %d %b %Y %H:%M:%S")
        naive_wait = parse_retry_after(naive_hdr)
        self.assertIsNotNone(naive_wait)
        self.assertGreaterEqual(naive_wait, 0.0)
        self.assertLessEqual(naive_wait, max_backoff)

        past_hdr = email.utils.format_datetime(datetime.now(timezone.utc) - timedelta(seconds=120), usegmt=True)
        self.assertEqual(parse_retry_after(past_hdr), 0.0)

        far_future = email.utils.format_datetime(datetime.now(timezone.utc) + timedelta(hours=2), usegmt=True)
        self.assertEqual(parse_retry_after(far_future), max_backoff)

    def test_post_with_backoff_recovers_and_never_returns_none_on_exhaustion(self):
        sleeps = []
        _, post_with_backoff, max_backoff, max_retries = self._load_retry_helpers(lambda s: sleeps.append(s))

        class Resp:
            def __init__(self, status_code, headers=None):
                self.status_code = status_code
                self.headers = headers or {}

        seq = [Resp(429, {"Retry-After": "999999"}), Resp(200)]

        class RecoverClient:
            def post(self, url, json=None):
                return seq.pop(0)

        out = post_with_backoff(RecoverClient(), "https://api.example.com", {"a": 1})
        self.assertEqual(out.status_code, 200)
        self.assertEqual(sleeps, [max_backoff])

        sleeps.clear()

        class Always429Client:
            def post(self, url, json=None):
                return Resp(429, {"Retry-After": "1"})

        with self.assertRaises(RuntimeError) as ctx:
            post_with_backoff(Always429Client(), "https://api.example.com", {"a": 1})
        self.assertIn("retry_exhausted:status=429", str(ctx.exception))
        self.assertEqual(len(sleeps), max_retries - 1)


if __name__ == "__main__":
    unittest.main()
