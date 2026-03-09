from sqlalchemy import Column, String, DateTime, ForeignKey, Date
from sqlalchemy.orm import relationship
from datetime import datetime
import uuid
from ..database import Base


class Student(Base):
    __tablename__ = "students"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    parent_id = Column(String, ForeignKey("profiles.id"), nullable=False)
    name = Column(String, nullable=False)
    roll_number = Column(String, nullable=False)
    class_ = Column("class", String, nullable=False)  # 'class' is reserved in Python
    section = Column(String, nullable=True)
    date_of_birth = Column(Date, nullable=True)
    avatar_url = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    parent = relationship("User", back_populates="students")
    attendance_records = relationship("Attendance", back_populates="student")
    marks_records = relationship("Marks", back_populates="student")
    notifications = relationship("Notification", back_populates="student")
    predictions = relationship("Prediction", back_populates="student")
