from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from ..database import get_db
from ..schemas.subject import SubjectCreate, SubjectResponse
from ..services.auth import get_current_user
from ..models.user import User
from ..models.subject import Subject

router = APIRouter(prefix="/api/subjects", tags=["Subjects"])


@router.get("", response_model=List[SubjectResponse])
async def get_subjects(
    db: Session = Depends(get_db)
):
    """Get all subjects"""
    subjects = db.query(Subject).all()
    return [SubjectResponse.model_validate(s) for s in subjects]


@router.get("/{subject_id}", response_model=SubjectResponse)
async def get_subject(
    subject_id: str,
    db: Session = Depends(get_db)
):
    """Get a specific subject"""
    subject = db.query(Subject).filter(Subject.id == subject_id).first()
    
    if not subject:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Subject not found"
        )
    
    return SubjectResponse.model_validate(subject)


@router.post("", response_model=SubjectResponse)
async def create_subject(
    subject_data: SubjectCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Create a new subject (admin only in production)"""
    subject = Subject(
        name=subject_data.name,
        code=subject_data.code,
        teacher_name=subject_data.teacher_name
    )
    db.add(subject)
    db.commit()
    db.refresh(subject)
    
    return SubjectResponse.model_validate(subject)
