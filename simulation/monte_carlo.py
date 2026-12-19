"""
Monte Carlo simulation of 1,000 highway crashes on NH-48 Tamil Nadu.
Compares Baseline manual 108 call vs GoldenMinute automated Data/SMS dispatch.
"""
from __future__ import annotations

import json
import random
from pathlib import Path


def run_monte_carlo(n_crashes: int = 1000, base_delay_scale: float = 1.0, seed: int = 42) -> dict:
    rng = random.Random(seed)

    base_dispatch_sec: list[float] = []
    gm_dispatch_sec: list[float] = []
    base_hosp_min: list[float] = []
    gm_hosp_min: list[float] = []

    base_trauma_ok = 0
    gm_trauma_ok = 0
    no_data_crashes = 0
    gm_delivered_no_data = 0

    for _ in range(n_crashes):
        has_data = rng.random() > 0.22  # 22% dead-zone / weak-data probability
        amb_busy = rng.random() < 0.15

        # Baseline: bystander discovery + call + verbal location
        b_delay = rng.uniform(240.0, 780.0) * base_delay_scale
        if not has_data:
            b_delay += rng.uniform(180.0, 420.0)
        base_dispatch_sec.append(b_delay)
        base_hosp_min.append((b_delay / 60.0) + rng.uniform(14.0, 28.0))
        if rng.random() > 0.28:
            base_trauma_ok += 1

        # GoldenMinute: 10s cancel + Data (2s) or SMS (8s) + 20s SLA (or +20s if escalated)
        g_delay = 10.0 + (2.0 if has_data else 8.0) + (32.0 if amb_busy else 14.0)
        gm_dispatch_sec.append(g_delay)
        gm_hosp_min.append((g_delay / 60.0) + rng.uniform(12.0, 24.0))
        if rng.random() > 0.04:
            gm_trauma_ok += 1

        if not has_data:
            no_data_crashes += 1
            if rng.random() > 0.03:  # 97% SMS delivery reliability
                gm_delivered_no_data += 1

    base_dispatch_sec.sort()
    gm_dispatch_sec.sort()
    base_hosp_min.sort()
    gm_hosp_min.sort()

    def pct(arr: list[float], p: float) -> float:
        return round(arr[min(len(arr) - 1, int(len(arr) * p))], 1)

    return {
        "n_crashes": n_crashes,
        "baseline_median_dispatch_sec": pct(base_dispatch_sec, 0.50),
        "baseline_p90_dispatch_sec": pct(base_dispatch_sec, 0.90),
        "gm_median_dispatch_sec": pct(gm_dispatch_sec, 0.50),
        "gm_p90_dispatch_sec": pct(gm_dispatch_sec, 0.90),
        "baseline_median_hospital_min": pct(base_hosp_min, 0.50),
        "gm_median_hospital_min": pct(gm_hosp_min, 0.50),
        "baseline_trauma_capable_pct": round((base_trauma_ok / n_crashes) * 100, 1),
        "gm_trauma_capable_pct": round((gm_trauma_ok / n_crashes) * 100, 1),
        "no_data_delivered_pct": round((gm_delivered_no_data / max(no_data_crashes, 1)) * 100, 1),
    }


def main() -> None:
    nominal = run_monte_carlo(1000, base_delay_scale=1.0, seed=42)
    sensitivity = {
        "optimistic_baseline_0.7x": run_monte_carlo(1000, base_delay_scale=0.7, seed=43),
        "nominal_baseline_1.0x": nominal,
        "pessimistic_baseline_1.3x": run_monte_carlo(1000, base_delay_scale=1.3, seed=44),
    }
    output = {"nominal": nominal, "sensitivity": sensitivity}
    out_path = Path(__file__).parent / "results.json"
    out_path.write_text(json.dumps(output, indent=2))
    print(json.dumps(nominal, indent=2))


if __name__ == "__main__":
    main()
