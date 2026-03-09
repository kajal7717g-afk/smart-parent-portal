import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { motion } from "framer-motion";
import { PageHeader } from "@/components/layout/PageHeader";
import { ProgressRing } from "@/components/ui/progress-ring";
import { Badge } from "@/components/ui/badge";
import { CalendarDays, CheckCircle2, XCircle, Clock, Calendar, Loader2 } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

const getAttendanceStatusColor = (status: string) => {
  switch (status) {
    case "present": return "bg-success/10 text-success";
    case "absent": return "bg-destructive/10 text-destructive";
    case "late": return "bg-warning/10 text-warning";
    default: return "bg-muted text-muted-foreground";
  }
};

export default function Attendance() {
  const { profile } = useAuth();

  const { data: students = [] } = useQuery({
    queryKey: ["parent-students", profile?.id],
    enabled: !!profile?.id,
    queryFn: async () => {
      const { data } = await supabase.from("students").select("id, name").eq("parent_id", profile!.id);
      return data ?? [];
    },
  });

  const studentId = students[0]?.id;

  const { data: attendanceRecords = [], isLoading } = useQuery({
    queryKey: ["student-attendance", studentId],
    enabled: !!studentId,
    queryFn: async () => {
      const { data } = await supabase
        .from("attendance")
        .select("*")
        .eq("student_id", studentId)
        .order("date", { ascending: false });
      return data ?? [];
    },
  });

  const presentDays = attendanceRecords.filter((r: any) => r.status === "present").length;
  const absentDays = attendanceRecords.filter((r: any) => r.status === "absent").length;
  const lateDays = attendanceRecords.filter((r: any) => r.status === "late").length;
  const totalDays = attendanceRecords.length;
  const percentage = totalDays > 0 ? Math.round((presentDays / totalDays) * 100) : 0;

  // Monthly breakdown
  const monthlyData = attendanceRecords.reduce((acc: any, record: any) => {
    const month = new Date(record.date).toLocaleString("en-US", { month: "short" });
    if (!acc[month]) acc[month] = { month, present: 0, total: 0 };
    acc[month].total++;
    if (record.status === "present") acc[month].present++;
    return acc;
  }, {});
  const monthlyArray = Object.values(monthlyData).slice(-6);

  const recentRecords = attendanceRecords.slice(0, 10);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-surface flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-surface">
      <PageHeader title="Attendance" subtitle={`Track ${students[0]?.name || "student"}'s attendance`} />

      <div className="px-4 pb-8 space-y-6">
        {/* Overview card */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-card rounded-2xl p-6 shadow-card">
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-semibold font-display">Overall Attendance</h3>
            <Badge variant="secondary" className="rounded-full">
              <Calendar className="w-3 h-3 mr-1" />
              {totalDays} days
            </Badge>
          </div>

          {totalDays === 0 ? (
            <p className="text-center text-muted-foreground py-4">No attendance records yet</p>
          ) : (
            <div className="flex items-center justify-center gap-8">
              <ProgressRing progress={percentage} size={160} strokeWidth={16} gradientId="attendance-gradient">
                <div className="text-center">
                  <p className="text-4xl font-bold font-display">{percentage}%</p>
                  <p className="text-xs text-muted-foreground">Attendance</p>
                </div>
              </ProgressRing>

              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-success/10 flex items-center justify-center">
                    <CheckCircle2 className="w-5 h-5 text-success" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{presentDays}</p>
                    <p className="text-xs text-muted-foreground">Present</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-destructive/10 flex items-center justify-center">
                    <XCircle className="w-5 h-5 text-destructive" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{absentDays}</p>
                    <p className="text-xs text-muted-foreground">Absent</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-warning/10 flex items-center justify-center">
                    <Clock className="w-5 h-5 text-warning" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{lateDays}</p>
                    <p className="text-xs text-muted-foreground">Late</p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </motion.div>

        {/* Monthly breakdown */}
        {monthlyArray.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="bg-card rounded-2xl p-6 shadow-card">
            <h3 className="font-semibold font-display mb-4">Monthly Breakdown</h3>
            <div className="space-y-4">
              {monthlyArray.map((month: any, index: number) => {
                const pct = Math.round((month.present / month.total) * 100);
                return (
                  <motion.div key={month.month} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 + index * 0.05 }} className="flex items-center gap-4">
                    <div className="w-12 text-sm font-medium">{month.month}</div>
                    <div className="flex-1 h-3 rounded-full bg-muted overflow-hidden">
                      <motion.div initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ delay: 0.3 + index * 0.05, duration: 0.5 }} className="h-full rounded-full bg-gradient-primary" />
                    </div>
                    <div className="w-16 text-right"><span className="text-sm font-semibold">{pct}%</span></div>
                  </motion.div>
                );
              })}
            </div>
          </motion.div>
        )}

        {/* Recent records */}
        {recentRecords.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="bg-card rounded-2xl p-6 shadow-card">
            <h3 className="font-semibold font-display mb-4">Recent Records</h3>
            <div className="space-y-3">
              {recentRecords.map((record: any, index: number) => {
                const date = new Date(record.date);
                const StatusIcon = record.status === "present" ? CheckCircle2 : record.status === "absent" ? XCircle : Clock;
                return (
                  <motion.div key={record.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 + index * 0.05 }} className="flex items-center justify-between p-3 rounded-xl bg-muted/50">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-background flex items-center justify-center">
                        <CalendarDays className="w-5 h-5 text-muted-foreground" />
                      </div>
                      <div>
                        <p className="font-medium">{date.toLocaleDateString("en-US", { weekday: "long" })}</p>
                        <p className="text-xs text-muted-foreground">{date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</p>
                      </div>
                    </div>
                    <Badge className={`rounded-full capitalize ${getAttendanceStatusColor(record.status)}`}>
                      <StatusIcon className="w-3 h-3 mr-1" />{record.status}
                    </Badge>
                  </motion.div>
                );
              })}
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
