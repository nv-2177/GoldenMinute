from __future__ import annotations

import json
from pathlib import Path
import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

from generate_data import generate_dataset


def train_and_export() -> dict:
    X, y = generate_dataset(n_per_class=600, seed=42)
    pipe = Pipeline([
        ("scaler", StandardScaler()),
        ("clf", LogisticRegression(random_state=42)),
    ])
    pipe.fit(X, y)

    scaler: StandardScaler = pipe.named_steps["scaler"]
    clf: LogisticRegression = pipe.named_steps["clf"]

    weights = {
        "features": ["peak_g", "gyro_deg_s", "speed_before_kmh", "speed_drop_kmh"],
        "mean": scaler.mean_.tolist(),
        "scale": scaler.scale_.tolist(),
        "coef": clf.coef_[0].tolist(),
        "intercept": float(clf.intercept_[0]),
        "note": "Trained on synthetic physical-range data; validate with real highway traces before production.",
    }

    ml_out = Path(__file__).parent / "model_weights.json"
    ml_out.write_text(json.dumps(weights, indent=2))

    fe_dir = Path(__file__).resolve().parent.parent / "frontend" / "src" / "ml"
    fe_dir.mkdir(parents=True, exist_ok=True)
    (fe_dir / "modelWeights.json").write_text(json.dumps(weights, indent=2))
    print("Exported model_weights.json to ml/ and frontend/src/ml/.")
    return weights


if __name__ == "__main__":
    train_and_export()
