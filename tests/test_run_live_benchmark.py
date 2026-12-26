"""Deterministic unit tests for scripts/run_live_benchmark.py."""
from __future__ import annotations

import importlib.util
import json
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location("run_live_benchmark", ROOT / "scripts" / "run_live_benchmark.py")
bench = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(bench)


class PercentileTests(unittest.TestCase):
    def test_empty_is_zero(self):
        self.assertEqual(bench.percentile([], 95), 0.0)

    def test_nearest_rank(self):
        values = [float(v) for v in range(1, 26)]  # 1..25
        self.assertEqual(bench.percentile(values, 95), 24.0)
        self.assertEqual(bench.percentile(values, 50), 13.0)
        self.assertEqual(bench.percentile(values, 100), 25.0)
        self.assertEqual(bench.percentile([5.0], 95), 5.0)

    def test_unsorted_input(self):
        self.assertEqual(bench.percentile([9.0, 1.0, 5.0, 3.0], 50), 3.0)


class RunBenchmarkTests(unittest.TestCase):
    def test_report_fields_and_aggregates(self):
        cases = [{"i": i} for i in range(25)]
        calls = []

        def call_fn(case):
            calls.append(case["i"])
            # 20 successes, 5 failures; cost accrues for every call; retries summed.
            ok = case["i"] % 5 != 0
            return ok, 0.00001, (1 if case["i"] in (3, 7) else 0)

        with tempfile.TemporaryDirectory() as tmp:
            out = Path(tmp) / "nested" / "report.json"
            report = bench.run_benchmark(call_fn, cases, "test-model", "test-provider", out)
            written = json.loads(out.read_text(encoding="utf-8"))

        self.assertEqual(calls, list(range(25)))
        self.assertEqual(written, report)
        self.assertEqual(
            set(report),
            {
                "model_id",
                "provider",
                "run_timestamp_utc",
                "sample_size",
                "p50_latency_ms",
                "p95_latency_ms",
                "p99_latency_ms",
                "rate_limit_retries",
                "success_rate_pct",
                "cost_per_1k_success_usd",
            },
        )
        self.assertEqual(report["model_id"], "test-model")
        self.assertEqual(report["provider"], "test-provider")
        self.assertEqual(report["sample_size"], 25)
        self.assertEqual(report["rate_limit_retries"], 2)
        self.assertEqual(report["success_rate_pct"], 80.0)
        # 25 calls * $0.00001 = $0.00025 total / 20 successes * 1000 = $0.0125
        self.assertEqual(report["cost_per_1k_success_usd"], 0.0125)
        self.assertGreaterEqual(report["p50_latency_ms"], 0.0)
        self.assertGreaterEqual(report["p95_latency_ms"], report["p50_latency_ms"])

    def test_no_successes_has_zero_cost(self):
        with tempfile.TemporaryDirectory() as tmp:
            out = Path(tmp) / "report.json"
            report = bench.run_benchmark(lambda c: (False, 0.5, 0), [{"a": 1}], "m", "p", out)
        self.assertEqual(report["success_rate_pct"], 0.0)
        self.assertEqual(report["cost_per_1k_success_usd"], 0.0)

    def test_empty_cases(self):
        with tempfile.TemporaryDirectory() as tmp:
            out = Path(tmp) / "report.json"
            report = bench.run_benchmark(lambda c: (True, 1.0, 0), [], "m", "p", out)
        self.assertEqual(report["sample_size"], 0)
        self.assertEqual(report["p50_latency_ms"], 0.0)
        self.assertEqual(report["p95_latency_ms"], 0.0)


class PublishedReportTests(unittest.TestCase):
    def test_published_reports_match_schema_required_fields(self):
        schema = json.loads((ROOT / "artifacts" / "live_benchmark.schema.json").read_text(encoding="utf-8"))
        self.assertEqual(schema["$schema"], "https://json-schema.org/draft/2020-12/schema")
        self.assertEqual(schema["properties"]["sample_size"]["minimum"], 100)
        for rel in ("artifacts/live_benchmark.json", "public/data/live_benchmark.json"):
            data = json.loads((ROOT / rel).read_text(encoding="utf-8"))
            for key in schema["required"]:
                self.assertIn(key, data, f"{rel} missing {key}")
            self.assertGreaterEqual(data["sample_size"], 100)
            try:
                import jsonschema  # optional dependency
            except ImportError:
                continue
            jsonschema.Draft202012Validator(schema, format_checker=jsonschema.Draft202012Validator.FORMAT_CHECKER).validate(data)

    def test_published_suites_are_labeled_and_structured_tokens_are_in_range(self):
        data = json.loads((ROOT / "public" / "data" / "live_benchmark.json").read_text(encoding="utf-8"))
        labels = [suite["label"] for suite in data["suites"]]
        self.assertEqual(labels[0], "Structured Agentic Payload (avg 150–350 tok)")
        self.assertEqual(labels[1], "Ingress Binary Gate Probe (avg 2 tok)")
        structured = data["suites"][0]
        self.assertEqual(structured["sample_size"], 100)
        self.assertGreaterEqual(structured["avg_completion_tokens"], 150)
        self.assertLessEqual(structured["avg_completion_tokens"], 350)
        self.assertEqual(data["suites"][1]["avg_completion_tokens"], 2)
        self.assertTrue(hasattr(bench, "attach_suites"))
        self.assertEqual(bench.STRUCTURED_SUITE_LABEL, labels[0])


if __name__ == "__main__":
    sys.exit(unittest.main())
