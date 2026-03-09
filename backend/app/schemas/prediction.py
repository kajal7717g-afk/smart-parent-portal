from pydantic import BaseModel
from datetime import datetime
from typing import Optional, Literal


class PredictionCreate(BaseModel):
    subject_id: Optional[str] = None
    prediction_type: str
    insight: str
    recommendation: Optional[str] = None
    predicted_score: Optional[int] = None
    risk_level: Literal["low", "medium", "high"] = "low"
    confidence: Optional[float] = None


class PredictionResponse(BaseModel):
    id: str
    student_id: str
    subject_id: Optional[str] = None
    prediction_type: str
    insight: str
    recommendation: Optional[str] = None
    predicted_score: Optional[int] = None
    risk_level: str
    confidence: Optional[float] = None
    created_at: datetime

    class Config:
        from_attributes = True
