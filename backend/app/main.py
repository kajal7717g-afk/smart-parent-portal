from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

from .config import settings
from .database import engine, Base, SessionLocal
from .models import User, Student, Attendance, Subject, Marks, Notification, Prediction
from .routers import (
    auth_router,
    students_router,
    attendance_router,
    marks_router,
    subjects_router,
    notifications_router,
    predictions_router,
)


def seed_demo_data():
    """Seed the database with demo data"""
    db = SessionLocal()
    try:
        # Check if demo data already exists
        if db.query(User).filter(User.email == "demo@parentcompass.com").first():
            return
        
        from .services.auth import AuthService
        from datetime import date, timedelta
        import uuid
        
        # Create demo user
        demo_user = User(
            id=str(uuid.uuid4()),
            user_id=str(uuid.uuid4()),
            email="demo@parentcompass.com",
            password_hash=AuthService.get_password_hash("demo123"),
            full_name="Demo Parent",
            phone="+91 9876543210"
        )
        db.add(demo_user)
        db.flush()
        
        # Create demo student
        demo_student = Student(
            id="demo-student-1",
            parent_id=demo_user.id,
            name="Aarav Sharma",
            roll_number="2024-001",
            class_="10th Grade",
            section="A",
            date_of_birth=date(2010, 5, 15)
        )
        db.add(demo_student)
        
        # Create subjects
        subjects_data = [
            {"id": "sub-1", "name": "Mathematics", "code": "MATH101", "teacher_name": "Dr. Priya Patel"},
            {"id": "sub-2", "name": "Science", "code": "SCI101", "teacher_name": "Mr. Rajesh Kumar"},
            {"id": "sub-3", "name": "English", "code": "ENG101", "teacher_name": "Ms. Sarah Johnson"},
            {"id": "sub-4", "name": "History", "code": "HIS101", "teacher_name": "Mr. Amit Verma"},
            {"id": "sub-5", "name": "Computer Science", "code": "CS101", "teacher_name": "Ms. Neha Gupta"},
        ]
        for s in subjects_data:
            db.add(Subject(**s))
        
        # Create attendance records
        today = date.today()
        statuses = ["present", "present", "present", "present", "late", "present", "absent"]
        for i, status in enumerate(statuses):
            db.add(Attendance(
                student_id="demo-student-1",
                date=today - timedelta(days=i),
                status=status
            ))
        
        # Add more attendance for monthly summary
        for i in range(7, 60):
            status = "present" if i % 10 != 0 else "absent"
            db.add(Attendance(
                student_id="demo-student-1",
                date=today - timedelta(days=i),
                status=status
            ))
        
        # Create marks
        marks_data = [
            {"subject_id": "sub-1", "marks_obtained": 88, "total_marks": 100, "exam_type": "midterm", "semester": "Semester 1"},
            {"subject_id": "sub-2", "marks_obtained": 92, "total_marks": 100, "exam_type": "midterm", "semester": "Semester 1"},
            {"subject_id": "sub-3", "marks_obtained": 78, "total_marks": 100, "exam_type": "midterm", "semester": "Semester 1"},
            {"subject_id": "sub-4", "marks_obtained": 82, "total_marks": 100, "exam_type": "midterm", "semester": "Semester 1"},
            {"subject_id": "sub-5", "marks_obtained": 95, "total_marks": 100, "exam_type": "midterm", "semester": "Semester 1"},
        ]
        for m in marks_data:
            db.add(Marks(
                student_id="demo-student-1",
                exam_date=today - timedelta(days=30),
                **m
            ))
        
        # Create notifications
        notifications_data = [
            {"type": "attendance", "title": "Attendance Alert", "message": "Your child was marked late today. Please ensure timely arrival.", "is_read": False},
            {"type": "performance", "title": "Excellent Performance", "message": "Aarav scored 95/100 in Computer Science test. Great achievement!", "is_read": False},
            {"type": "ai_insight", "title": "AI Insight", "message": "Based on recent patterns, focusing on English reading comprehension could improve overall grades.", "is_read": True},
            {"type": "general", "title": "Parent-Teacher Meeting", "message": "Reminder: PTM scheduled for February 15th, 2026 at 10:00 AM.", "is_read": True},
        ]
        for n in notifications_data:
            db.add(Notification(
                parent_id=demo_user.id,
                student_id="demo-student-1",
                **n
            ))
        
        # Create predictions
        predictions_data = [
            {"prediction_type": "performance", "subject_id": "sub-1", "predicted_score": 90, "risk_level": "low", "insight": "Performance improving steadily", "recommendation": "Continue the current study pattern. Consider advanced problem sets.", "confidence": 0.85},
            {"prediction_type": "attendance", "subject_id": None, "predicted_score": None, "risk_level": "medium", "insight": "Attendance below optimal level", "recommendation": "Attendance has dropped 5% this month. Ensure regular attendance to maintain performance.", "confidence": 0.92},
            {"prediction_type": "performance", "subject_id": "sub-3", "predicted_score": 75, "risk_level": "medium", "insight": "Needs more focus on English", "recommendation": "English scores are slightly below average. Consider additional reading practice.", "confidence": 0.78},
            {"prediction_type": "overall", "subject_id": None, "predicted_score": 88, "risk_level": "low", "insight": "Overall performance is excellent", "recommendation": "Keep up the great work! Your child is on track for excellent results.", "confidence": 0.88},
        ]
        for p in predictions_data:
            db.add(Prediction(
                student_id="demo-student-1",
                **p
            ))
        
        db.commit()
        print("[OK] Demo data seeded successfully!")
        
    except Exception as e:
        print(f"[ERROR] Error seeding demo data: {e}")
        db.rollback()
    finally:
        db.close()


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup: Create tables and seed data
    Base.metadata.create_all(bind=engine)
    seed_demo_data()
    yield
    # Shutdown


app = FastAPI(
    title=settings.APP_NAME,
    description="Backend API for ParentCompass School Portal",
    version="1.0.0",
    lifespan=lifespan
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(auth_router)
app.include_router(students_router)
app.include_router(attendance_router)
app.include_router(marks_router)
app.include_router(subjects_router)
app.include_router(notifications_router)
app.include_router(predictions_router)


@app.get("/")
async def root():
    return {
        "message": "Welcome to ParentCompass API",
        "docs": "/docs",
        "version": "1.0.0"
    }


@app.get("/api/health")
async def health_check():
    return {"status": "healthy"}
