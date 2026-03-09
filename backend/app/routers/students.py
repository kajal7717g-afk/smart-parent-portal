from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from ..database import get_db
from ..schemas.student import StudentCreate, StudentResponse
from ..services.auth import get_current_user
from ..models.user import User
from ..models.student import Student

router = APIRouter(prefix="/api/students", tags=["Students"])


@router.get("", response_model=List[StudentResponse])
async def get_students(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get all students for the current parent"""
    students = db.query(Student).filter(Student.parent_id == current_user.id).all()
    return [StudentResponse(
        id=s.id,
        parent_id=s.parent_id,
        name=s.name,
        roll_number=s.roll_number,
        class_=s.class_,
        section=s.section,
        date_of_birth=s.date_of_birth,
        avatar_url=s.avatar_url,
        created_at=s.created_at,
        updated_at=s.updated_at
    ) for s in students]


@router.get("/{student_id}", response_model=StudentResponse)
async def get_student(
    student_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get a specific student by ID"""
    student = db.query(Student).filter(
        Student.id == student_id,
        Student.parent_id == current_user.id
    ).first()
    
    if not student:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Student not found"
        )
    
    return StudentResponse(
        id=student.id,
        parent_id=student.parent_id,
        name=student.name,
        roll_number=student.roll_number,
        class_=student.class_,
        section=student.section,
        date_of_birth=student.date_of_birth,
        avatar_url=student.avatar_url,
        created_at=student.created_at,
        updated_at=student.updated_at
    )


@router.post("", response_model=StudentResponse)
async def create_student(
    student_data: StudentCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Create a new student"""
    student = Student(
        parent_id=current_user.id,
        name=student_data.name,
        roll_number=student_data.roll_number,
        class_=student_data.class_,
        section=student_data.section,
        date_of_birth=student_data.date_of_birth,
        avatar_url=student_data.avatar_url
    )
    db.add(student)
    db.commit()
    db.refresh(student)
    
    return StudentResponse(
        id=student.id,
        parent_id=student.parent_id,
        name=student.name,
        roll_number=student.roll_number,
        class_=student.class_,
        section=student.section,
        date_of_birth=student.date_of_birth,
        avatar_url=student.avatar_url,
        created_at=student.created_at,
        updated_at=student.updated_at
    )
