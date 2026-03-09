from sqlalchemy import Column, String, DateTime, ForeignKey, Integer, Float
from sqlalchemy.orm import relationship
from datetime import datetime
import uuid
import enum
from ..database import Base


class RiskLevel(str, enum.Enum):
    low = "low"
    medium = "medium"
    high = "high"


class Prediction(Base):
    __tablename__ = "predictions"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    student_id = Column(String, ForeignKey("students.id"), nullable=False)
    subject_id = Column(String, ForeignKey("subjects.id"), nullable=True)
    prediction_type = Column(String, nullable=False)  # performance, attendance, overall
    insight = Column(String, nullable=False)
    recommendation = Column(String, nullable=True)
    predicted_score = Column(Integer, nullable=True)
    risk_level = Column(String, default="low")
    confidence = Column(Float, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    student = relationship("Student", back_populates="predictions")
    subject = relationship("Subject", back_populates="predictions")
