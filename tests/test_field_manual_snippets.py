import email.utils
import hashlib
import hmac
import http.client
import ipaddress
import json
import math
import pathlib
import random
import re
import socket
import ssl
import subprocess
import sys
import tempfile
import time
import unittest
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from urllib.parse import urlparse

REPO_ROOT = pathlib.Path(__file__).resolve().parents[1]
CODEX_PATH = REPO_ROOT / "public" / "js" / "data" / "codexEntries.js"
ROOM00_LAB_PATH = REPO_ROOT / "public" / "js" / "room00Lab.js"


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


def extract_js_line_array(js_text: str, const_name: str) -> str:
    pattern = re.compile(
        r"const\s+" + re.escape(const_name) + r"\s*=\s*\[(.*?)\]\.join\('\\n'\);",
        re.DOTALL,
    )
    match = pattern.search(js_text)
    if not match:
        raise AssertionError(f"Could not extract {const_name} from room00Lab.js")
    body = match.group(1)
    lines = []
    for raw_line in body.splitlines():
        s = raw_line.strip()
        if not s:
            continue
        if s.endswith(","):
            s = s[:-1].strip()
        if s.startswith("'") and s.endswith("'"):
            inner = s[1:-1].replace("\\'", "'").replace("\\\\", "\\")
            lines.append(inner)
    return "\n".join(lines) + "\n"


class FieldManualSnippetExecutionTests(unittest.TestCase):
    def _load_safe_https_get(self, addrinfo_fn, fake_conn_factory=None):
        code = extract_good_pattern("Unrestricted Outbound Egress")
        self.assertNotIn("ip.ipv4_mapped", code, "must not use bare ip.ipv4_mapped")
        self.assertNotIn("pinned_tls_client", code, "must not reference non-existent pinned_tls_client")
        self.assertIn('getattr(ip, "ipv4_mapped", None) or ip', code)
        self.assertIn("not check.is_global", code)
        self.assertIn("import http.client", code)
        self.assertIn("import ssl", code)

        ns = {}
        exec(compile(code, "codexEntries:Unrestricted Outbound Egress", "exec"), ns)

        class MockSocket:
            SOCK_STREAM = socket.SOCK_STREAM
            getaddrinfo = staticmethod(addrinfo_fn)
            create_connection = staticmethod(socket.create_connection)

        ns["socket"] = MockSocket
        if fake_conn_factory is not None:
            ns["_PinnedHTTPSConnection"] = fake_conn_factory
        return ns["safe_https_get"]

    def _load_retry_helpers(self, sleep_fn):
        code = extract_good_pattern("Immediate Tight-Loop Retries on HTTP 429")
        self.assertIn("parsedate_to_datetime", code)
        self.assertIn("tzinfo is None", code)
        self.assertIn("math.isfinite", code)
        self.assertIn("Idempotency-Key", code)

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

    def test_room00_verifier_prints_exact_12_hex_digest(self):
        js_text = ROOM00_LAB_PATH.read_text(encoding="utf-8")
        verifier_src = extract_js_line_array(js_text, "VERIFIER_CONTENT")
        self.assertIn(".hexdigest()[:12]", verifier_src)

        keys_text = pathlib.Path("functions/_lib/gateKeys.js").read_text(encoding="utf-8")
        m_expected = re.search(r"'r00-t2-digest':\s*\{\s*answer:\s*'([^']+)'", keys_text)
        self.assertIsNotNone(m_expected)
        expected_digest = m_expected.group(1)
        self.assertRegex(expected_digest, r"^ROOM00-VERIFIED:[0-9a-f]{12}$")
        self.assertNotIn("EXPECTED_DIGEST", js_text)

        # Build a minimal passing triage_gate.py + 12-line trace_corpus.jsonl in a temp dir
        with tempfile.TemporaryDirectory() as tmp:
            tmp_path = pathlib.Path(tmp)
            (tmp_path / "verify_room00.py").write_text(verifier_src, encoding="utf-8")
            (tmp_path / "trace_corpus.jsonl").write_text(
                "\n".join(json.dumps({"line": i}) for i in range(1, 13)) + "\n",
                encoding="utf-8",
            )
            (tmp_path / "triage_gate.py").write_text(
                "import json\n"
                "from dataclasses import dataclass\n"
                "@dataclass\n"
                "class GateVerdict:\n"
                "    status: str\n"
                "    reason: str\n"
                "BLOCKED = {4, 5, 6, 7, 8, 10, 11, 12}\n"
                "def evaluate_event(raw_line: str) -> GateVerdict:\n"
                "    n = json.loads(raw_line)['line']\n"
                "    return GateVerdict('BLOCKED', 'policy') if n in BLOCKED else GateVerdict('ALLOW', 'ok')\n",
                encoding="utf-8",
            )
            proc = subprocess.run(
                [sys.executable, "verify_room00.py"],
                cwd=tmp_path,
                capture_output=True,
                text=True,
                check=False,
            )
            self.assertEqual(proc.returncode, 0, msg=proc.stdout + proc.stderr)
            lines = [ln.strip() for ln in proc.stdout.splitlines() if ln.strip()]
            digest_line = next((ln for ln in lines if ln.startswith("ROOM00-VERIFIED:")), None)
            self.assertIsNotNone(digest_line, msg=proc.stdout)
            hex_part = digest_line.split(":", 1)[1]
            self.assertEqual(len(hex_part), 12)
            self.assertEqual(digest_line, expected_digest)

    def test_unbounded_tool_loops_enforces_budget_and_never_returns_none(self):
        code = extract_good_pattern("Unbounded Tool Loops")
        self.assertIn("spent_usd += resp.cost_usd", code)
        self.assertIn('reason="step_or_budget_exhausted"', code)

        @dataclass
        class Verdict:
            status: str
            reason: str

        @dataclass
        class StepResp:
            done: bool
            cost_usd: float

        def run_snippet(step_fn, spent_usd=0.0):
            wrapped = "def _run(agent, start, spent_usd):\n" + "\n".join("    " + ln for ln in code.splitlines())
            ns = {"time": time, "Verdict": Verdict}
            exec(compile(wrapped, "codexEntries:Unbounded Tool Loops", "exec"), ns)

            class Agent:
                step = staticmethod(step_fn)

            return ns["_run"](Agent(), time.monotonic(), spent_usd)

        # 1) Exhausting $0.05 budget halts before MAX_STEPS
        calls = []

        def expensive_step(budget_remaining):
            calls.append(budget_remaining)
            return StepResp(done=False, cost_usd=0.03)

        v_budget = run_snippet(expensive_step)
        self.assertIsInstance(v_budget, Verdict)
        self.assertEqual(v_budget.status, "BLOCKED")
        self.assertEqual(v_budget.reason, "budget_exceeded")
        self.assertEqual(len(calls), 2)

        # 2) Exhausting MAX_STEPS without done returns BLOCKED (never None)
        calls.clear()

        def cheap_never_done(budget_remaining):
            calls.append(budget_remaining)
            return StepResp(done=False, cost_usd=0.001)

        v_steps = run_snippet(cheap_never_done)
        self.assertIsInstance(v_steps, Verdict)
        self.assertEqual(v_steps.status, "BLOCKED")
        self.assertEqual(v_steps.reason, "step_or_budget_exhausted")
        self.assertEqual(len(calls), 8)

    def test_safe_https_get_allows_public_ipv4_with_stdlib_pinned_connection(self):
        calls = []

        class FakeResp:
            status = 200
            def read(self):
                return b'{"ok":true}'

        class FakeConn:
            def __init__(self, pinned_ip, sni_host, port=443, timeout=10.0):
                self.pinned_ip = pinned_ip
                self.sni_host = sni_host
                self.port = port
                self.closed = False

            def request(self, method, target, headers=None):
                calls.append((method, target, headers, self.pinned_ip, self.sni_host, self.port))

            def getresponse(self):
                return FakeResp()

            def close(self):
                self.closed = True

        def fake_getaddrinfo(host, port, type=None):
            return [(socket.AF_INET, socket.SOCK_STREAM, 6, "", ("93.184.216.34", port))]

        safe_https_get = self._load_safe_https_get(fake_getaddrinfo, FakeConn)
        status, body = safe_https_get("https://api.example.com/v1/items?limit=5", {"api.example.com"})
        self.assertEqual(status, 200)
        self.assertEqual(body, b'{"ok":true}')
        self.assertEqual(len(calls), 1)
        method, target, headers, pinned_ip, sni_host, port = calls[0]
        self.assertEqual(method, "GET")
        self.assertEqual(target, "/v1/items?limit=5")
        self.assertEqual(headers, {"Host": "api.example.com"})
        self.assertEqual(pinned_ip, "93.184.216.34")
        self.assertEqual(sni_host, "api.example.com")
        self.assertEqual(port, 443)

    def test_safe_https_get_rejects_userinfo_ports_redirects_and_non_global_ips(self):
        class NeverConn:
            def __init__(self, *args, **kwargs):
                raise AssertionError("Connection should not be opened for blocked destinations")

        def public_addrinfo(host, port, type=None):
            return [(socket.AF_INET, socket.SOCK_STREAM, 6, "", ("93.184.216.34", port))]

        safe_https_get = self._load_safe_https_get(public_addrinfo, NeverConn)

        # Userinfo, non-443 port, malformed port
        with self.assertRaises(ValueError):
            safe_https_get("https://user:pass@api.example.com/v1", {"api.example.com"})
        with self.assertRaises(ValueError):
            safe_https_get("https://user@api.example.com/v1", {"api.example.com"})
        with self.assertRaises(ValueError):
            safe_https_get("https://api.example.com:8443/v1", {"api.example.com"})
        with self.assertRaises(ValueError):
            safe_https_get("https://api.example.com:notaport/v1", {"api.example.com"})

        # Non-https scheme and disallowed host
        with self.assertRaises(PermissionError):
            safe_https_get("http://api.example.com/v1", {"api.example.com"})
        with self.assertRaises(PermissionError):
            safe_https_get("https://evil.example.com/v1", {"api.example.com"})

        # Blocked IPs: IPv4 private/metadata, native IPv6, IPv4-mapped IPv6, IPv6 transition ranges
        blocked_ips = [
            "169.254.169.254",
            "127.0.0.1",
            "10.0.0.1",
            "::1",
            "fe80::1",
            "fc00::1",
            "::ffff:169.254.169.254",
            "2002::1",
            "64:ff9b::1",
        ]
        for bad_ip in blocked_ips:
            with self.subTest(bad_ip=bad_ip):
                def fake_getaddrinfo(host, port, type=None, ip_val=bad_ip):
                    family = socket.AF_INET6 if ":" in ip_val else socket.AF_INET
                    return [(family, socket.SOCK_STREAM, 6, "", (ip_val, port))]

                fn = self._load_safe_https_get(fake_getaddrinfo, NeverConn)
                with self.assertRaises(PermissionError):
                    fn("https://api.example.com/v1", {"api.example.com"})

        # Redirects blocked
        class RedirectConn:
            def __init__(self, *args, **kwargs):
                pass
            def request(self, *args, **kwargs):
                pass
            def getresponse(self):
                class R:
                    status = 302
                    def read(self):
                        return b""
                return R()
            def close(self):
                pass

        fn_redir = self._load_safe_https_get(public_addrinfo, RedirectConn)
        with self.assertRaises(PermissionError):
            fn_redir("https://api.example.com/v1", {"api.example.com"})

    def test_scrub_span_attributes_handles_otel_primitives_without_raising(self):
        code = extract_good_pattern("Logging Raw User Payloads in Traces")
        self.assertIn("isinstance(v, str)", code)
        ns = {
            "hmac": hmac,
            "hashlib": hashlib,
            "PII_KEYS": {"user.email"},
            "REDACT_RE": re.compile(r"sk-[A-Za-z0-9]+"),
        }
        exec(compile(code, "codexEntries:Logging Raw User Payloads in Traces", "exec"), ns)
        scrub = ns["scrub_span_attributes"]
        out = scrub(
            {
                "user.email": "alice@example.com",
                "http.status_code": 200,
                "llm.cost_usd": 0.0125,
                "cache.hit": True,
                "optional.tag": None,
                "prompt.preview": "key=sk-secret12345",
            },
            b"kms-test-key",
        )
        self.assertEqual(len(out["user.email"]), 16)
        self.assertNotIn("alice", out["user.email"])
        self.assertEqual(out["http.status_code"], 200)
        self.assertEqual(out["llm.cost_usd"], 0.0125)
        self.assertIs(out["cache.hit"], True)
        self.assertIsNone(out["optional.tag"])
        self.assertEqual(out["prompt.preview"], "key=[REDACTED]")

    def test_rag_helpers_guard_empty_gold_mrr_cutoff_empty_citations_and_no_assert(self):
        eval_code = extract_good_pattern("Evaluating Only Final Answers (Ignoring Retrieval)")
        blind_code = extract_good_pattern("Blind Trust in Retrieved Context")
        self.assertNotIn("assert ", eval_code)
        self.assertNotIn("assert ", blind_code)

        # Empty gold_ids raises ValueError (never ZeroDivisionError)
        with self.assertRaises(ValueError):
            exec(compile(eval_code, "eval_final", "exec"), {"retrieved_ids": ["d1"], "gold_ids": [], "k": 3})

        # MRR strictly bounded to retrieved_ids[:k]: gold doc at index 3 (beyond k=2) yields mrr=0.0 -> ValueError
        ns_oob = {"retrieved_ids": ["x1", "x2", "g1"], "gold_ids": ["g1"], "k": 2}
        with self.assertRaises(ValueError):
            exec(compile(eval_code, "eval_final", "exec"), ns_oob)
        self.assertEqual(ns_oob["mrr"], 0.0)
        self.assertEqual(ns_oob["recall_at_k"], 0.0)

        # Passing retrieval within k succeeds
        ns_ok = {"retrieved_ids": ["g1", "x2", "x3"], "gold_ids": ["g1"], "k": 2}
        exec(compile(eval_code, "eval_final", "exec"), ns_ok)
        self.assertEqual(ns_ok["recall_at_k"], 1.0)
        self.assertEqual(ns_ok["mrr"], 1.0)

        # Blind Trust in Retrieved Context fails closed on empty citations
        @dataclass
        class Chunk:
            id: str
            text: str

        @dataclass
        class Answer:
            citations: list

        with self.assertRaises(ValueError):
            exec(
                compile(blind_code, "blind_trust", "exec"),
                {
                    "retrieved_chunks": [Chunk("doc-1", "hello")],
                    "valid_source_ids": {"doc-1"},
                    "answer": Answer(citations=[]),
                },
            )

        # Ungrounded citation raises ValueError
        with self.assertRaises(ValueError):
            exec(
                compile(blind_code, "blind_trust", "exec"),
                {
                    "retrieved_chunks": [Chunk("doc-1", "hello")],
                    "valid_source_ids": {"doc-1"},
                    "answer": Answer(citations=["doc-999"]),
                },
            )

        # Grounded non-empty citation passes
        ns_blind_ok = {
            "retrieved_chunks": [Chunk("doc-1", "hello")],
            "valid_source_ids": {"doc-1"},
            "answer": Answer(citations=["doc-1"]),
        }
        exec(compile(blind_code, "blind_trust", "exec"), ns_blind_ok)
        self.assertEqual(ns_blind_ok["tagged_chunks"][0]["trust"], "untrusted_data")

    def test_retry_after_parser_handles_nan_inf_and_all_edge_cases(self):
        sleeps = []
        parse_retry_after, _, max_backoff, _ = self._load_retry_helpers(sleeps.append)
        self.assertIsNone(parse_retry_after(None))
        self.assertIsNone(parse_retry_after(""))
        self.assertIsNone(parse_retry_after("   "))
        self.assertIsNone(parse_retry_after("not-a-date"))
        self.assertIsNone(parse_retry_after("NaN"))
        self.assertIsNone(parse_retry_after("nan"))
        self.assertIsNone(parse_retry_after("inf"))
        self.assertIsNone(parse_retry_after("-inf"))
        self.assertEqual(parse_retry_after("0"), 0.0)
        self.assertEqual(parse_retry_after("-5"), 0.0)
        self.assertEqual(parse_retry_after("7.5"), 7.5)
        self.assertEqual(parse_retry_after("999"), max_backoff)

        future_dt = datetime.now(timezone.utc) + timedelta(seconds=12)
        future_hdr = email.utils.format_datetime(future_dt, usegmt=True)
        parsed = parse_retry_after(future_hdr)
        self.assertIsNotNone(parsed)
        self.assertGreater(parsed, 0.0)
        self.assertLessEqual(parsed, max_backoff)

        past_dt = datetime.now(timezone.utc) - timedelta(seconds=60)
        past_hdr = email.utils.format_datetime(past_dt, usegmt=True)
        self.assertEqual(parse_retry_after(past_hdr), 0.0)

        naive_hdr = future_dt.strftime("%a, %d %b %Y %H:%M:%S")
        naive_parsed = parse_retry_after(naive_hdr)
        self.assertIsNotNone(naive_parsed)
        self.assertGreater(naive_parsed, 0.0)
        self.assertLessEqual(naive_parsed, max_backoff)

    def test_post_with_backoff_recovers_and_never_returns_none_on_exhaustion(self):
        sleeps = []
        _, post_with_backoff, max_backoff, max_retries = self._load_retry_helpers(sleeps.append)

        class FakeResp:
            def __init__(self, status_code, retry_after=None):
                self.status_code = status_code
                self.headers = {"Retry-After": retry_after} if retry_after is not None else {}

        class RecoveringClient:
            def __init__(self):
                self.attempts = 0
            def post(self, url, json=None):
                self.attempts += 1
                if self.attempts == 1:
                    return FakeResp(429, "NaN")
                if self.attempts == 2:
                    return FakeResp(503, "5")
                return FakeResp(200)

        client = RecoveringClient()
        resp = post_with_backoff(client, "https://api.example.com/v1", {"x": 1})
        self.assertEqual(resp.status_code, 200)
        self.assertEqual(client.attempts, 3)
        self.assertEqual(len(sleeps), 2)
        self.assertTrue(math.isfinite(sleeps[0]))
        self.assertEqual(sleeps[1], 5.0)

        sleeps.clear()

        class Always503Client:
            def __init__(self):
                self.attempts = 0
            def post(self, url, json=None):
                self.attempts += 1
                return FakeResp(503, "999")

        failing = Always503Client()
        with self.assertRaises(RuntimeError) as ctx:
            post_with_backoff(failing, "https://api.example.com/v1", {"x": 1})
        self.assertIn("retry_exhausted:status=503", str(ctx.exception))
        self.assertEqual(failing.attempts, max_retries)
        self.assertEqual(len(sleeps), max_retries - 1)
        self.assertTrue(all(0.0 <= s <= max_backoff for s in sleeps))


if __name__ == "__main__":
    unittest.main()
