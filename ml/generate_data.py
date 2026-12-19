"""
Synthetic crash & non-crash sensor dataset generator.

NOTE: All traces are synthetically generated from documented physical ranges
(highway crash peaks >= 4.0-14.0g with sudden speed drop >= 20 km/h, versus
potholes, hard braking, speed bumps, and phone drops).
"""
from __future__ import annotations

import json
from pathlib import Path
import numpy as np


def generate_dataset(n_per_class: int = 600, seed: int = 42) -> tuple[np.ndarray, np.ndarray]:
    rng = np.random.default_rng(seed)

    # Crashes: [peak_g, gyro_deg_s, speed_before_kmh, speed_drop_kmh]
    c_g = rng.uniform(4.2, 14.0, n_per_class)
    c_gyro = rng.uniform(130.0, 520.0, n_per_class)
    c_speed = rng.uniform(45.0, 120.0, n_per_class)
    c_drop = rng.uniform(22.0, 105.0, n_per_class)
    X_pos = np.column_stack([c_g, c_gyro, c_speed, c_drop])
    y_pos = np.ones(n_per_class, dtype=int)

    # Non-crashes (normal driving, potholes, braking, speed bumps, phone drops)
    n_g = rng.uniform(0.6, 3.4, n_per_class)
    n_gyro = rng.uniform(5.0, 150.0, n_per_class)
    n_speed = rng.uniform(0.0, 95.0, n_per_class)
    n_drop = rng.uniform(0.0, 18.0, n_per_class)
    X_neg = np.column_stack([n_g, n_gyro, n_speed, n_drop])
    y_neg = np.zeros(n_per_class, dtype=int)

    X = np.vstack([X_pos, X_neg])
    y = np.concatenate([y_pos, y_neg])
    return X, y


def generate_hard_negatives(seed: int = 99) -> list[dict]:
    """Hard negatives: phone dropped, pothole, hard braking, bike fall onto seat."""
    rng = np.random.default_rng(seed)
    cases = []
    # Phone dropped (high g, high gyro, ~0 speed & ~0 speed drop)
    for _ in range(25):
        cases.append({
            "label": "phone_drop",
            "peak_g": float(rng.uniform(4.0, 7.5)),
            "gyro": float(rng.uniform(200.0, 450.0)),
            "speed_before": float(rng.uniform(0.0, 3.0)),
            "speed_drop": float(rng.uniform(0.0, 2.0)),
            "y": 0,
        })
    # Pothole (moderate g, low speed drop)
    for _ in range(25):
        cases.append({
            "label": "pothole",
            "peak_g": float(rng.uniform(2.5, 4.1)),
            "gyro": float(rng.uniform(40.0, 130.0)),
            "speed_before": float(rng.uniform(35.0, 70.0)),
            "speed_drop": float(rng.uniform(2.0, 10.0)),
            "y": 0,
        })
    # Hard braking (low g, moderate speed drop)
    for _ in range(25):
        cases.append({
            "label": "hard_braking",
            "peak_g": float(rng.uniform(1.1, 2.2)),
            "gyro": float(rng.uniform(10.0, 45.0)),
            "speed_before": float(rng.uniform(50.0, 90.0)),
            "speed_drop": float(rng.uniform(25.0, 55.0)),
            "y": 0,
        })
    # Bike fall onto seat (stationary/low speed)
    for _ in range(25):
        cases.append({
            "label": "bike_fall_seat",
            "peak_g": float(rng.uniform(3.0, 5.0)),
            "gyro": float(rng.uniform(140.0, 280.0)),
            "speed_before": float(rng.uniform(0.0, 5.0)),
            "speed_drop": float(rng.uniform(0.0, 4.0)),
            "y": 0,
        })
    return cases


if __name__ == "__main__":
    X, y = generate_dataset()
    out = Path(__file__).parent / "synthetic_dataset.npz"
    np.savez(out, X=X, y=y)
    hn = generate_hard_negatives()
    (Path(__file__).parent / "hard_negatives.json").write_text(json.dumps(hn, indent=2))
    print(f"Generated {len(y)} synthetic samples and {len(hn)} hard negatives.")
