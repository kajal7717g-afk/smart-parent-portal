from pydantic import BaseModel
from datetime import datetime, date
from typing import Optional


class StudentCreate(BaseModel):
    name: str
    roll_number: str
    class_: str
    section: Optional[str] = None
    date_of_birth: Optional[date] = None
    avatar_url: Optional[str] = None


class StudentResponse(BaseModel):
    id: str
    parent_id: str
    name: str
    roll_number: str
    class_: str
    section: Optional[str] = None
    date_of_birth: Optional[date] = None
    avatar_url: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
