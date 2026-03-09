from pydantic import BaseModel
from datetime import datetime
from typing import Optional


class SubjectCreate(BaseModel):
    name: str
    code: str
    teacher_name: Optional[str] = None


class SubjectResponse(BaseModel):
    id: str
    name: str
    code: str
    teacher_name: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True
