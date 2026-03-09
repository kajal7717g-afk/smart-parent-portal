import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { PageHeader } from "@/components/layout/PageHeader";
import { InsightCard } from "@/components/ui/insight-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Sparkles, Brain, TrendingUp, AlertTriangle, Target, Loader2, GraduationCap, RefreshCw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { generateInsights, type AIInsightResult } from "@/lib/aiService";

export default function AIInsights() {
  const { profile } = useAuth();
  const [aiResult, setAiResult] = useState<AIInsightResult | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  // Fetch student
  const { data: students = [], isLoading: studentsLoading } = useQuery({
    queryKey: ["parent-students", profile?.id],
    enabled: !!profile?.id,
    queryFn: async () => {
      const { data } = await supabase
        .from("students")
        .select("id, name, class, section")
        .eq("parent_id", profile!.id);
      return data ?? [];
    },
  });

  const student = students[0];

  // Fetch attendance
  const { data: attendance = [] } = useQuery({
    queryKey: ["ai-attendance", student?.id],
    enabled: !!student?.id,
    queryFn: async () => {
      const { data } = await supabase
        .from("attendance")
        .select("status")
        .eq("student_id", student.id);
      return data ?? [];
    },
  });

  // Fetch marks
  const { data: marks = [] } = useQuery({
    queryKey: ["ai-marks", student?.id],
    enabled: !!student?.id,
    queryFn: async () => {
      const { data } = await supabase
        .from("marks")
        .select("marks_obtained, total_marks, subjects(name)")
        .eq("student_id", student.id);
      return data ?? [];
    },
  });

  // Fetch pending homework count
  const { data: pendingHW = 0 } = useQuery({
    queryKey: ["ai-homework", student?.id],
    enabled: !!student?.id,
    queryFn: async () => {
      const { count } = await supabase
        .from("homework_submissions")
        .select("id", { count: "exact" })
        .eq("student_id", student.id)
        .eq("status", "pending");
      return count ?? 0;
    },
  });

  const handleGenerateInsights = async () => {
    if (!student) return;
    setAiLoading(true);
    setAiError(null);

    try {
      const totalDays = attendance.length;
      const presentDays = attendance.filter((a: any) => a.status === "present").length;
      const attendancePct = totalDays > 0 ? Math.round((presentDays / totalDays) * 100) : 0;

      // Group marks by subject
      const subjectMap: Record<string, { obtained: number; total: number }> = {};
      marks.forEach((m: any) => {
        const subjectName = m.subjects?.name ?? "Unknown";
        if (!subjectMap[subjectName]) subjectMap[subjectName] = { obtained: 0, total: 0 };
        subjectMap[subjectName].obtained += m.marks_obtained;
        subjectMap[subjectName].total += m.total_marks;
      });

      const subjects = Object.entries(subjectMap).map(([subject, v]) => ({
        subject,
        marks_obtained: v.obtained,
        total_marks: v.total,
      }));

      const result = await generateInsights({
        studentName: student.name,
        className: `${student.class}${student.section ? ` - ${student.section}` : ""}`,
        attendancePct,
        totalDays,
        presentDays,
        subjects,
        pendingHomework: pendingHW,
      });

      setAiResult(result);
    } catch (err: any) {
      setAiError(err.message || "Failed to generate insights");
    } finally {
      setAiLoading(false);
    }
  };

  const statusBadges: Record<string, { label: string; icon: any }> = {
    excellent: { label: "Excellent", icon: TrendingUp },
    good: { label: "On Track", icon: Target },
    needs_attention: { label: "Needs Attention", icon: AlertTriangle },
    at_risk: { label: "At Risk", icon: AlertTriangle },
  };

  // ── Loading state ──
  if (studentsLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  // ── No student linked ──
  if (!student) {
    return (
      <div className="min-h-screen bg-gradient-surface">
        <PageHeader title="AI Insights" subtitle="Smart predictions & recommendations" />
        <div className="flex flex-col items-center justify-center px-6 pt-20 text-center">
          <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center mb-4">
            <GraduationCap className="w-10 h-10 text-muted-foreground" />
          </div>
          <h2 className="text-xl font-bold font-display mb-2">No Student Linked Yet</h2>
          <p className="text-muted-foreground text-sm max-w-xs">
            Ask your school admin to link your child's profile to your account. Once linked, AI insights will appear here.
          </p>
        </div>
      </div>
    );
  }

  const lowRisk = aiResult?.predictions.filter((p) => p.riskLevel === "low") ?? [];
  const mediumRisk = aiResult?.predictions.filter((p) => p.riskLevel === "medium") ?? [];
  const highRisk = aiResult?.predictions.filter((p) => p.riskLevel === "high") ?? [];

  return (
    <div className="min-h-screen bg-gradient-surface">
      <PageHeader title="AI Insights" subtitle="Smart predictions & recommendations" />

      <div className="px-4 pb-8 space-y-6">

        {/* Generate button / AI Summary card */}
        {!aiResult ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-gradient-accent rounded-2xl p-6 shadow-accent text-white relative overflow-hidden"
          >
            <div className="absolute inset-0 overflow-hidden">
              <div className="absolute -top-10 -right-10 w-40 h-40 rounded-full bg-white/10 blur-3xl" />
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
                className="absolute top-4 right-4 w-20 h-20"
              >
                <Brain className="w-full h-full text-white/10" />
              </motion.div>
            </div>
            <div className="relative z-10">
              <div className="flex items-center gap-2 mb-3">
                <Sparkles className="w-5 h-5" />
                <span className="text-white/90 text-sm font-medium">AI Analysis</span>
              </div>
              <p className="text-lg font-medium mb-5">
                Get personalized insights for <span className="font-bold">{student.name}</span> based on real attendance and marks data.
              </p>
              <Button
                onClick={handleGenerateInsights}
                disabled={aiLoading}
                className="bg-white text-primary hover:bg-white/90 font-semibold"
              >
                {aiLoading ? (
                  <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Analyzing...</>
                ) : (
                  <><Sparkles className="w-4 h-4 mr-2" /> Generate AI Insights</>
                )}
              </Button>
              {aiError && (
                <p className="text-white/80 text-sm mt-3">⚠️ {aiError}</p>
              )}
              {attendance.length === 0 && marks.length === 0 && (
                <p className="text-white/70 text-xs mt-3">
                  💡 Tip: Add attendance and marks records from the admin panel to get more accurate insights.
                </p>
              )}
            </div>
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-gradient-accent rounded-2xl p-6 shadow-accent text-white relative overflow-hidden"
          >
            <div className="absolute inset-0 overflow-hidden">
              <div className="absolute -top-10 -right-10 w-40 h-40 rounded-full bg-white/10 blur-3xl" />
            </div>
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5" />
                  <span className="text-white/90 text-sm font-medium">AI Analysis Summary</span>
                </div>
                <button
                  onClick={handleGenerateInsights}
                  disabled={aiLoading}
                  className="text-white/70 hover:text-white transition-colors"
                  title="Refresh insights"
                >
                  <RefreshCw className={`w-4 h-4 ${aiLoading ? "animate-spin" : ""}`} />
                </button>
              </div>
              <p className="text-base font-medium mb-4">{aiResult.summary}</p>
              <div className="flex flex-wrap gap-2">
                {aiResult.overallStatus && statusBadges[aiResult.overallStatus] && (() => {
                  const badge = statusBadges[aiResult.overallStatus];
                  const Icon = badge.icon;
                  return (
                    <Badge className="bg-white/20 text-white hover:bg-white/30 rounded-full">
                      <Icon className="w-3 h-3 mr-1" /> {badge.label}
                    </Badge>
                  );
                })()}
              </div>
            </div>
          </motion.div>
        )}

        {/* Risk overview */}
        {aiResult && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="grid grid-cols-3 gap-3"
          >
            <div className="bg-card rounded-2xl p-4 shadow-card text-center border-t-4 border-t-success">
              <p className="text-3xl font-bold font-display text-success">{lowRisk.length}</p>
              <p className="text-xs text-muted-foreground">Low Risk</p>
            </div>
            <div className="bg-card rounded-2xl p-4 shadow-card text-center border-t-4 border-t-warning">
              <p className="text-3xl font-bold font-display text-warning">{mediumRisk.length}</p>
              <p className="text-xs text-muted-foreground">Attention</p>
            </div>
            <div className="bg-card rounded-2xl p-4 shadow-card text-center border-t-4 border-t-destructive">
              <p className="text-3xl font-bold font-display text-destructive">{highRisk.length}</p>
              <p className="text-xs text-muted-foreground">High Risk</p>
            </div>
          </motion.div>
        )}

        {/* High risk */}
        {highRisk.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
            <div className="flex items-center gap-2 mb-4">
              <AlertTriangle className="w-5 h-5 text-destructive" />
              <h3 className="font-semibold font-display">High Priority</h3>
            </div>
            <div className="space-y-4">
              {highRisk.map((p, i) => (
                <InsightCard key={p.id} insight={p.insight} recommendation={p.recommendation}
                  riskLevel={p.riskLevel} subject={p.subject} predictedScore={p.predictedScore}
                  confidence={p.confidence} delay={0.2 + i * 0.1} />
              ))}
            </div>
          </motion.div>
        )}

        {/* Needs attention */}
        {mediumRisk.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
            <div className="flex items-center gap-2 mb-4">
              <AlertTriangle className="w-5 h-5 text-warning" />
              <h3 className="font-semibold font-display">Needs Attention</h3>
            </div>
            <div className="space-y-4">
              {mediumRisk.map((p, i) => (
                <InsightCard key={p.id} insight={p.insight} recommendation={p.recommendation}
                  riskLevel={p.riskLevel} subject={p.subject} predictedScore={p.predictedScore}
                  confidence={p.confidence} delay={0.3 + i * 0.1} />
              ))}
            </div>
          </motion.div>
        )}

        {/* Positive trends */}
        {lowRisk.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
            <div className="flex items-center gap-2 mb-4">
              <TrendingUp className="w-5 h-5 text-success" />
              <h3 className="font-semibold font-display">Positive Trends</h3>
            </div>
            <div className="space-y-4">
              {lowRisk.map((p, i) => (
                <InsightCard key={p.id} insight={p.insight} recommendation={p.recommendation}
                  riskLevel={p.riskLevel} subject={p.subject} predictedScore={p.predictedScore}
                  confidence={p.confidence} delay={0.4 + i * 0.1} />
              ))}
            </div>
          </motion.div>
        )}

        {/* AI Tips */}
        {aiResult && aiResult.tips.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="bg-card rounded-2xl p-6 shadow-card"
          >
            <h3 className="font-semibold font-display mb-4 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-accent" />
              Personalized Tips
            </h3>
            <ul className="space-y-3">
              {aiResult.tips.map((tip, index) => (
                <motion.li
                  key={index}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.5 + index * 0.1 }}
                  className="flex items-start gap-3"
                >
                  <div className="w-6 h-6 rounded-full bg-accent/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-xs font-bold text-accent">{index + 1}</span>
                  </div>
                  <p className="text-sm text-muted-foreground">{tip}</p>
                </motion.li>
              ))}
            </ul>
          </motion.div>
        )}
      </div>
    </div>
  );
}
