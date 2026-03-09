import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { BarChart3, Save, Loader2 } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

const CLASSES = ["1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th", "9th", "10th", "11th", "12th"];
const EXAM_TYPES = ["Unit Test 1", "Unit Test 2", "Mid Term", "Final Exam", "Assignment", "Project"];
const SEMESTERS = ["Semester 1", "Semester 2", "Annual"];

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

export default function AdminMarks() {
    const { profile } = useAuth();
    const qc = useQueryClient();
    const [selectedClass, setSelectedClass] = useState("");
    const [selectedSubject, setSelectedSubject] = useState("");
    const [examType, setExamType] = useState("");
    const [semester, setSemester] = useState("");
    const [examDate, setExamDate] = useState(new Date().toISOString().split("T")[0]);
    const [totalMarks, setTotalMarks] = useState("100");
    const [marks, setMarks] = useState<Record<string, string>>({});
    const [isSaving, setIsSaving] = useState(false);

    const { data: subjects = [] } = useQuery({
        queryKey: ["subjects-for-class", selectedClass],
        enabled: !!selectedClass,
        queryFn: async () => {
            const { data } = await supabase.from("subjects").select("*").eq("class", selectedClass).order("name");
            return data ?? [];
        },
    });

    const { data: students = [], isLoading } = useQuery({
        queryKey: ["marks-students", selectedClass],
        enabled: !!selectedClass,
        queryFn: async () => {
            const { data } = await supabase
                .from("students")
                .select("id, name, roll_number")
                .eq("class", selectedClass)
                .order("roll_number");
            return data ?? [];
        },
    });

    const handleSave = async () => {
        if (!selectedClass || !selectedSubject || !examType || !semester || !examDate || !totalMarks) {
            toast.error("Please fill all required fields");
            return;
        }
        const total = parseFloat(totalMarks);
        const entries = Object.entries(marks).filter(([, v]) => v !== "");
        if (entries.length === 0) {
            toast.error("Please enter marks for at least one student");
            return;
        }
        setIsSaving(true);
        try {
            const records = entries.map(([student_id, obtained]) => ({
                student_id,
                subject_id: selectedSubject,
                exam_type: examType,
                marks_obtained: parseFloat(obtained),
                total_marks: total,
                semester,
                exam_date: examDate,
                entered_by: profile?.id,
            }));

            const { error } = await supabase.from("marks").insert(records);
            if (error) throw error;
            toast.success(`Marks saved for ${records.length} students`);
            setMarks({});
        } catch (err: any) {
            toast.error(err.message || "Failed to save marks");
        } finally {
            setIsSaving(false);
        }
    };

    const total = parseFloat(totalMarks) || 100;

    return (
        <div>
            <div className="mb-8">
                <h1 className="text-2xl font-bold text-gray-900">Marks Entry</h1>
                <p className="text-gray-500 mt-1">Enter exam marks for students</p>
            </div>

            <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 mb-6">
                <div className="grid grid-cols-3 gap-4">
                    <div className="space-y-2">
                        <Label>Class *</Label>
                        <Select value={selectedClass} onValueChange={(v) => { setSelectedClass(v); setSelectedSubject(""); setMarks({}); }}>
                            <SelectTrigger><SelectValue placeholder="Select class" /></SelectTrigger>
                            <SelectContent>{CLASSES.map(c => <SelectItem key={c} value={c}>Class {c}</SelectItem>)}</SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-2">
                        <Label>Subject *</Label>
                        <Select value={selectedSubject} onValueChange={setSelectedSubject} disabled={!selectedClass}>
                            <SelectTrigger><SelectValue placeholder="Select subject" /></SelectTrigger>
                            <SelectContent>{subjects.map((s: any) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-2">
                        <Label>Exam Type *</Label>
                        <Select value={examType} onValueChange={setExamType}>
                            <SelectTrigger><SelectValue placeholder="Select exam type" /></SelectTrigger>
                            <SelectContent>{EXAM_TYPES.map(e => <SelectItem key={e} value={e}>{e}</SelectItem>)}</SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-2">
                        <Label>Semester *</Label>
                        <Select value={semester} onValueChange={setSemester}>
                            <SelectTrigger><SelectValue placeholder="Select semester" /></SelectTrigger>
                            <SelectContent>{SEMESTERS.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-2">
                        <Label>Exam Date *</Label>
                        <Input type="date" value={examDate} onChange={(e) => setExamDate(e.target.value)} />
                    </div>
                    <div className="space-y-2">
                        <Label>Total Marks *</Label>
                        <Input type="number" value={totalMarks} onChange={(e) => setTotalMarks(e.target.value)} placeholder="100" />
                    </div>
                </div>
            </div>

            {!selectedClass && (
                <div className="text-center py-16 text-gray-400">
                    <BarChart3 className="w-16 h-16 mx-auto mb-3 opacity-30" />
                    <p className="text-lg">Select a class to enter marks</p>
                </div>
            )}

            {selectedClass && isLoading && <div className="text-center py-16"><Loader2 className="w-8 h-8 animate-spin mx-auto text-gray-400" /></div>}

            {students.length > 0 && (
                <>
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden mb-6">
                        <div className="px-6 py-4 bg-gray-50 border-b border-gray-100 grid grid-cols-4 gap-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                            <span>#</span><span>Student</span><span>Marks Obtained</span><span>Grade</span>
                        </div>
                        <div className="divide-y divide-gray-50">
                            {students.map((student: any, index: number) => {
                                const obtained = marks[student.id] || "";
                                const grade = obtained ? getGrade(parseFloat(obtained), total) : "-";
                                const pct = obtained ? Math.round((parseFloat(obtained) / total) * 100) : 0;
                                return (
                                    <div key={student.id} className="grid grid-cols-4 gap-4 items-center px-6 py-4 hover:bg-gray-50">
                                        <span className="text-sm text-gray-400">{index + 1}</span>
                                        <div>
                                            <p className="font-medium text-gray-900">{student.name}</p>
                                            <p className="text-xs text-gray-500">Roll #{student.roll_number}</p>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <Input
                                                type="number"
                                                min="0"
                                                max={totalMarks}
                                                placeholder={`0 - ${totalMarks}`}
                                                value={obtained}
                                                onChange={(e) => setMarks({ ...marks, [student.id]: e.target.value })}
                                                className="w-28"
                                            />
                                            <span className="text-sm text-gray-400">/ {totalMarks}</span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <span className={`text-sm font-bold px-2 py-1 rounded-lg ${grade === "A+" || grade === "A" ? "bg-emerald-50 text-emerald-700" :
                                                    grade === "B+" || grade === "B" ? "bg-blue-50 text-blue-700" :
                                                        grade === "C" ? "bg-amber-50 text-amber-700" :
                                                            grade === "F" ? "bg-red-50 text-red-700" : "bg-gray-50 text-gray-600"
                                                }`}>{grade}</span>
                                            {obtained && <span className="text-xs text-gray-400">{pct}%</span>}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    <div className="flex justify-end">
                        <Button onClick={handleSave} disabled={isSaving} className="bg-violet-600 hover:bg-violet-700 text-white gap-2 px-8">
                            {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                            Save Marks
                        </Button>
                    </div>
                </>
            )}
        </div>
    );
}
