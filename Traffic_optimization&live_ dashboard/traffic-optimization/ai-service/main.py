"""
Traffic AI Microservice — FastAPI
Provides ML-based traffic congestion prediction and anomaly detection.
Runs independently on port 8000.
"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import List, Optional
import numpy as np
import joblib
import os
import logging

from model import TrafficPredictor

# ─── Logging ──────────────────────────────────────────────────
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("ai-service")

# ─── App ──────────────────────────────────────────────────────
app = FastAPI(
    title="Traffic AI Microservice",
    description="ML-powered traffic congestion prediction & anomaly detection",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── Load / Train models on startup ──────────────────────────
predictor = TrafficPredictor()

MODEL_PATH = os.path.join(os.path.dirname(__file__), "models", "traffic_model.pkl")
ANOMALY_MODEL_PATH = os.path.join(os.path.dirname(__file__), "models", "anomaly_model.pkl")

@app.on_event("startup")
async def startup_event():
    """Load pre-trained models or train fresh ones with synthetic data."""
    if os.path.exists(MODEL_PATH) and os.path.exists(ANOMALY_MODEL_PATH):
        predictor.load_models(MODEL_PATH, ANOMALY_MODEL_PATH)
        logger.info("Loaded pre-trained models from disk.")
    else:
        logger.info("No saved models found — training with synthetic data...")
        predictor.train_with_synthetic_data()
        predictor.save_models(MODEL_PATH, ANOMALY_MODEL_PATH)
        logger.info("Models trained and saved.")


# ─── Request / Response Schemas ───────────────────────────────
class PredictRequest(BaseModel):
    hour_of_day: int = Field(..., ge=0, le=23, description="Hour (0-23)")
    day_of_week: int = Field(..., ge=0, le=6, description="Day of week (0=Mon)")
    current_vehicle_count: int = Field(..., ge=0, description="Current vehicles on road")
    road_id: str = Field(..., description="Identifier for the road/edge")
    historical_avg_congestion: float = Field(
        default=50.0, ge=0, le=100,
        description="Historical average congestion for this road (0-100)"
    )

class PredictResponse(BaseModel):
    road_id: str
    predicted_congestion: float
    congestion_level: str  # LOW / MEDIUM / HIGH
    confidence: float

class BulkPredictRequest(BaseModel):
    roads: List[PredictRequest]

class AnomalyRequest(BaseModel):
    road_id: str
    current_vehicle_count: int = Field(..., ge=0)
    hour_of_day: int = Field(..., ge=0, le=23)
    day_of_week: int = Field(..., ge=0, le=6)
    current_congestion: float = Field(..., ge=0, le=100)

class AnomalyResponse(BaseModel):
    road_id: str
    is_anomaly: bool
    anomaly_score: float
    message: str


# ─── Endpoints ────────────────────────────────────────────────
@app.get("/")
def root():
    return {"service": "Traffic AI Microservice", "status": "running", "version": "1.0.0"}


@app.get("/health")
def health():
    return {
        "status": "healthy",
        "models_loaded": predictor.is_loaded(),
    }


@app.post("/predict", response_model=PredictResponse)
def predict_congestion(req: PredictRequest):
    """Predict traffic congestion level for the next 15 minutes."""
    try:
        result = predictor.predict(
            hour_of_day=req.hour_of_day,
            day_of_week=req.day_of_week,
            current_vehicle_count=req.current_vehicle_count,
            road_id=req.road_id,
            historical_avg=req.historical_avg_congestion,
        )
        return PredictResponse(**result)
    except Exception as e:
        logger.error(f"Prediction error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/predict/bulk", response_model=List[PredictResponse])
def predict_bulk(req: BulkPredictRequest):
    """Predict congestion for multiple roads at once."""
    try:
        results = []
        for road in req.roads:
            result = predictor.predict(
                hour_of_day=road.hour_of_day,
                day_of_week=road.day_of_week,
                current_vehicle_count=road.current_vehicle_count,
                road_id=road.road_id,
                historical_avg=road.historical_avg_congestion,
            )
            results.append(PredictResponse(**result))
        return results
    except Exception as e:
        logger.error(f"Bulk prediction error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/anomaly", response_model=AnomalyResponse)
def detect_anomaly(req: AnomalyRequest):
    """Detect unusual traffic spikes using Isolation Forest."""
    try:
        result = predictor.detect_anomaly(
            road_id=req.road_id,
            current_vehicle_count=req.current_vehicle_count,
            hour_of_day=req.hour_of_day,
            day_of_week=req.day_of_week,
            current_congestion=req.current_congestion,
        )
        return AnomalyResponse(**result)
    except Exception as e:
        logger.error(f"Anomaly detection error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
