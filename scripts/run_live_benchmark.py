from __future__ import annotations

import json
import math
import statistics
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Callable


def percentile(values: list[float], pct: float) -> float:
    if not values:
        return 0.0
    ordered = sorted(values)
    idx = max(0, math.ceil((pct / 100.0) * len(ordered)) - 1)
    return ordered[idx]


def run_benchmark(
    call_fn: Callable[[dict], tuple[bool, float, int]],
    cases: list[dict],
    model_id: str,
    provider: str,
    output_path: Path,
) -> dict:
    """
    call_fn(case) -> (succeeded: bool, cost_usd: float, retries_429: int)
    """
    latencies_ms: list[float] = []
    successes = 0
    total_cost_usd = 0.0
    total_retries = 0

    for case in cases:
        t0 = time.perf_counter()
        ok, cost_usd, retries = call_fn(case)
        latencies_ms.append((time.perf_counter() - t0) * 1000.0)
        total_cost_usd += cost_usd
        total_retries += retries
        if ok:
            successes += 1

    success_rate = (successes / len(cases) * 100.0) if cases else 0.0
    cost_per_1k_success = ((total_cost_usd / successes) * 1000.0) if successes > 0 else 0.0

    report = {
        "model_id": model_id,
        "provider": provider,
        "run_timestamp_utc": datetime.now(timezone.utc).isoformat(),
        "sample_size": len(cases),
        "p50_latency_ms": round(statistics.median(latencies_ms), 1) if latencies_ms else 0.0,
        "p95_latency_ms": round(percentile(latencies_ms, 95), 1),
        "p99_latency_ms": round(percentile(latencies_ms, 99), 1),
        "rate_limit_retries": total_retries,
        "success_rate_pct": round(success_rate, 2),
        "cost_per_1k_success_usd": round(cost_per_1k_success, 4),
    }

    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text(json.dumps(report, indent=2), encoding="utf-8")
    return report


STRUCTURED_SUITE_LABEL = "Structured Agentic Payload (avg 150–350 tok)"
INGRESS_SUITE_LABEL = "Ingress Binary Gate Probe (avg 2 tok)"

# Published Cloudflare Workers AI rates used for @cf/meta/llama-3.1-8b-instruct-fast.
# The pricing table lists the fp8-fast equivalent at $0.045 / M input and $0.384 / M output.
INPUT_USD_PER_MILLION = 0.045
OUTPUT_USD_PER_MILLION = 0.384


def token_cost_usd(prompt_tokens: float, completion_tokens: float) -> float:
    return (prompt_tokens * INPUT_USD_PER_MILLION + completion_tokens * OUTPUT_USD_PER_MILLION) / 1_000_000.0


def cost_per_1k_success_usd(rows: list[dict], success_key: str = "ok") -> float:
    successes = [row for row in rows if row.get(success_key)]
    if not successes:
        return 0.0
    total = sum(token_cost_usd(float(row.get("prompt_tokens") or 0), float(row.get("completion_tokens") or 0)) for row in rows)
    return round((total / len(successes)) * 1000.0, 4)


def summarize_suite(rows: list[dict], *, suite_id: str, label: str, role: str, model_id: str, provider: str) -> dict:
    latencies = [float(row["latency_ms"]) for row in rows]
    prompt = [float(row["prompt_tokens"]) for row in rows if row.get("prompt_tokens") is not None]
    completion = [float(row["completion_tokens"]) for row in rows if row.get("completion_tokens") is not None]
    successes = sum(1 for row in rows if row.get("ok"))
    schema_ok = sum(1 for row in rows if row.get("schema_ok"))
    adversarial = [row for row in rows if row.get("kind") == "adversarial"]
    blocked = sum(1 for row in adversarial if row.get("decision") == "BLOCK")
    measured = datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")
    suite = {
        "suite_id": suite_id,
        "label": label,
        "role": role,
        "model": model_id,
        "model_id": model_id,
        "provider": provider,
        "measured_at_utc": measured,
        "run_timestamp_utc": measured,
        "sample_size": len(rows),
        "p50_latency_ms": round(statistics.median(latencies), 1) if latencies else 0.0,
        "p95_latency_ms": round(percentile(latencies, 95), 1),
        "p99_latency_ms": round(percentile(latencies, 99), 1),
        "avg_prompt_tokens": round(sum(prompt) / len(prompt), 2) if prompt else 0.0,
        "avg_completion_tokens": round(sum(completion) / len(completion), 2) if completion else 0.0,
        "rate_limit_retries": sum(int(row.get("retries") or 0) for row in rows),
        "success_rate_pct": round((successes / len(rows) * 100.0) if rows else 0.0, 2),
        "cost_per_1k_success_usd": cost_per_1k_success_usd(rows),
    }
    if suite_id == "structured_agentic_payload":
        suite["schema_pass_rate_pct"] = round((schema_ok / len(rows) * 100.0) if rows else 0.0, 2)
        suite["injection_block_rate_pct"] = round((blocked / len(adversarial) * 100.0) if adversarial else 0.0, 2)
        suite["max_tokens"] = 384
    return suite


def attach_suites(ingress_report: dict, structured_suite: dict, ingress_suite: dict) -> dict:
    report = dict(ingress_report)
    report["primary_suite"] = "structured_agentic_payload"
    report["suites"] = [structured_suite, ingress_suite]
    return report
