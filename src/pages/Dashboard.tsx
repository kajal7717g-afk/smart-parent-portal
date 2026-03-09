import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { StatCard } from "@/components/ui/stat-card";
import { ProgressRing } from "@/components/ui/progress-ring";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { CalendarDays, BarChart3, Sparkles, Bell, ChevronRight, TrendingUp, BookOpen, Loader2, Settings, LogOut } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";

export default function Dashboard() {
  const { profile, user } = useAuth();
  const navigate = useNavigate();

  const { data: students = [], isLoading: studentsLoading } = useQuery({
    queryKey: ["parent-students", profile?.id],
    enabled: !!profile?.id,
    queryFn: async () => {
      const { data } = await supabase.from("students").select("id, name, class, section, roll_number").eq("parent_id", profile!.id);
      return data ?? [];
    },
  });

  const student = students[0];

  const { data: attendanceStats } = useQuery({
    queryKey: ["dashboard-attendance", student?.id],
    enabled: !!student?.id,
    queryFn: async () => {
      const { data } = await supabase.from("attendance").select("status").eq("student_id", student.id);
      const records = data ?? [];
      const total = records.length;
      const present = records.filter((r: any) => r.status === "present").length;
      return { total, present, pct: total > 0 ? Math.round((present / total) * 100) : 0 };
    },
  });

  const { data: marksStats } = useQuery({
    queryKey: ["dashboard-marks", student?.id],
    enabled: !!student?.id,
    queryFn: async () => {
      const { data } = await supabase.from("marks").select("marks_obtained, total_marks").eq("student_id", student.id);
      const records = data ?? [];
      if (records.length === 0) return { avg: 0, grade: "-" };
      const totalObtained = records.reduce((s: number, r: any) => s + r.marks_obtained, 0);
      const totalMax = records.reduce((s: number, r: any) => s + r.total_marks, 0);
      const avg = Math.round((totalObtained / totalMax) * 100);
      const grade = avg >= 90 ? "A+" : avg >= 80 ? "A" : avg >= 70 ? "B+" : avg >= 60 ? "B" : avg >= 50 ? "C" : "D";
      return { avg, grade };
    },
  });

  const { data: pendingLeaves } = useQuery({
    queryKey: ["dashboard-leaves", student?.id],
    enabled: !!student?.id,
    queryFn: async () => {
      const { count } = await supabase.from("leave_applications").select("id", { count: "exact" }).eq("student_id", student.id).eq("status", "pending");
      return count ?? 0;
    },
  });

  const { data: unreadCount } = useQuery({
    queryKey: ["dashboard-notifs", profile?.id],
    enabled: !!profile?.id,
    queryFn: async () => {
      const { count } = await supabase.from("notifications").select("id", { count: "exact" }).eq("parent_id", profile!.id).eq("is_read", false);
      return count ?? 0;
    },
  });

  const { data: recentHomework = [] } = useQuery({
    queryKey: ["dashboard-homework", student?.class],
    enabled: !!student?.class,
    queryFn: async () => {
      const { data } = await supabase.from("homework").select("*, subjects(name)").eq("class", student.class).order("due_date").limit(3);
      return data ?? [];
    },
  });

  const { data: announcements = [] } = useQuery({
    queryKey: ["dashboard-announcements"],
    queryFn: async () => {
      const { data } = await supabase.from("announcements").select("*").order("created_at", { ascending: false }).limit(2);
      return data ?? [];
    },
  });

  if (studentsLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  const initials = profile?.full_name?.split(" ").map((n: string) => n[0]).join("").toUpperCase() || "P";

  return (
    <div className="min-h-screen">
      {/* Header */}
      <motion.header
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden bg-gradient-hero px-4 pt-6 pb-20"
      >
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-20 -right-20 w-64 h-64 rounded-full bg-white/5 blur-3xl" />
          <div className="absolute bottom-0 left-10 w-32 h-32 rounded-full bg-white/5 blur-2xl" />
        </div>

        <div className="relative z-10">
          <div className="flex items-center justify-between mb-6">
            <div>
              <p className="text-white/80 text-sm">Welcome back,</p>
              <h1 className="text-xl font-bold text-white font-display">{profile?.full_name || "Parent"}</h1>
            </div>
            <div className="flex items-center gap-3">
              <Link to="/notifications">
                <div className="relative w-10 h-10 rounded-full bg-white/10 flex items-center justify-center">
                  <Bell className="w-5 h-5 text-white" />
                  {(unreadCount ?? 0) > 0 && (
                    <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-destructive text-white text-xs flex items-center justify-center font-bold">
                      {unreadCount}
                    </span>
                  )}
                </div>
              </Link>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Avatar className="w-10 h-10 border-2 border-white/20 cursor-pointer hover:opacity-80 transition-opacity">
                    <AvatarFallback className="bg-white/20 text-white text-sm font-bold">{initials}</AvatarFallback>
                  </Avatar>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <div className="px-3 py-2">
                    <p className="font-medium text-sm">{profile?.full_name}</p>
                    <p className="text-xs text-muted-foreground truncate">{profile?.email}</p>
                  </div>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => navigate("/settings")}>
                    <Settings className="w-4 h-4 mr-2" /> Settings
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem className="text-destructive" onClick={async () => { await supabase.auth.signOut(); navigate("/auth"); }}>
                    <LogOut className="w-4 h-4 mr-2" /> Sign Out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>

          {/* Student card */}
          {student ? (
            <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 border border-white/20">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center">
                  <span className="text-white font-bold text-lg">{student.name.charAt(0)}</span>
                </div>
                <div>
                  <h2 className="text-white font-semibold">{student.name}</h2>
                  <p className="text-white/70 text-sm">Class {student.class}{student.section ? ` - ${student.section}` : ""} • Roll #{student.roll_number}</p>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 border border-white/20 text-white/80 text-sm text-center">
              No student linked yet. Contact admin.
            </div>
          )}
        </div>
      </motion.header>

      {/* Content */}
      <div className="px-4 -mt-12 pb-8 space-y-4">
        {/* Stats */}
        <div className="grid grid-cols-2 gap-3">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
            <Link to="/attendance">
              <StatCard
                title="Attendance"
                value={`${attendanceStats?.pct ?? 0}%`}
                subtitle={`${attendanceStats?.present ?? 0} of ${attendanceStats?.total ?? 0} days`}
                icon={CalendarDays}
                variant="primary"
              />
            </Link>
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
            <Link to="/performance">
              <StatCard
                title="Performance"
                value={marksStats?.grade ?? "-"}
                subtitle={`${marksStats?.avg ?? 0}% average`}
                icon={BarChart3}
                variant="success"
              />
            </Link>
          </motion.div>
        </div>

        {/* Attendance ring */}
        {attendanceStats && attendanceStats.total > 0 && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="bg-card rounded-2xl p-5 shadow-card">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold font-display">Attendance Overview</h3>
              <Link to="/attendance" className="text-primary text-sm flex items-center gap-1">View all <ChevronRight className="w-4 h-4" /></Link>
            </div>
            <div className="flex items-center justify-center">
              <ProgressRing progress={attendanceStats.pct} size={120} strokeWidth={12} gradientId="dash-attendance">
                <div className="text-center">
                  <p className="text-2xl font-bold">{attendanceStats.pct}%</p>
                  <p className="text-xs text-muted-foreground">Present</p>
                </div>
              </ProgressRing>
            </div>
          </motion.div>
        )}

        {/* Announcements */}
        {announcements.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }} className="space-y-3">
            <h3 className="font-semibold font-display">Announcements</h3>
            {announcements.map((ann: any) => (
              <div key={ann.id} className={`bg-card rounded-xl p-4 shadow-card border-l-4 ${ann.is_urgent ? "border-l-warning" : "border-l-primary"}`}>
                <div className="flex items-center gap-2 mb-1">
                  {ann.is_urgent && <span className="text-xs bg-warning/10 text-warning px-2 py-0.5 rounded-full">Urgent</span>}
                  <h4 className="font-medium text-sm">{ann.title}</h4>
                </div>
                <p className="text-xs text-muted-foreground">{ann.message}</p>
              </div>
            ))}
          </motion.div>
        )}

        {/* Recent Homework */}
        {recentHomework.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="bg-card rounded-2xl p-5 shadow-card">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold font-display flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-primary" />
                Recent Homework
              </h3>
              <Link to="/homework" className="text-primary text-sm flex items-center gap-1">View all <ChevronRight className="w-4 h-4" /></Link>
            </div>
            <div className="space-y-3">
              {recentHomework.map((hw: any) => (
                <div key={hw.id} className="flex items-center justify-between p-3 rounded-xl bg-muted/50">
                  <div>
                    <p className="font-medium text-sm">{hw.title}</p>
                    <p className="text-xs text-muted-foreground">{hw.subjects?.name}</p>
                  </div>
                  <span className="text-xs text-muted-foreground">Due {new Date(hw.due_date).toLocaleDateString("en-IN")}</span>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {/* Quick actions */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }} className="grid grid-cols-2 gap-3">
          <Link to="/leave-application">
            <div className="bg-card rounded-xl p-4 shadow-card flex items-center gap-3 hover:shadow-medium transition-all">
              <div className="w-10 h-10 rounded-xl bg-warning/10 flex items-center justify-center">
                <CalendarDays className="w-5 h-5 text-warning" />
              </div>
              <div>
                <p className="font-medium text-sm">Leave</p>
                {(pendingLeaves ?? 0) > 0 && <p className="text-xs text-muted-foreground">{pendingLeaves} pending</p>}
              </div>
            </div>
          </Link>
          <Link to="/notifications">
            <div className="bg-card rounded-xl p-4 shadow-card flex items-center gap-3 hover:shadow-medium transition-all">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                <Bell className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="font-medium text-sm">Notifications</p>
                {(unreadCount ?? 0) > 0 && <p className="text-xs text-muted-foreground">{unreadCount} unread</p>}
              </div>
            </div>
          </Link>
        </motion.div>
      </div>
    </div>
  );
}
