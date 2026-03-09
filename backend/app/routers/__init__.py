from .auth import router as auth_router
from .students import router as students_router
from .attendance import router as attendance_router
from .marks import router as marks_router
from .subjects import router as subjects_router
from .notifications import router as notifications_router
from .predictions import router as predictions_router

__all__ = [
    "auth_router",
    "students_router",
    "attendance_router",
    "marks_router",
    "subjects_router",
    "notifications_router",
    "predictions_router",
]
