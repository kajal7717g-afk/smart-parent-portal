from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List
from datetime import datetime, timedelta
from collections import defaultdict

from ..database import get_db
from ..schemas.attendance import AttendanceCreate, AttendanceResponse, AttendanceSummary, MonthlyAttendance
from ..services.auth import get_current_user
from ..models.user import User
from ..models.student import Student
from ..models.attendance import Attendance

router = APIRouter(prefix="/api/students", tags=["Attendance"])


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


@router.get("/{student_id}/attendance", response_model=List[AttendanceResponse])
async def get_attendance(
    student_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get attendance records for a student"""
    verify_student_access(db, student_id, current_user.id)
    
    records = db.query(Attendance).filter(
        Attendance.student_id == student_id
    ).order_by(Attendance.date.desc()).all()
    
    return [AttendanceResponse.model_validate(r) for r in records]


@router.get("/{student_id}/attendance/summary", response_model=AttendanceSummary)
async def get_attendance_summary(
    student_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get attendance summary with statistics"""
    verify_student_access(db, student_id, current_user.id)
    
    # Get all attendance records
    records = db.query(Attendance).filter(
        Attendance.student_id == student_id
    ).all()
    
    total_days = len(records)
    present_days = sum(1 for r in records if r.status == "present")
    absent_days = sum(1 for r in records if r.status == "absent")
    late_days = sum(1 for r in records if r.status == "late")
    
    percentage = (present_days / total_days * 100) if total_days > 0 else 0
    
    # Group by month
    monthly = defaultdict(lambda: {"present": 0, "absent": 0, "total": 0})
    for r in records:
        month_key = r.date.strftime("%b")
        monthly[month_key]["total"] += 1
        if r.status == "present":
            monthly[month_key]["present"] += 1
        elif r.status == "absent":
            monthly[month_key]["absent"] += 1
    
    monthly_data = [
        MonthlyAttendance(month=m, present=d["present"], absent=d["absent"], total=d["total"])
        for m, d in monthly.items()
    ]
    
    # Recent records (last 7)
    recent = db.query(Attendance).filter(
        Attendance.student_id == student_id
    ).order_by(Attendance.date.desc()).limit(7).all()
    
    return AttendanceSummary(
        total_days=total_days,
        present_days=present_days,
        absent_days=absent_days,
        late_days=late_days,
        percentage=round(percentage, 1),
        monthly_data=monthly_data,
        recent_records=[AttendanceResponse.model_validate(r) for r in recent]
    )


@router.post("/{student_id}/attendance", response_model=AttendanceResponse)
async def create_attendance(
    student_id: str,
    attendance_data: AttendanceCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Create an attendance record"""
    verify_student_access(db, student_id, current_user.id)
    
    attendance = Attendance(
        student_id=student_id,
        date=attendance_data.date,
        status=attendance_data.status
    )
    db.add(attendance)
    db.commit()
    db.refresh(attendance)
    
    return AttendanceResponse.model_validate(attendance)
