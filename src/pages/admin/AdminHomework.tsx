import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Plus, BookOpen, Loader2, Trash2, Calendar } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

const CLASSES = ["1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th", "9th", "10th", "11th", "12th"];

export default function AdminHomework() {
    const { profile } = useAuth();
    const qc = useQueryClient();
    const [open, setOpen] = useState(false);
    const [form, setForm] = useState({ subject_id: "", class: "", section: "", title: "", description: "", due_date: "" });
    const [isSaving, setIsSaving] = useState(false);

    const { data: subjects = [] } = useQuery({
        queryKey: ["all-subjects"],
        queryFn: async () => {
            const { data } = await supabase.from("subjects").select("*").order("name");
            return data ?? [];
        },
    });

    const { data: homework = [], isLoading } = useQuery({
        queryKey: ["admin-homework"],
        queryFn: async () => {
            const { data } = await supabase
                .from("homework")
                .select("*, subjects(name, code)")
                .order("created_at", { ascending: false });
            return data ?? [];
        },
    });

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!form.subject_id || !form.class || !form.title || !form.description || !form.due_date) {
            toast.error("Please fill all required fields");
            return;
        }
        setIsSaving(true);
        try {
            const { error } = await supabase.from("homework").insert({
                ...form,
                section: form.section || null,
                assigned_by: profile?.id,
            });
            if (error) throw error;
            toast.success("Homework assigned successfully");
            setForm({ subject_id: "", class: "", section: "", title: "", description: "", due_date: "" });
            setOpen(false);
            qc.invalidateQueries({ queryKey: ["admin-homework"] });
        } catch (err: any) {
            toast.error(err.message);
        } finally {
            setIsSaving(false);
        }
    };

    const handleDelete = async (id: string) => {
        if (!confirm("Delete this homework?")) return;
        const { error } = await supabase.from("homework").delete().eq("id", id);
        if (error) toast.error(error.message);
        else { toast.success("Homework deleted"); qc.invalidateQueries({ queryKey: ["admin-homework"] }); }
    };

    return (
        <div>
            <div className="flex items-center justify-between mb-8">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Homework & Assignments</h1>
                    <p className="text-gray-500 mt-1">{homework.length} assignments assigned</p>
                </div>
                <Dialog open={open} onOpenChange={setOpen}>
                    <DialogTrigger asChild>
                        <Button className="bg-violet-600 hover:bg-violet-700 text-white gap-2"><Plus className="w-4 h-4" /> Assign Homework</Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-lg">
                        <DialogHeader><DialogTitle>Assign Homework</DialogTitle></DialogHeader>
                        <form onSubmit={handleSave} className="space-y-4 mt-2">
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label>Class *</Label>
                                    <Select value={form.class} onValueChange={(v) => setForm({ ...form, class: v })}>
                                        <SelectTrigger><SelectValue placeholder="Select class" /></SelectTrigger>
                                        <SelectContent>{CLASSES.map(c => <SelectItem key={c} value={c}>Class {c}</SelectItem>)}</SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <Label>Subject *</Label>
                                    <Select value={form.subject_id} onValueChange={(v) => setForm({ ...form, subject_id: v })}>
                                        <SelectTrigger><SelectValue placeholder="Select subject" /></SelectTrigger>
                                        <SelectContent>{subjects.map((s: any) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent>
                                    </Select>
                                </div>
                            </div>
                            <div className="space-y-2"><Label>Title *</Label><Input placeholder="Homework title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
                            <div className="space-y-2"><Label>Description *</Label><Textarea placeholder="Detailed instructions..." value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} /></div>
                            <div className="space-y-2"><Label>Due Date *</Label><Input type="date" value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} /></div>
                            <Button type="submit" disabled={isSaving} className="w-full bg-violet-600 hover:bg-violet-700 text-white">
                                {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : "Assign Homework"}
                            </Button>
                        </form>
                    </DialogContent>
                </Dialog>
            </div>

            {isLoading && <div className="text-center py-16"><Loader2 className="w-8 h-8 animate-spin mx-auto text-gray-400" /></div>}

            <div className="space-y-4">
                {homework.map((hw: any) => {
                    const isOverdue = new Date(hw.due_date) < new Date();
                    return (
                        <div key={hw.id} className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                            <div className="flex items-start justify-between">
                                <div className="flex items-start gap-4">
                                    <div className="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center">
                                        <BookOpen className="w-5 h-5 text-indigo-600" />
                                    </div>
                                    <div>
                                        <h3 className="font-semibold text-gray-900">{hw.title}</h3>
                                        <p className="text-sm text-gray-500 mt-0.5">{hw.subjects?.name} • Class {hw.class}{hw.section ? ` - ${hw.section}` : ""}</p>
                                        <p className="text-sm text-gray-600 mt-2">{hw.description}</p>
                                        <div className="flex items-center gap-2 mt-3">
                                            <Calendar className="w-4 h-4 text-gray-400" />
                                            <span className={`text-sm font-medium ${isOverdue ? "text-red-600" : "text-gray-600"}`}>
                                                Due: {new Date(hw.due_date).toLocaleDateString("en-IN")}
                                                {isOverdue && " (Overdue)"}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                                <Button variant="ghost" size="sm" onClick={() => handleDelete(hw.id)} className="text-gray-400 hover:text-red-600">
                                    <Trash2 className="w-4 h-4" />
                                </Button>
                            </div>
                        </div>
                    );
                })}
                {!isLoading && homework.length === 0 && (
                    <div className="text-center py-16 text-gray-400">
                        <BookOpen className="w-16 h-16 mx-auto mb-3 opacity-30" />
                        <p>No homework assigned yet</p>
                    </div>
                )}
            </div>
        </div>
    );
}
