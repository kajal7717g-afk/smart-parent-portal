import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { motion } from "framer-motion";
import { PageHeader } from "@/components/layout/PageHeader";
import { Badge } from "@/components/ui/badge";
import { ProgressRing } from "@/components/ui/progress-ring";
import { TrendingUp, Award, BookOpen, BarChart3, Loader2 } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

function getGrade(obtained: number, total: number) {
  const pct = (obtained / total) * 100;
  if (pct >= 90) return "A+";
  if (pct >= 80) return "A";
  if (pct >= 70) return "B+";
  if (pct >= 60) return "B";
  if (pct >= 50) return "C";
  if (pct >= 40) return "D";
  return "F";
}

function getGradeColor(grade: string) {
  if (grade === "A+" || grade === "A") return "bg-success text-success-foreground";
  if (grade === "B+" || grade === "B") return "bg-primary text-primary-foreground";
  return "bg-muted text-muted-foreground";
}

export default function Performance() {
  const { profile } = useAuth();

  const { data: students = [] } = useQuery({
    queryKey: ["parent-students", profile?.id],
    enabled: !!profile?.id,
    queryFn: async () => {
      const { data } = await supabase.from("students").select("id, name, class").eq("parent_id", profile!.id);
      return data ?? [];
    },
  });

  const studentId = students[0]?.id;

  const { data: marks = [], isLoading } = useQuery({
    queryKey: ["student-marks", studentId],
    enabled: !!studentId,
    queryFn: async () => {
      const { data } = await supabase
        .from("marks")
        .select("*, subjects(name)")
        .eq("student_id", studentId)
        .order("exam_date", { ascending: false });
      return data ?? [];
    },
  });

  // Compute subject-wise averages
  const subjectMap: Record<string, { name: string; total: number; obtained: number; count: number }> = {};
  marks.forEach((m: any) => {
    const name = m.subjects?.name || "Unknown";
    if (!subjectMap[name]) subjectMap[name] = { name, total: 0, obtained: 0, count: 0 };
    subjectMap[name].obtained += m.marks_obtained;
    subjectMap[name].total += m.total_marks;
    subjectMap[name].count++;
  });
  const subjectWise = Object.values(subjectMap);

  const overallObtained = marks.reduce((sum: number, m: any) => sum + m.marks_obtained, 0);
  const overallTotal = marks.reduce((sum: number, m: any) => sum + m.total_marks, 0);
  const overallPct = overallTotal > 0 ? Math.round((overallObtained / overallTotal) * 100) : 0;
  const overallGrade = overallTotal > 0 ? getGrade(overallObtained, overallTotal) : "-";

  // Trend data (last 6 exams)
  const trendData = marks.slice(0, 6).reverse().map((m: any) => ({
    month: new Date(m.exam_date).toLocaleString("en-US", { month: "short" }),
    score: Math.round((m.marks_obtained / m.total_marks) * 100),
  }));

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-surface flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-surface">
      <PageHeader title="Academic Performance" subtitle="Grades and progress" />

      <div className="px-4 pb-8 space-y-6">
        {/* Overall grade card */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-gradient-hero rounded-2xl p-6 shadow-large text-white relative overflow-hidden">
          <div className="absolute inset-0 overflow-hidden">
            <div className="absolute -top-20 -right-20 w-48 h-48 rounded-full bg-white/10 blur-3xl" />
            <div className="absolute -bottom-10 -left-10 w-32 h-32 rounded-full bg-white/10 blur-2xl" />
          </div>
          <div className="relative z-10">
            <div className="flex items-center gap-2 mb-4">
              <Award className="w-5 h-5" />
              <span className="text-white/80 text-sm">Overall Performance</span>
            </div>
            {marks.length === 0 ? (
              <p className="text-white/80">No marks recorded yet</p>
            ) : (
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-6xl font-bold font-display">{overallGrade}</span>
                    <span className="text-2xl font-semibold">Grade</span>
                  </div>
                  <p className="text-white/80 mt-2">{overallPct}% average score</p>
                </div>
              </div>
            )}
          </div>
        </motion.div>

        {/* Subject-wise performance */}
        {subjectWise.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="bg-card rounded-2xl p-6 shadow-card">
            <h3 className="font-semibold font-display mb-4 flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-primary" />
              Subject-wise Grades
            </h3>
            <div className="space-y-4">
              {subjectWise.map((subject, index) => {
                const pct = Math.round((subject.obtained / subject.total) * 100);
                const grade = getGrade(subject.obtained, subject.total);
                return (
                  <motion.div key={subject.name} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 + index * 0.05 }} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-medium">{subject.name}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-muted-foreground">{subject.obtained}/{subject.total}</span>
                        <Badge className={`rounded-full ${getGradeColor(grade)}`}>{grade}</Badge>
                      </div>
                    </div>
                    <div className="h-2 rounded-full bg-muted overflow-hidden">
                      <motion.div initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ delay: 0.4 + index * 0.05, duration: 0.5 }} className="h-full rounded-full bg-gradient-primary" />
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </motion.div>
        )}

        {/* Trend chart */}
        {trendData.length > 1 && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="bg-card rounded-2xl p-6 shadow-card">
            <h3 className="font-semibold font-display mb-4 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-success" />
              Performance Trend
            </h3>
            <div className="relative h-48">
              <svg className="w-full h-full" viewBox="0 0 300 150" preserveAspectRatio="none">
                <defs>
                  <linearGradient id="line-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="hsl(var(--primary))" />
                    <stop offset="100%" stopColor="hsl(var(--primary-glow))" />
                  </linearGradient>
                  <linearGradient id="area-gradient" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity="0.3" />
                    <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <motion.path
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.5 }}
                  d={`M 0 ${150 - trendData[0].score * 1.5} ${trendData.map((d, i) => `L ${(i * 300) / (trendData.length - 1)} ${150 - d.score * 1.5}`).join(" ")} L 300 150 L 0 150 Z`}
                  fill="url(#area-gradient)"
                />
                <motion.path
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ delay: 0.4, duration: 1 }}
                  d={`M 0 ${150 - trendData[0].score * 1.5} ${trendData.map((d, i) => `L ${(i * 300) / (trendData.length - 1)} ${150 - d.score * 1.5}`).join(" ")}`}
                  fill="none"
                  stroke="url(#line-gradient)"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
                {trendData.map((d, i) => (
                  <motion.circle key={i} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.6 + i * 0.1 }}
                    cx={(i * 300) / (trendData.length - 1)} cy={150 - d.score * 1.5} r="6"
                    fill="hsl(var(--background))" stroke="hsl(var(--primary))" strokeWidth="3" />
                ))}
              </svg>
              <div className="absolute bottom-0 left-0 right-0 flex justify-between">
                {trendData.map((d, i) => <span key={i} className="text-xs text-muted-foreground">{d.month}</span>)}
              </div>
            </div>
          </motion.div>
        )}

        {marks.length === 0 && (
          <div className="text-center py-16 text-muted-foreground">
            <BarChart3 className="w-16 h-16 mx-auto mb-3 opacity-30" />
            <p>No marks recorded yet</p>
          </div>
        )}
      </div>
    </div>
  );
}
