import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Plus, GraduationCap, Loader2, Search, Pencil, Trash2 } from "lucide-react";

const CLASSES = ["1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th", "9th", "10th", "11th", "12th"];
const SECTIONS = ["A", "B", "C", "D"];
const GENDERS = ["Male", "Female", "Other"];
const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

const emptyForm = {
    name: "", class: "", section: "", roll_number: "", parent_id: "",
    date_of_birth: "", gender: "", blood_group: "", address: "", emergency_contact: "",
};

export default function ManageStudents() {
    const qc = useQueryClient();
    const [open, setOpen] = useState(false);
    const [search, setSearch] = useState("");
    const [form, setForm] = useState(emptyForm);
    const [editId, setEditId] = useState<string | null>(null);
    const [isSaving, setIsSaving] = useState(false);

    const { data: students = [], isLoading } = useQuery({
        queryKey: ["admin-students"],
        queryFn: async () => {
            const { data } = await supabase
                .from("students")
                .select("*, profiles!students_parent_id_fkey(id, full_name, email)")
                .order("created_at", { ascending: false });
            return data ?? [];
        },
    });

    const { data: parents = [] } = useQuery({
        queryKey: ["admin-parents-list"],
        queryFn: async () => {
            const { data } = await supabase.from("profiles").select("id, full_name, email").eq("role", "parent").order("full_name");
            return data ?? [];
        },
    });

    const filtered = students.filter((s: any) =>
        s.name.toLowerCase().includes(search.toLowerCase()) ||
        s.class.toLowerCase().includes(search.toLowerCase()) ||
        s.roll_number.toLowerCase().includes(search.toLowerCase())
    );

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!form.name || !form.class || !form.roll_number || !form.parent_id) {
            toast.error("Please fill all required fields");
            return;
        }
        setIsSaving(true);
        try {
            const payload = {
                name: form.name,
                class: form.class,
                section: form.section || null,
                roll_number: form.roll_number,
                parent_id: form.parent_id,
                date_of_birth: form.date_of_birth || null,
                gender: form.gender || null,
                blood_group: form.blood_group || null,
                address: form.address || null,
                emergency_contact: form.emergency_contact || null,
            };

            if (editId) {
                const { error } = await supabase.from("students").update(payload).eq("id", editId);
                if (error) throw error;
                toast.success("Student updated successfully");
            } else {
                const { error } = await supabase.from("students").insert(payload);
                if (error) throw error;
                toast.success("Student added successfully");
            }

            setForm(emptyForm);
            setEditId(null);
            setOpen(false);
            qc.invalidateQueries({ queryKey: ["admin-students"] });
        } catch (err: any) {
            toast.error(err.message || "Failed to save student");
        } finally {
            setIsSaving(false);
        }
    };

    const handleEdit = (student: any) => {
        setForm({
            name: student.name,
            class: student.class,
            section: student.section ?? "",
            roll_number: student.roll_number,
            parent_id: student.parent_id,
            date_of_birth: student.date_of_birth ?? "",
            gender: student.gender ?? "",
            blood_group: student.blood_group ?? "",
            address: student.address ?? "",
            emergency_contact: student.emergency_contact ?? "",
        });
        setEditId(student.id);
        setOpen(true);
    };

    const handleDelete = async (id: string, name: string) => {
        if (!confirm(`Delete student "${name}"? This will also delete all their attendance, marks, and records.`)) return;
        const { error } = await supabase.from("students").delete().eq("id", id);
        if (error) toast.error(error.message);
        else {
            toast.success("Student deleted");
            qc.invalidateQueries({ queryKey: ["admin-students"] });
        }
    };

    return (
        <div>
            <div className="flex items-center justify-between mb-8">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Manage Students</h1>
                    <p className="text-gray-500 mt-1">{students.length} students enrolled</p>
                </div>
                <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) { setForm(emptyForm); setEditId(null); } }}>
                    <DialogTrigger asChild>
                        <Button className="bg-violet-600 hover:bg-violet-700 text-white gap-2">
                            <Plus className="w-4 h-4" /> Add Student
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
                        <DialogHeader>
                            <DialogTitle>{editId ? "Edit Student" : "Add New Student"}</DialogTitle>
                        </DialogHeader>
                        <form onSubmit={handleSave} className="space-y-4 mt-2">
                            <div className="grid grid-cols-2 gap-4">
                                <div className="col-span-2 space-y-2">
                                    <Label>Student Name *</Label>
                                    <Input placeholder="Full name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                                </div>
                                <div className="space-y-2">
                                    <Label>Class *</Label>
                                    <Select value={form.class} onValueChange={(v) => setForm({ ...form, class: v })}>
                                        <SelectTrigger><SelectValue placeholder="Select class" /></SelectTrigger>
                                        <SelectContent>{CLASSES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <Label>Section</Label>
                                    <Select value={form.section} onValueChange={(v) => setForm({ ...form, section: v })}>
                                        <SelectTrigger><SelectValue placeholder="Select section" /></SelectTrigger>
                                        <SelectContent>{SECTIONS.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <Label>Roll Number *</Label>
                                    <Input placeholder="e.g. 42" value={form.roll_number} onChange={(e) => setForm({ ...form, roll_number: e.target.value })} />
                                </div>
                                <div className="space-y-2">
                                    <Label>Date of Birth</Label>
                                    <Input type="date" value={form.date_of_birth} onChange={(e) => setForm({ ...form, date_of_birth: e.target.value })} />
                                </div>
                                <div className="space-y-2">
                                    <Label>Gender</Label>
                                    <Select value={form.gender} onValueChange={(v) => setForm({ ...form, gender: v })}>
                                        <SelectTrigger><SelectValue placeholder="Select gender" /></SelectTrigger>
                                        <SelectContent>{GENDERS.map(g => <SelectItem key={g} value={g}>{g}</SelectItem>)}</SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <Label>Blood Group</Label>
                                    <Select value={form.blood_group} onValueChange={(v) => setForm({ ...form, blood_group: v })}>
                                        <SelectTrigger><SelectValue placeholder="Select blood group" /></SelectTrigger>
                                        <SelectContent>{BLOOD_GROUPS.map(b => <SelectItem key={b} value={b}>{b}</SelectItem>)}</SelectContent>
                                    </Select>
                                </div>
                                <div className="col-span-2 space-y-2">
                                    <Label>Parent Account *</Label>
                                    <Select value={form.parent_id} onValueChange={(v) => setForm({ ...form, parent_id: v })}>
                                        <SelectTrigger><SelectValue placeholder="Select parent" /></SelectTrigger>
                                        <SelectContent>
                                            {parents.map((p: any) => (
                                                <SelectItem key={p.id} value={p.id}>{p.full_name} ({p.email})</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="col-span-2 space-y-2">
                                    <Label>Address</Label>
                                    <Input placeholder="Home address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
                                </div>
                                <div className="col-span-2 space-y-2">
                                    <Label>Emergency Contact</Label>
                                    <Input placeholder="Emergency phone number" value={form.emergency_contact} onChange={(e) => setForm({ ...form, emergency_contact: e.target.value })} />
                                </div>
                            </div>
                            <Button type="submit" disabled={isSaving} className="w-full bg-violet-600 hover:bg-violet-700 text-white">
                                {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : editId ? "Update Student" : "Add Student"}
                            </Button>
                        </form>
                    </DialogContent>
                </Dialog>
            </div>

            <div className="relative mb-6">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input className="pl-10" placeholder="Search by name, class, or roll number..." value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <table className="w-full">
                    <thead className="bg-gray-50 border-b border-gray-100">
                        <tr>
                            <th className="text-left px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Student</th>
                            <th className="text-left px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Class</th>
                            <th className="text-left px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Parent</th>
                            <th className="text-left px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Details</th>
                            <th className="text-right px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                        {isLoading && <tr><td colSpan={5} className="text-center py-12"><Loader2 className="w-6 h-6 animate-spin mx-auto text-gray-400" /></td></tr>}
                        {!isLoading && filtered.length === 0 && (
                            <tr><td colSpan={5} className="text-center py-12 text-gray-400">
                                <GraduationCap className="w-12 h-12 mx-auto mb-2 opacity-30" />
                                <p>No students found</p>
                            </td></tr>
                        )}
                        {filtered.map((student: any) => (
                            <tr key={student.id} className="hover:bg-gray-50 transition-colors">
                                <td className="px-6 py-4">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center">
                                            <span className="text-sm font-bold text-indigo-600">{student.name.charAt(0)}</span>
                                        </div>
                                        <div>
                                            <p className="font-medium text-gray-900">{student.name}</p>
                                            <p className="text-xs text-gray-500">Roll #{student.roll_number}</p>
                                        </div>
                                    </div>
                                </td>
                                <td className="px-6 py-4">
                                    <span className="text-sm font-medium text-gray-900">Class {student.class}</span>
                                    {student.section && <span className="text-sm text-gray-500"> - {student.section}</span>}
                                </td>
                                <td className="px-6 py-4">
                                    <p className="text-sm text-gray-900">{student.profiles?.full_name}</p>
                                    <p className="text-xs text-gray-500">{student.profiles?.email}</p>
                                </td>
                                <td className="px-6 py-4">
                                    <div className="flex flex-wrap gap-1">
                                        {student.gender && <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">{student.gender}</span>}
                                        {student.blood_group && <span className="text-xs bg-red-50 text-red-600 px-2 py-0.5 rounded-full">{student.blood_group}</span>}
                                    </div>
                                </td>
                                <td className="px-6 py-4">
                                    <div className="flex items-center justify-end gap-2">
                                        <Button variant="ghost" size="sm" onClick={() => handleEdit(student)} className="text-gray-500 hover:text-violet-600">
                                            <Pencil className="w-4 h-4" />
                                        </Button>
                                        <Button variant="ghost" size="sm" onClick={() => handleDelete(student.id, student.name)} className="text-gray-500 hover:text-red-600">
                                            <Trash2 className="w-4 h-4" />
                                        </Button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
