from __future__ import annotations

import json
from pathlib import Path
import numpy as np
from sklearn.metrics import (
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
)
from sklearn.model_selection import train_test_split
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

from generate_data import generate_dataset, generate_hard_negatives


def evaluate() -> dict:
    X, y = generate_dataset(n_per_class=600, seed=42)
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.25, random_state=42, stratify=y
    )

    pipe = Pipeline([
        ("scaler", StandardScaler()),
        ("clf", LogisticRegression(random_state=42)),
    ])
    pipe.fit(X_train, y_train)

    probs = pipe.predict_proba(X_test)[:, 1]
    preds = (probs >= 0.5).astype(int)
    cm = confusion_matrix(y_test, preds).tolist()

    # Hard negatives evaluation (require speed_before >= 15 km/h gate + model)
    hn_cases = generate_hard_negatives()
    hn_X = np.array([
        [c["peak_g"], c["gyro"], c["speed_before"], c["speed_drop"]]
        for c in hn_cases
    ])
    hn_probs = pipe.predict_proba(hn_X)[:, 1]
    hn_preds = [
        1 if (p >= 0.5 and c["speed_before"] >= 15.0 and c["speed_drop"] >= 12.0) else 0
        for p, c in zip(hn_probs, hn_cases)
    ]
    hn_fp = sum(hn_preds)

    report = {
        "dataset": "Synthetic physical-range traces (1200 samples, 75/25 split)",
        "precision": round(float(precision_score(y_test, preds)), 4),
        "recall": round(float(recall_score(y_test, preds)), 4),
        "f1": round(float(f1_score(y_test, preds)), 4),
        "roc_auc": round(float(roc_auc_score(y_test, probs)), 4),
        "confusion_matrix": {"tn": cm[0][0], "fp": cm[0][1], "fn": cm[1][0], "tp": cm[1][1]},
        "hard_negatives_total": len(hn_cases),
        "hard_negatives_false_positives": hn_fp,
        "hard_negatives_pass_rate": round(1.0 - (hn_fp / len(hn_cases)), 4),
        "validation_note": (
            "Data is synthetic. Before field deployment, collect 500+ hours of naturalistic "
            "Indian highway driving and controlled sled/drop tests to recalibrate thresholds."
        ),
    }

    (Path(__file__).parent / "evaluation_report.json").write_text(json.dumps(report, indent=2))
    print(json.dumps(report, indent=2))
    return report


if __name__ == "__main__":
    evaluate()
