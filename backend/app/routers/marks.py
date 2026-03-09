from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from collections import defaultdict

from ..database import get_db
from ..schemas.marks import MarksCreate, MarksResponse, MarksSummary, SubjectMarks, SemesterData
from ..services.auth import get_current_user
from ..models.user import User
from ..models.student import Student
from ..models.marks import Marks
from ..models.subject import Subject

router = APIRouter(prefix="/api/students", tags=["Marks"])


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


def calculate_grade(percentage: float) -> str:
    """Calculate grade from percentage"""
    if percentage >= 90:
        return "A+"
    elif percentage >= 80:
        return "A"
    elif percentage >= 70:
        return "B+"
    elif percentage >= 60:
        return "B"
    elif percentage >= 50:
        return "C"
    elif percentage >= 40:
        return "D"
    else:
        return "F"


@router.get("/{student_id}/marks", response_model=List[MarksResponse])
async def get_marks(
    student_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get all marks for a student"""
    verify_student_access(db, student_id, current_user.id)
    
    records = db.query(Marks).filter(
        Marks.student_id == student_id
    ).order_by(Marks.exam_date.desc()).all()
    
    return [MarksResponse.model_validate(r) for r in records]


@router.get("/{student_id}/marks/summary", response_model=MarksSummary)
async def get_marks_summary(
    student_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get marks summary with overall grade"""
    verify_student_access(db, student_id, current_user.id)
    
    # Get all marks
    records = db.query(Marks).filter(Marks.student_id == student_id).all()
    
    if not records:
        return MarksSummary(
            overall_grade="N/A",
            overall_percentage=0,
            semester_data=[],
            subject_wise=[]
        )
    
    # Calculate overall percentage
    total_obtained = sum(r.marks_obtained for r in records)
    total_possible = sum(r.total_marks for r in records)
    overall_percentage = (total_obtained / total_possible * 100) if total_possible > 0 else 0
    overall_grade = calculate_grade(overall_percentage)
    
    # Semester-wise data
    semester_marks = defaultdict(lambda: {"obtained": 0, "total": 0})
    for r in records:
        semester_marks[r.semester]["obtained"] += r.marks_obtained
        semester_marks[r.semester]["total"] += r.total_marks
    
    semester_data = [
        SemesterData(
            semester=sem,
            percentage=round(d["obtained"] / d["total"] * 100, 1) if d["total"] > 0 else 0
        )
        for sem, d in semester_marks.items()
    ]
    
    # Subject-wise data (latest marks per subject)
    subjects = db.query(Subject).all()
    subject_map = {s.id: s.name for s in subjects}
    
    subject_marks = {}
    for r in records:
        if r.subject_id not in subject_marks:
            percentage = (r.marks_obtained / r.total_marks * 100) if r.total_marks > 0 else 0
            subject_marks[r.subject_id] = SubjectMarks(
                subject=subject_map.get(r.subject_id, "Unknown"),
                marks=r.marks_obtained,
                total=r.total_marks,
                grade=calculate_grade(percentage)
            )
    
    return MarksSummary(
        overall_grade=overall_grade,
        overall_percentage=round(overall_percentage, 1),
        semester_data=semester_data,
        subject_wise=list(subject_marks.values())
    )


@router.post("/{student_id}/marks", response_model=MarksResponse)
async def create_marks(
    student_id: str,
    marks_data: MarksCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Create a marks record"""
    verify_student_access(db, student_id, current_user.id)
    
    marks = Marks(
        student_id=student_id,
        subject_id=marks_data.subject_id,
        marks_obtained=marks_data.marks_obtained,
        total_marks=marks_data.total_marks,
        exam_type=marks_data.exam_type,
        exam_date=marks_data.exam_date,
        semester=marks_data.semester
    )
    db.add(marks)
    db.commit()
    db.refresh(marks)
    
    return MarksResponse.model_validate(marks)
