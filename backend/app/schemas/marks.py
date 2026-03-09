from pydantic import BaseModel
from datetime import datetime, date
from typing import Optional, List


class MarksCreate(BaseModel):
    subject_id: str
    marks_obtained: int
    total_marks: int
    exam_type: str
    exam_date: date
    semester: str


class MarksResponse(BaseModel):
    id: str
    student_id: str
    subject_id: str
    marks_obtained: int
    total_marks: int
    exam_type: str
    exam_date: date
    semester: str
    created_at: datetime

    class Config:
        from_attributes = True


class SubjectMarks(BaseModel):
    subject: str
    marks: int
    total: int
    grade: str


class SemesterData(BaseModel):
    semester: str
    percentage: float


class MarksSummary(BaseModel):
    overall_grade: str
    overall_percentage: float
    semester_data: List[SemesterData]
    subject_wise: List[SubjectMarks]
