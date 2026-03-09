from pydantic import BaseModel
from datetime import datetime, date
from typing import Optional, List


class AttendanceCreate(BaseModel):
    date: date
    status: str  # present, absent, late, excused


class AttendanceResponse(BaseModel):
    id: str
    student_id: str
    date: date
    status: str
    created_at: datetime

    class Config:
        from_attributes = True


class MonthlyAttendance(BaseModel):
    month: str
    present: int
    absent: int
    total: int


class AttendanceSummary(BaseModel):
    total_days: int
    present_days: int
    absent_days: int
    late_days: int
    percentage: float
    monthly_data: List[MonthlyAttendance]
    recent_records: List[AttendanceResponse]
