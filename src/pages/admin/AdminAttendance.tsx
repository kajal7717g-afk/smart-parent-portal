import { useState, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { CalendarDays, CheckCircle2, XCircle, Clock, Save, Loader2 } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

const CLASSES = ["1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th", "9th", "10th", "11th", "12th"];
const STATUS_OPTIONS = [
    { value: "present", label: "Present", icon: CheckCircle2, color: "text-emerald-600 bg-emerald-50" },
    { value: "absent", label: "Absent", icon: XCircle, color: "text-red-600 bg-red-50" },
    { value: "late", label: "Late", icon: Clock, color: "text-amber-600 bg-amber-50" },
    { value: "excused", label: "Excused", icon: CalendarDays, color: "text-blue-600 bg-blue-50" },
];

export default function AdminAttendance() {
    const { profile } = useAuth();
    const qc = useQueryClient();
    const [selectedClass, setSelectedClass] = useState("");
    const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split("T")[0]);
    const [attendance, setAttendance] = useState<Record<string, string>>({});
    const [isSaving, setIsSaving] = useState(false);

    const { data: students = [], isLoading } = useQuery({
        queryKey: ["attendance-students", selectedClass],
        enabled: !!selectedClass,
        queryFn: async () => {
            const { data } = await supabase
                .from("students")
                .select("id, name, roll_number, section")
                .eq("class", selectedClass)
                .order("roll_number");
            return data ?? [];
        },
    });

    // Load existing attendance for the selected date
    const { data: existingAttendance } = useQuery({
        queryKey: ["existing-attendance", selectedClass, selectedDate],
        enabled: !!selectedClass && !!selectedDate && students.length > 0,
        queryFn: async () => {
            const studentIds = students.map((s: any) => s.id);
            if (studentIds.length === 0) return [];
            const { data } = await supabase
                .from("attendance")
                .select("student_id, status")
                .in("student_id", studentIds)
                .eq("date", selectedDate);
            return data ?? [];
        },
    });

    // Sync existing attendance into state when data loads
    useEffect(() => {
        if (existingAttendance) {
            const map: Record<string, string> = {};
            existingAttendance.forEach((a: any) => { map[a.student_id] = a.status; });
            setAttendance(map);
        }
    }, [existingAttendance]);

    const handleMarkAll = (status: string) => {
        const map: Record<string, string> = {};
        students.forEach((s: any) => { map[s.id] = status; });
        setAttendance(map);
    };

    const handleSave = async () => {
        if (!selectedClass || !selectedDate) {
            toast.error("Please select class and date");
            return;
        }
        if (Object.keys(attendance).length === 0) {
            toast.error("Please mark attendance for at least one student");
            return;
        }
        setIsSaving(true);
        try {
            const records = Object.entries(attendance).map(([student_id, status]) => ({
                student_id,
                date: selectedDate,
                status,
                marked_by: profile?.id,
            }));

            const { error } = await supabase
                .from("attendance")
                .upsert(records, { onConflict: "student_id,date" });

            if (error) throw error;
            toast.success(`Attendance saved for ${records.length} students`);
            qc.invalidateQueries({ queryKey: ["existing-attendance"] });
        } catch (err: any) {
            toast.error(err.message || "Failed to save attendance");
        } finally {
            setIsSaving(false);
        }
    };

    const presentCount = Object.values(attendance).filter(s => s === "present").length;
    const absentCount = Object.values(attendance).filter(s => s === "absent").length;

    return (
        <div>
            <div className="mb-8">
                <h1 className="text-2xl font-bold text-gray-900">Attendance Entry</h1>
                <p className="text-gray-500 mt-1">Mark daily attendance for students</p>
            </div>

            {/* Filters */}
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 mb-6">
                <div className="grid grid-cols-3 gap-4">
                    <div className="space-y-2">
                        <Label>Select Class *</Label>
                        <Select value={selectedClass} onValueChange={setSelectedClass}>
                            <SelectTrigger><SelectValue placeholder="Choose class" /></SelectTrigger>
                            <SelectContent>{CLASSES.map(c => <SelectItem key={c} value={c}>Class {c}</SelectItem>)}</SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-2">
                        <Label>Date *</Label>
                        <Input type="date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} />
                    </div>
                    <div className="space-y-2">
                        <Label>Quick Mark All</Label>
                        <div className="flex gap-2">
                            <Button variant="outline" size="sm" onClick={() => handleMarkAll("present")} className="text-emerald-600 border-emerald-200 hover:bg-emerald-50">All Present</Button>
                            <Button variant="outline" size="sm" onClick={() => handleMarkAll("absent")} className="text-red-600 border-red-200 hover:bg-red-50">All Absent</Button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Stats */}
            {students.length > 0 && (
                <div className="grid grid-cols-4 gap-4 mb-6">
                    {[
                        { label: "Total", value: students.length, color: "bg-gray-50 text-gray-700" },
                        { label: "Present", value: presentCount, color: "bg-emerald-50 text-emerald-700" },
                        { label: "Absent", value: absentCount, color: "bg-red-50 text-red-700" },
                        { label: "Unmarked", value: students.length - Object.keys(attendance).length, color: "bg-amber-50 text-amber-700" },
                    ].map(stat => (
                        <div key={stat.label} className={`rounded-xl p-4 ${stat.color}`}>
                            <p className="text-2xl font-bold">{stat.value}</p>
                            <p className="text-sm">{stat.label}</p>
                        </div>
                    ))}
                </div>
            )}

            {/* Student List */}
            {!selectedClass && (
                <div className="text-center py-16 text-gray-400">
                    <CalendarDays className="w-16 h-16 mx-auto mb-3 opacity-30" />
                    <p className="text-lg">Select a class to mark attendance</p>
                </div>
            )}

            {selectedClass && isLoading && (
                <div className="text-center py-16"><Loader2 className="w-8 h-8 animate-spin mx-auto text-gray-400" /></div>
            )}

            {selectedClass && !isLoading && students.length === 0 && (
                <div className="text-center py-16 text-gray-400">
                    <p>No students found in Class {selectedClass}</p>
                </div>
            )}

            {students.length > 0 && (
                <>
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden mb-6">
                        <div className="divide-y divide-gray-50">
                            {students.map((student: any, index: number) => {
                                const currentStatus = attendance[student.id] || "";
                                return (
                                    <div key={student.id} className="flex items-center justify-between px-6 py-4 hover:bg-gray-50">
                                        <div className="flex items-center gap-4">
                                            <span className="text-sm font-medium text-gray-400 w-8">{index + 1}</span>
                                            <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center">
                                                <span className="text-sm font-bold text-indigo-600">{student.name.charAt(0)}</span>
                                            </div>
                                            <div>
                                                <p className="font-medium text-gray-900">{student.name}</p>
                                                <p className="text-xs text-gray-500">Roll #{student.roll_number}{student.section ? ` • Section ${student.section}` : ""}</p>
                                            </div>
                                        </div>
                                        <div className="flex gap-2">
                                            {STATUS_OPTIONS.map((opt) => (
                                                <button
                                                    key={opt.value}
                                                    onClick={() => setAttendance({ ...attendance, [student.id]: opt.value })}
                                                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all border ${currentStatus === opt.value
                                                        ? `${opt.color} border-current`
                                                        : "text-gray-400 border-gray-200 hover:border-gray-300"
                                                        }`}
                                                >
                                                    {opt.label}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    <div className="flex justify-end">
                        <Button onClick={handleSave} disabled={isSaving} className="bg-violet-600 hover:bg-violet-700 text-white gap-2 px-8">
                            {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                            Save Attendance
                        </Button>
                    </div>
                </>
            )}
        </div>
    );
}
