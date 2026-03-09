import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Plus, BookMarked, Loader2, Pencil, Trash2 } from "lucide-react";

const emptyForm = { name: "", code: "", teacher_name: "", class: "" };

export default function AdminSubjects() {
    const qc = useQueryClient();
    const [open, setOpen] = useState(false);
    const [form, setForm] = useState(emptyForm);
    const [editId, setEditId] = useState<string | null>(null);
    const [isSaving, setIsSaving] = useState(false);

    const { data: subjects = [], isLoading } = useQuery({
        queryKey: ["admin-subjects"],
        queryFn: async () => {
            const { data } = await supabase.from("subjects").select("*").order("class").order("name");
            return data ?? [];
        },
    });

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!form.name || !form.code) { toast.error("Name and code are required"); return; }
        setIsSaving(true);
        try {
            if (editId) {
                const { error } = await supabase.from("subjects").update(form).eq("id", editId);
                if (error) throw error;
                toast.success("Subject updated");
            } else {
                const { error } = await supabase.from("subjects").insert(form);
                if (error) throw error;
                toast.success("Subject added");
            }
            setForm(emptyForm); setEditId(null); setOpen(false);
            qc.invalidateQueries({ queryKey: ["admin-subjects"] });
        } catch (err: any) {
            toast.error(err.message);
        } finally {
            setIsSaving(false);
        }
    };

    const handleDelete = async (id: string, name: string) => {
        if (!confirm(`Delete subject "${name}"?`)) return;
        const { error } = await supabase.from("subjects").delete().eq("id", id);
        if (error) toast.error(error.message);
        else { toast.success("Subject deleted"); qc.invalidateQueries({ queryKey: ["admin-subjects"] }); }
    };

    // Group by class
    const grouped = subjects.reduce((acc: any, s: any) => {
        const key = s.class || "General";
        if (!acc[key]) acc[key] = [];
        acc[key].push(s);
        return acc;
    }, {});

    return (
        <div>
            <div className="flex items-center justify-between mb-8">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Subjects</h1>
                    <p className="text-gray-500 mt-1">{subjects.length} subjects configured</p>
                </div>
                <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) { setForm(emptyForm); setEditId(null); } }}>
                    <DialogTrigger asChild>
                        <Button className="bg-violet-600 hover:bg-violet-700 text-white gap-2"><Plus className="w-4 h-4" /> Add Subject</Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-md">
                        <DialogHeader><DialogTitle>{editId ? "Edit Subject" : "Add Subject"}</DialogTitle></DialogHeader>
                        <form onSubmit={handleSave} className="space-y-4 mt-2">
                            <div className="space-y-2"><Label>Subject Name *</Label><Input placeholder="e.g. Mathematics" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
                            <div className="space-y-2"><Label>Subject Code *</Label><Input placeholder="e.g. MATH101" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} /></div>
                            <div className="space-y-2"><Label>Teacher Name</Label><Input placeholder="e.g. Mr. Sharma" value={form.teacher_name} onChange={(e) => setForm({ ...form, teacher_name: e.target.value })} /></div>
                            <div className="space-y-2"><Label>Class</Label><Input placeholder="e.g. 10th" value={form.class} onChange={(e) => setForm({ ...form, class: e.target.value })} /></div>
                            <Button type="submit" disabled={isSaving} className="w-full bg-violet-600 hover:bg-violet-700 text-white">
                                {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : editId ? "Update" : "Add Subject"}
                            </Button>
                        </form>
                    </DialogContent>
                </Dialog>
            </div>

            {isLoading && <div className="text-center py-16"><Loader2 className="w-8 h-8 animate-spin mx-auto text-gray-400" /></div>}

            {Object.entries(grouped).map(([cls, subs]: any) => (
                <div key={cls} className="mb-6">
                    <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">Class {cls}</h2>
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                        <div className="divide-y divide-gray-50">
                            {subs.map((subject: any) => (
                                <div key={subject.id} className="flex items-center justify-between px-6 py-4 hover:bg-gray-50">
                                    <div className="flex items-center gap-4">
                                        <div className="w-10 h-10 rounded-xl bg-violet-50 flex items-center justify-center">
                                            <BookMarked className="w-5 h-5 text-violet-600" />
                                        </div>
                                        <div>
                                            <p className="font-medium text-gray-900">{subject.name}</p>
                                            <p className="text-xs text-gray-500">{subject.code}{subject.teacher_name ? ` • ${subject.teacher_name}` : ""}</p>
                                        </div>
                                    </div>
                                    <div className="flex gap-2">
                                        <Button variant="ghost" size="sm" onClick={() => { setForm({ name: subject.name, code: subject.code, teacher_name: subject.teacher_name ?? "", class: subject.class ?? "" }); setEditId(subject.id); setOpen(true); }} className="text-gray-500 hover:text-violet-600"><Pencil className="w-4 h-4" /></Button>
                                        <Button variant="ghost" size="sm" onClick={() => handleDelete(subject.id, subject.name)} className="text-gray-500 hover:text-red-600"><Trash2 className="w-4 h-4" /></Button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            ))}
        </div>
    );
}
