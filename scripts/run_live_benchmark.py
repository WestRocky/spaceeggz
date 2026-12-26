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
