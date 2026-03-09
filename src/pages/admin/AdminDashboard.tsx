import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Users, GraduationCap, CalendarDays, FileText, Bell, TrendingUp } from "lucide-react";
import { motion } from "framer-motion";

export default function AdminDashboard() {
    const { data: stats } = useQuery({
        queryKey: ["admin-stats"],
        queryFn: async () => {
            const [parents, students, pendingLeaves, unreadNotifs, todayAttendance] = await Promise.all([
                supabase.from("profiles").select("id", { count: "exact" }).eq("role", "parent"),
                supabase.from("students").select("id", { count: "exact" }),
                supabase.from("leave_applications").select("id", { count: "exact" }).eq("status", "pending"),
                supabase.from("notifications").select("id", { count: "exact" }).eq("is_read", false),
                supabase.from("attendance").select("id", { count: "exact" }).eq("date", new Date().toISOString().split("T")[0]),
            ]);
            return {
                parents: parents.count ?? 0,
                students: students.count ?? 0,
                pendingLeaves: pendingLeaves.count ?? 0,
                unreadNotifs: unreadNotifs.count ?? 0,
                todayAttendance: todayAttendance.count ?? 0,
            };
        },
    });

    const { data: recentLeaves } = useQuery({
        queryKey: ["admin-recent-leaves"],
        queryFn: async () => {
            const { data } = await supabase
                .from("leave_applications")
                .select("*, students(name, class), profiles!leave_applications_parent_id_fkey(full_name)")
                .order("created_at", { ascending: false })
                .limit(5);
            return data ?? [];
        },
    });

    const { data: recentStudents } = useQuery({
        queryKey: ["admin-recent-students"],
        queryFn: async () => {
            const { data } = await supabase
                .from("students")
                .select("*, profiles!students_parent_id_fkey(full_name)")
                .order("created_at", { ascending: false })
                .limit(5);
            return data ?? [];
        },
    });

    const statCards = [
        { label: "Total Parents", value: stats?.parents ?? 0, icon: Users, color: "bg-violet-500", bg: "bg-violet-50" },
        { label: "Total Students", value: stats?.students ?? 0, icon: GraduationCap, color: "bg-indigo-500", bg: "bg-indigo-50" },
        { label: "Today's Attendance", value: stats?.todayAttendance ?? 0, icon: CalendarDays, color: "bg-emerald-500", bg: "bg-emerald-50" },
        { label: "Pending Leaves", value: stats?.pendingLeaves ?? 0, icon: FileText, color: "bg-amber-500", bg: "bg-amber-50" },
    ];

    return (
        <div>
            <div className="mb-8">
                <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>
                <p className="text-gray-500 mt-1">Welcome back! Here's what's happening today.</p>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-4 gap-6 mb-8">
                {statCards.map((card, i) => (
                    <motion.div
                        key={card.label}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.1 }}
                        className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100"
                    >
                        <div className={`w-12 h-12 rounded-xl ${card.bg} flex items-center justify-center mb-4`}>
                            <card.icon className={`w-6 h-6 text-${card.color.split("-")[1]}-600`} />
                        </div>
                        <p className="text-3xl font-bold text-gray-900">{card.value}</p>
                        <p className="text-sm text-gray-500 mt-1">{card.label}</p>
                    </motion.div>
                ))}
            </div>

            <div className="grid grid-cols-2 gap-6">
                {/* Recent Leave Requests */}
                <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="font-semibold text-gray-900 flex items-center gap-2">
                            <FileText className="w-5 h-5 text-amber-500" />
                            Recent Leave Requests
                        </h2>
                        <a href="/admin/leaves" className="text-sm text-violet-600 hover:underline">View all</a>
                    </div>
                    <div className="space-y-3">
                        {recentLeaves?.length === 0 && <p className="text-sm text-gray-400 text-center py-4">No leave requests</p>}
                        {recentLeaves?.map((leave: any) => (
                            <div key={leave.id} className="flex items-center justify-between p-3 rounded-xl bg-gray-50">
                                <div>
                                    <p className="text-sm font-medium text-gray-900">{leave.students?.name}</p>
                                    <p className="text-xs text-gray-500">{leave.profiles?.full_name} • {leave.start_date} to {leave.end_date}</p>
                                </div>
                                <span className={`text-xs px-2 py-1 rounded-full font-medium ${leave.status === "pending" ? "bg-amber-100 text-amber-700" :
                                        leave.status === "approved" ? "bg-emerald-100 text-emerald-700" :
                                            "bg-red-100 text-red-700"
                                    }`}>
                                    {leave.status}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Recently Added Students */}
                <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="font-semibold text-gray-900 flex items-center gap-2">
                            <GraduationCap className="w-5 h-5 text-indigo-500" />
                            Recent Students
                        </h2>
                        <a href="/admin/students" className="text-sm text-violet-600 hover:underline">View all</a>
                    </div>
                    <div className="space-y-3">
                        {recentStudents?.length === 0 && <p className="text-sm text-gray-400 text-center py-4">No students yet</p>}
                        {recentStudents?.map((student: any) => (
                            <div key={student.id} className="flex items-center gap-3 p-3 rounded-xl bg-gray-50">
                                <div className="w-9 h-9 rounded-full bg-indigo-100 flex items-center justify-center">
                                    <span className="text-sm font-bold text-indigo-600">{student.name.charAt(0)}</span>
                                </div>
                                <div>
                                    <p className="text-sm font-medium text-gray-900">{student.name}</p>
                                    <p className="text-xs text-gray-500">Class {student.class} {student.section} • Roll {student.roll_number}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}
