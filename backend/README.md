# ParentCompass Backend

A Python FastAPI backend for the ParentCompass school portal application.

## Setup

1. Create a virtual environment:
```bash
python -m venv venv
venv\Scripts\activate  # Windows
# or
source venv/bin/activate  # Linux/Mac
```

2. Install dependencies:
```bash
pip install -r requirements.txt
```

3. Run the server:
```bash
uvicorn app.main:app --reload --port 8000
```

## API Documentation

Once running, visit:
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## Demo Credentials

- Email: demo@parentcompass.com
- Password: demo123

## Endpoints

### Authentication
- `POST /api/auth/register` - Register new parent
- `POST /api/auth/login` - Login
- `POST /api/auth/logout` - Logout
- `GET /api/auth/me` - Get current user

### Students
- `GET /api/students` - List parent's students
- `GET /api/students/{id}` - Get student details
- `POST /api/students` - Create student

### Attendance
- `GET /api/students/{id}/attendance` - Get attendance records
- `GET /api/students/{id}/attendance/summary` - Get attendance summary

### Marks
- `GET /api/students/{id}/marks` - Get marks
- `GET /api/students/{id}/marks/summary` - Get performance summary

### Subjects
- `GET /api/subjects` - List all subjects

### Notifications
- `GET /api/notifications` - List notifications
- `PATCH /api/notifications/{id}/read` - Mark as read

### Predictions
- `GET /api/students/{id}/predictions` - Get AI predictions
