from pydantic import BaseModel
from datetime import datetime
from typing import Optional, Literal


class NotificationCreate(BaseModel):
    student_id: Optional[str] = None
    title: str
    message: str
    type: Literal["attendance", "performance", "ai_insight", "general"] = "general"


class NotificationResponse(BaseModel):
    id: str
    parent_id: str
    student_id: Optional[str] = None
    title: str
    message: str
    type: str
    is_read: bool
    created_at: datetime

    class Config:
        from_attributes = True
