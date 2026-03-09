import httpx
from typing import Optional, Dict, Any, List
from ..config import settings
from ..models.student import Student
from ..models.attendance import Attendance
from ..models.marks import Marks
from ..models.subject import Subject
from sqlalchemy.orm import Session


class AIService:
    """Service for generating AI-powered predictions and insights using OpenRouter"""
    
    def __init__(self):
        self.base_url = settings.OPENROUTER_BASE_URL
        self.api_key = settings.OPENROUTER_API_KEY
        self.backup_api_key = settings.OPENROUTER_BACKUP_API_KEY
        self.model = settings.OPENROUTER_MODEL
        self.backup_model = settings.OPENROUTER_BACKUP_MODEL
    
    async def _call_openrouter(
        self, 
        messages: List[Dict[str, str]], 
        use_backup: bool = False
    ) -> Optional[str]:
        """Make a request to OpenRouter API"""
        api_key = self.backup_api_key if use_backup else self.api_key
        model = self.backup_model if use_backup else self.model
        
        if not api_key:
            return None
        
        headers = {
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
            "HTTP-Referer": "http://localhost:8000",
            "X-Title": "ParentCompass"
        }
        
        payload = {
            "model": model,
            "messages": messages,
            "max_tokens": 1000,
            "temperature": 0.7
        }
        
        try:
            async with httpx.AsyncClient(timeout=60.0) as client:
                response = await client.post(
                    f"{self.base_url}/chat/completions",
                    headers=headers,
                    json=payload
                )
                
                if response.status_code == 200:
                    data = response.json()
                    return data["choices"][0]["message"]["content"]
                elif not use_backup:
                    # Try backup model if primary fails
                    return await self._call_openrouter(messages, use_backup=True)
                else:
                    print(f"OpenRouter error: {response.status_code} - {response.text}")
                    return None
        except Exception as e:
            if not use_backup:
                # Try backup on exception
                return await self._call_openrouter(messages, use_backup=True)
            print(f"OpenRouter exception: {e}")
            return None
    
    def _gather_student_data(
        self, 
        db: Session, 
        student: Student
    ) -> Dict[str, Any]:
        """Gather all relevant data for a student"""
        # Get attendance records
        attendance_records = db.query(Attendance).filter(
            Attendance.student_id == student.id
        ).all()
        
        total_days = len(attendance_records)
        present_days = sum(1 for r in attendance_records if r.status == "present")
        absent_days = sum(1 for r in attendance_records if r.status == "absent")
        late_days = sum(1 for r in attendance_records if r.status == "late")
        attendance_percentage = (present_days / total_days * 100) if total_days > 0 else 0
        
        # Get marks
        marks_records = db.query(Marks).filter(
            Marks.student_id == student.id
        ).all()
        
        subjects = db.query(Subject).all()
        subject_map = {s.id: s.name for s in subjects}
        
        subject_performance = []
        for mark in marks_records:
            percentage = (mark.marks_obtained / mark.total_marks * 100) if mark.total_marks > 0 else 0
            subject_performance.append({
                "subject": subject_map.get(mark.subject_id, "Unknown"),
                "marks": mark.marks_obtained,
                "total": mark.total_marks,
                "percentage": round(percentage, 1),
                "exam_type": mark.exam_type
            })
        
        return {
            "student_name": student.name,
            "class": student.class_,
            "attendance": {
                "total_days": total_days,
                "present": present_days,
                "absent": absent_days,
                "late": late_days,
                "percentage": round(attendance_percentage, 1)
            },
            "performance": subject_performance
        }
    
    async def generate_student_insights(
        self, 
        db: Session, 
        student: Student
    ) -> Dict[str, Any]:
        """Generate AI insights for a student"""
        student_data = self._gather_student_data(db, student)
        
        prompt = f"""You are an educational AI assistant helping parents understand their child's academic performance.

Analyze the following student data and provide insights:

Student: {student_data['student_name']}
Class: {student_data['class']}

Attendance:
- Total Days: {student_data['attendance']['total_days']}
- Present: {student_data['attendance']['present']} days
- Absent: {student_data['attendance']['absent']} days
- Late: {student_data['attendance']['late']} days
- Attendance Rate: {student_data['attendance']['percentage']}%

Academic Performance:
{chr(10).join([f"- {p['subject']}: {p['marks']}/{p['total']} ({p['percentage']}%)" for p in student_data['performance']])}

Please provide:
1. Overall Performance Summary (2-3 sentences)
2. Key Strengths (list 2-3)
3. Areas for Improvement (list 2-3)
4. Specific Recommendations for Parents (list 3-4 actionable items)
5. Predicted Performance Trend (improving/stable/declining with brief explanation)

Format your response as JSON with keys: summary, strengths, improvements, recommendations, trend"""

        messages = [
            {"role": "system", "content": "You are an educational AI assistant that analyzes student performance data and provides helpful insights for parents. Always respond in valid JSON format."},
            {"role": "user", "content": prompt}
        ]
        
        response = await self._call_openrouter(messages)
        
        if response:
            # Try to parse JSON response
            try:
                import json
                # Clean up response if it has markdown code blocks
                cleaned = response.strip()
                if cleaned.startswith("```"):
                    cleaned = cleaned.split("```")[1]
                    if cleaned.startswith("json"):
                        cleaned = cleaned[4:]
                    cleaned = cleaned.strip()
                
                insights = json.loads(cleaned)
                return {
                    "success": True,
                    "insights": insights,
                    "student_data": student_data
                }
            except json.JSONDecodeError:
                # Return raw response if JSON parsing fails
                return {
                    "success": True,
                    "insights": {"raw_response": response},
                    "student_data": student_data
                }
        
        return {
            "success": False,
            "error": "Failed to generate insights",
            "student_data": student_data
        }
    
    async def generate_prediction(
        self,
        db: Session,
        student: Student,
        prediction_type: str = "overall"
    ) -> Dict[str, Any]:
        """Generate a specific prediction for a student"""
        student_data = self._gather_student_data(db, student)
        
        prompt = f"""Based on the following student data, generate a {prediction_type} prediction:

Student: {student_data['student_name']}
Attendance Rate: {student_data['attendance']['percentage']}%
Performance: {', '.join([f"{p['subject']}: {p['percentage']}%" for p in student_data['performance']])}

Provide a prediction with:
1. insight: A brief observation (1 sentence)
2. recommendation: Actionable advice (1-2 sentences)
3. predicted_score: Expected score for next exam (number 0-100, or null if not applicable)
4. risk_level: "low", "medium", or "high"
5. confidence: Your confidence in this prediction (0.0 to 1.0)

Respond in JSON format."""

        messages = [
            {"role": "system", "content": "You are an educational AI that makes predictions about student performance. Respond only in valid JSON format."},
            {"role": "user", "content": prompt}
        ]
        
        response = await self._call_openrouter(messages)
        
        if response:
            try:
                import json
                cleaned = response.strip()
                if cleaned.startswith("```"):
                    cleaned = cleaned.split("```")[1]
                    if cleaned.startswith("json"):
                        cleaned = cleaned[4:]
                    cleaned = cleaned.strip()
                
                prediction = json.loads(cleaned)
                return {"success": True, "prediction": prediction}
            except json.JSONDecodeError:
                return {"success": True, "prediction": {"raw_response": response}}
        
        return {"success": False, "error": "Failed to generate prediction"}


# Singleton instance
ai_service = AIService()
