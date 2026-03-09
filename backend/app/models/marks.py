from sqlalchemy import Column, String, DateTime, ForeignKey, Date, Integer
from sqlalchemy.orm import relationship
from datetime import datetime
import uuid
from ..database import Base


class Marks(Base):
    __tablename__ = "marks"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    student_id = Column(String, ForeignKey("students.id"), nullable=False)
    subject_id = Column(String, ForeignKey("subjects.id"), nullable=False)
    marks_obtained = Column(Integer, nullable=False)
    total_marks = Column(Integer, nullable=False)
    exam_type = Column(String, nullable=False)  # midterm, final, quiz, etc.
    exam_date = Column(Date, nullable=False)
    semester = Column(String, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    student = relationship("Student", back_populates="marks_records")
    subject = relationship("Subject", back_populates="marks_records")
