from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from ..database import get_db
from ..schemas.prediction import PredictionCreate, PredictionResponse
from ..services.auth import get_current_user
from ..services.ai_service import ai_service
from ..models.user import User
from ..models.student import Student
from ..models.prediction import Prediction

router = APIRouter(prefix="/api/students", tags=["Predictions"])


def verify_student_access(db: Session, student_id: str, user_id: str) -> Student:
    """Verify that the student belongs to the current user"""
    student = db.query(Student).filter(
        Student.id == student_id,
        Student.parent_id == user_id
    ).first()
    
    if not student:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Student not found"
        )
    return student


@router.get("/{student_id}/predictions", response_model=List[PredictionResponse])
async def get_predictions(
    student_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get AI predictions for a student"""
    verify_student_access(db, student_id, current_user.id)
    
    predictions = db.query(Prediction).filter(
        Prediction.student_id == student_id
    ).order_by(Prediction.created_at.desc()).all()
    
    return [PredictionResponse.model_validate(p) for p in predictions]


@router.post("/{student_id}/predictions/generate")
async def generate_ai_predictions(
    student_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Generate new AI predictions for a student using OpenRouter"""
    student = verify_student_access(db, student_id, current_user.id)
    
    # Generate AI insights
    result = await ai_service.generate_student_insights(db, student)
    
    if result["success"]:
        insights = result.get("insights", {})
        
        # Save predictions to database if we have structured data
        if isinstance(insights, dict) and "summary" in insights:
            # Create overall prediction
            prediction = Prediction(
                student_id=student_id,
                prediction_type="overall",
                insight=insights.get("summary", "Analysis complete"),
                recommendation="\n".join(insights.get("recommendations", [])) if isinstance(insights.get("recommendations"), list) else insights.get("recommendations", ""),
                risk_level=insights.get("trend", "low").lower() if "declining" not in str(insights.get("trend", "")).lower() else "high",
                confidence=0.85
            )
            db.add(prediction)
            db.commit()
        
        return {
            "success": True,
            "message": "AI predictions generated successfully",
            "insights": insights,
            "student_data": result.get("student_data")
        }
    
    raise HTTPException(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        detail=result.get("error", "Failed to generate predictions")
    )


@router.post("/{student_id}/predictions/quick")
async def generate_quick_prediction(
    student_id: str,
    prediction_type: str = "overall",
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Generate a quick prediction for a specific aspect"""
    student = verify_student_access(db, student_id, current_user.id)
    
    result = await ai_service.generate_prediction(db, student, prediction_type)
    
    if result["success"]:
        prediction_data = result.get("prediction", {})
        
        # Save to database
        if isinstance(prediction_data, dict) and "insight" in prediction_data:
            prediction = Prediction(
                student_id=student_id,
                prediction_type=prediction_type,
                insight=prediction_data.get("insight", ""),
                recommendation=prediction_data.get("recommendation", ""),
                predicted_score=prediction_data.get("predicted_score"),
                risk_level=prediction_data.get("risk_level", "low"),
                confidence=prediction_data.get("confidence", 0.8)
            )
            db.add(prediction)
            db.commit()
            db.refresh(prediction)
            
            return {
                "success": True,
                "prediction": PredictionResponse.model_validate(prediction)
            }
        
        return {
            "success": True,
            "prediction": prediction_data
        }
    
    raise HTTPException(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        detail=result.get("error", "Failed to generate prediction")
    )


@router.get("/{student_id}/insights")
async def get_ai_insights(
    student_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get comprehensive AI insights for a student (real-time generation)"""
    student = verify_student_access(db, student_id, current_user.id)
    
    result = await ai_service.generate_student_insights(db, student)
    
    return result


@router.post("/{student_id}/predictions", response_model=PredictionResponse)
async def create_prediction(
    student_id: str,
    prediction_data: PredictionCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Create a prediction manually"""
    verify_student_access(db, student_id, current_user.id)
    
    prediction = Prediction(
        student_id=student_id,
        subject_id=prediction_data.subject_id,
        prediction_type=prediction_data.prediction_type,
        insight=prediction_data.insight,
        recommendation=prediction_data.recommendation,
        predicted_score=prediction_data.predicted_score,
        risk_level=prediction_data.risk_level,
        confidence=prediction_data.confidence
    )
    db.add(prediction)
    db.commit()
    db.refresh(prediction)
    
    return PredictionResponse.model_validate(prediction)
