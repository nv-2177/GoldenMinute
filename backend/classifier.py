from __future__ import annotations

import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import Pipeline


class CrashClassifier:
    """Hybrid rule-based + scikit-learn crash severity classifier."""

    def __init__(self) -> None:
        self.pipeline = self._train_synthetic_model()

    def _train_synthetic_model(self) -> Pipeline:
        rng = np.random.default_rng(42)

        # Non-crash events: potholes, hard braking, phone drops
        n_neg = 400
        neg_g = rng.uniform(0.5, 3.2, n_neg)
        neg_gyro = rng.uniform(5.0, 140.0, n_neg)
        neg_speed_drop = rng.uniform(0.0, 22.0, n_neg)
        X_neg = np.column_stack([neg_g, neg_gyro, neg_speed_drop])
        y_neg = np.zeros(n_neg, dtype=int)

        # Crash events: minor, moderate, critical
        n_pos = 400
        pos_g = rng.uniform(3.5, 14.0, n_pos)
        pos_gyro = rng.uniform(120.0, 550.0, n_pos)
        pos_speed_drop = rng.uniform(20.0, 110.0, n_pos)
        X_pos = np.column_stack([pos_g, pos_gyro, pos_speed_drop])
        y_pos = np.ones(n_pos, dtype=int)

        X = np.vstack([X_neg, X_pos])
        y = np.concatenate([y_neg, y_pos])

        pipe = Pipeline([
            ("scaler", StandardScaler()),
            ("clf", LogisticRegression(random_state=42)),
        ])
        pipe.fit(X, y)
        return pipe

    def classify(
        self,
        g_force: float,
        gyro_spike: float = 180.0,
        speed_drop: float = 35.0,
    ) -> dict:
        features = np.array([[g_force, gyro_spike, speed_drop]], dtype=float)
        model_prob = float(self.pipeline.predict_proba(features)[0][1])

        # Rule-based fusion score (0-100)
        g_score = min(max((g_force - 1.5) / 10.5, 0.0), 1.0) * 50.0
        gyro_score = min(max((gyro_spike - 40.0) / 400.0, 0.0), 1.0) * 25.0
        speed_score = min(max((speed_drop - 10.0) / 90.0, 0.0), 1.0) * 25.0
        rule_score = g_score + gyro_score + speed_score

        combined_score = round(0.65 * rule_score + 0.35 * (model_prob * 100.0), 1)
        is_crash = combined_score >= 30.0 or g_force >= 3.8

        if combined_score >= 70.0 or g_force >= 7.5:
            severity = "critical"
        elif combined_score >= 45.0 or g_force >= 4.5:
            severity = "moderate"
        else:
            severity = "minor"

        return {
            "is_crash": is_crash,
            "severity": severity,
            "severity_score": min(max(combined_score, 5.0), 99.5),
            "model_probability": round(model_prob, 3),
        }


classifier = CrashClassifier()
