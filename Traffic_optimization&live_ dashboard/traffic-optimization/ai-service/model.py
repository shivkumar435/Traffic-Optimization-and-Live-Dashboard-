"""
TrafficPredictor — ML model wrapper for congestion prediction & anomaly detection.

Models:
  - GradientBoostingRegressor  → predicts congestion level (0-100)
  - IsolationForest            → detects anomalous traffic spikes
"""

import numpy as np
import pandas as pd
import joblib
import os
from sklearn.ensemble import GradientBoostingRegressor, IsolationForest
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_absolute_error
import logging

logger = logging.getLogger("ai-service")


class TrafficPredictor:
    def __init__(self):
        self.congestion_model = None
        self.anomaly_model = None
        self._loaded = False

    def is_loaded(self) -> bool:
        return self._loaded

    # ─── Synthetic Training Data ──────────────────────────────
    @staticmethod
    def _generate_synthetic_data(n_samples: int = 10000) -> pd.DataFrame:
        """
        Generate realistic synthetic traffic data for training.
        Simulates patterns: rush-hour peaks, weekend lulls, random noise.
        """
        np.random.seed(42)

        hours = np.random.randint(0, 24, n_samples)
        days = np.random.randint(0, 7, n_samples)
        vehicle_counts = np.random.randint(5, 500, n_samples)
        road_ids = np.random.randint(0, 20, n_samples)  # encoded as ints
        historical_avg = np.random.uniform(10, 80, n_samples)

        # Base congestion from vehicle count (normalised)
        congestion = (vehicle_counts / 500) * 60

        # Rush-hour boost (7-9 AM, 5-7 PM)
        rush_mask = ((hours >= 7) & (hours <= 9)) | ((hours >= 17) & (hours <= 19))
        congestion[rush_mask] += np.random.uniform(15, 35, rush_mask.sum())

        # Late-night reduction
        night_mask = (hours >= 23) | (hours <= 5)
        congestion[night_mask] -= np.random.uniform(10, 25, night_mask.sum())

        # Weekend reduction
        weekend_mask = days >= 5
        congestion[weekend_mask] -= np.random.uniform(5, 15, weekend_mask.sum())

        # Historical influence
        congestion += (historical_avg - 50) * 0.2

        # Add noise
        congestion += np.random.normal(0, 5, n_samples)

        # Clamp to [0, 100]
        congestion = np.clip(congestion, 0, 100)

        return pd.DataFrame({
            "hour_of_day": hours,
            "day_of_week": days,
            "current_vehicle_count": vehicle_counts,
            "road_id_encoded": road_ids,
            "historical_avg_congestion": historical_avg,
            "congestion_level": congestion,
        })

    # ─── Train ────────────────────────────────────────────────
    def train_with_synthetic_data(self):
        """Train both models on synthetic data."""
        df = self._generate_synthetic_data()

        features = ["hour_of_day", "day_of_week", "current_vehicle_count",
                     "road_id_encoded", "historical_avg_congestion"]
        X = df[features]
        y = df["congestion_level"]

        X_train, X_test, y_train, y_test = train_test_split(
            X, y, test_size=0.2, random_state=42
        )

        # ── Congestion prediction model ──
        self.congestion_model = GradientBoostingRegressor(
            n_estimators=200,
            max_depth=6,
            learning_rate=0.1,
            random_state=42,
        )
        self.congestion_model.fit(X_train, y_train)

        y_pred = self.congestion_model.predict(X_test)
        mae = mean_absolute_error(y_test, y_pred)
        logger.info(f"Congestion model MAE: {mae:.2f}")

        # ── Anomaly detection model ──
        self.anomaly_model = IsolationForest(
            n_estimators=100,
            contamination=0.05,
            random_state=42,
        )
        self.anomaly_model.fit(X)

        self._loaded = True

    # ─── Save / Load ──────────────────────────────────────────
    def save_models(self, model_path: str, anomaly_path: str):
        os.makedirs(os.path.dirname(model_path), exist_ok=True)
        joblib.dump(self.congestion_model, model_path)
        joblib.dump(self.anomaly_model, anomaly_path)

    def load_models(self, model_path: str, anomaly_path: str):
        self.congestion_model = joblib.load(model_path)
        self.anomaly_model = joblib.load(anomaly_path)
        self._loaded = True

    # ─── Predict ──────────────────────────────────────────────
    def predict(self, hour_of_day: int, day_of_week: int,
                current_vehicle_count: int, road_id: str,
                historical_avg: float = 50.0) -> dict:
        """Predict congestion level for the next 15 minutes."""
        if not self._loaded:
            raise RuntimeError("Models not loaded")

        # Encode road_id as hash-based integer
        road_encoded = hash(road_id) % 20

        features = np.array([[
            hour_of_day, day_of_week, current_vehicle_count,
            road_encoded, historical_avg
        ]])

        predicted = float(self.congestion_model.predict(features)[0])
        predicted = max(0.0, min(100.0, predicted))

        # Classify
        if predicted <= 30:
            level = "LOW"
        elif predicted <= 60:
            level = "MEDIUM"
        else:
            level = "HIGH"

        # Rough confidence from prediction spread (higher prediction = more certain)
        confidence = min(0.95, 0.6 + (abs(predicted - 50) / 100))

        return {
            "road_id": road_id,
            "predicted_congestion": round(predicted, 2),
            "congestion_level": level,
            "confidence": round(confidence, 2),
        }

    # ─── Anomaly Detection ────────────────────────────────────
    def detect_anomaly(self, road_id: str, current_vehicle_count: int,
                       hour_of_day: int, day_of_week: int,
                       current_congestion: float) -> dict:
        """Detect unusual traffic spikes using Isolation Forest."""
        if not self._loaded:
            raise RuntimeError("Models not loaded")

        road_encoded = hash(road_id) % 20

        features = np.array([[
            hour_of_day, day_of_week, current_vehicle_count,
            road_encoded, current_congestion
        ]])

        # -1 = anomaly, 1 = normal
        prediction = self.anomaly_model.predict(features)[0]
        score = float(self.anomaly_model.score_samples(features)[0])

        is_anomaly = prediction == -1

        if is_anomaly:
            message = f"⚠️ Anomaly detected on road {road_id}: unusual traffic spike (score: {score:.3f})"
        else:
            message = f"✅ Traffic on road {road_id} is normal (score: {score:.3f})"

        return {
            "road_id": road_id,
            "is_anomaly": is_anomaly,
            "anomaly_score": round(score, 4),
            "message": message,
        }
