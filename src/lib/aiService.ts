const OPENROUTER_API_KEY = import.meta.env.VITE_OPENROUTER_API_KEY;
const AI_MODEL = import.meta.env.VITE_AI_MODEL || "arcee-ai/trinity-large-preview:free";

export interface SubjectMark {
    subject: string;
    marks_obtained: number;
    total_marks: number;
}

export interface StudentInsightData {
    studentName: string;
    className: string;
    attendancePct: number;
    totalDays: number;
    presentDays: number;
    subjects: SubjectMark[];
    pendingHomework: number;
}

export interface Prediction {
    id: string;
    type: "attendance" | "performance" | "overall";
    subject: string | null;
    predictedScore: number | null;
    riskLevel: "low" | "medium" | "high";
    insight: string;
    recommendation: string;
    confidence: number;
}

export interface AIInsightResult {
    summary: string;
    overallStatus: "excellent" | "good" | "needs_attention" | "at_risk";
    predictions: Prediction[];
    tips: string[];
}

export async function generateInsights(data: StudentInsightData): Promise<AIInsightResult> {
    const prompt = `You are an AI education assistant for a school parent portal. Analyze this student's data and provide insights.

Student: ${data.studentName}, Class: ${data.className}
Attendance: ${data.attendancePct}% (${data.presentDays}/${data.totalDays} days present)
Pending Homework: ${data.pendingHomework} assignments
Subject-wise Marks:
${data.subjects.length > 0
            ? data.subjects.map(s => `- ${s.subject}: ${s.marks_obtained}/${s.total_marks} (${Math.round((s.marks_obtained / s.total_marks) * 100)}%)`).join("\n")
            : "- No marks recorded yet"
        }

Respond ONLY with a valid JSON object in this exact format (no markdown, no extra text):
{
  "summary": "2-3 sentence overall summary of the student's performance",
  "overallStatus": "excellent|good|needs_attention|at_risk",
  "predictions": [
    {
      "id": "pred-1",
      "type": "attendance|performance|overall",
      "subject": "Subject name or null",
      "predictedScore": number or null,
      "riskLevel": "low|medium|high",
      "insight": "Short insight title",
      "recommendation": "Actionable recommendation for the parent",
      "confidence": 0.0 to 1.0
    }
  ],
  "tips": ["tip1", "tip2", "tip3"]
}

Generate 3-5 predictions based on the actual data. Be specific and helpful.`;

    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
            "Authorization": `Bearer ${OPENROUTER_API_KEY}`,
            "Content-Type": "application/json",
            "HTTP-Referer": window.location.origin,
            "X-Title": "ParentCompass",
        },
        body: JSON.stringify({
            model: AI_MODEL,
            messages: [{ role: "user", content: prompt }],
            max_tokens: 1000,
            temperature: 0.3,
        }),
    });

    if (!response.ok) {
        throw new Error(`AI API error: ${response.status}`);
    }

    const json = await response.json();
    const text = json.choices[0]?.message?.content ?? "";

    // Parse JSON from response
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error("Invalid AI response format");

    return JSON.parse(jsonMatch[0]) as AIInsightResult;
}

export function getRiskLevelColor(level: string) {
    switch (level) {
        case "low": return "bg-success/10 text-success border-success/20";
        case "medium": return "bg-warning/10 text-warning border-warning/20";
        case "high": return "bg-destructive/10 text-destructive border-destructive/20";
        default: return "bg-muted text-muted-foreground";
    }
}
