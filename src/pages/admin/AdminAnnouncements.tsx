import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { Megaphone, Plus, Trash2, Loader2, AlertTriangle } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

export default function AdminAnnouncements() {
    const { profile } = useAuth();
    const qc = useQueryClient();
    const [form, setForm] = useState({ title: "", message: "", target_class: "", is_urgent: false });
    const [isSaving, setIsSaving] = useState(false);

    const { data: announcements = [], isLoading } = useQuery({
        queryKey: ["admin-announcements"],
        queryFn: async () => {
            const { data } = await supabase
                .from("announcements")
                .select("*")
                .order("created_at", { ascending: false });
            return data ?? [];
        },
    });

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!form.title || !form.message) { toast.error("Title and message are required"); return; }
        setIsSaving(true);
        try {
            const { error } = await supabase.from("announcements").insert({
                title: form.title,
                message: form.message,
                target_class: form.target_class || null,
                is_urgent: form.is_urgent,
                created_by: profile?.id,
            });
            if (error) throw error;
            toast.success("Announcement published");
            setForm({ title: "", message: "", target_class: "", is_urgent: false });
            qc.invalidateQueries({ queryKey: ["admin-announcements"] });
        } catch (err: any) {
            toast.error(err.message);
        } finally {
            setIsSaving(false);
        }
    };

    const handleDelete = async (id: string) => {
        if (!confirm("Delete this announcement?")) return;
        const { error } = await supabase.from("announcements").delete().eq("id", id);
        if (error) toast.error(error.message);
        else { toast.success("Deleted"); qc.invalidateQueries({ queryKey: ["admin-announcements"] }); }
    };

    return (
        <div>
            <div className="mb-8">
                <h1 className="text-2xl font-bold text-gray-900">Announcements</h1>
                <p className="text-gray-500 mt-1">Publish school-wide or class-specific announcements</p>
            </div>

            <div className="grid grid-cols-2 gap-6">
                {/* Form */}
                <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                    <h2 className="font-semibold text-gray-900 mb-4 flex items-center gap-2"><Plus className="w-5 h-5 text-violet-500" /> New Announcement</h2>
                    <form onSubmit={handleSave} className="space-y-4">
                        <div className="space-y-2">
                            <Label>Title *</Label>
                            <Input placeholder="Announcement title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
                        </div>
                        <div className="space-y-2">
                            <Label>Message *</Label>
                            <Textarea placeholder="Write your announcement..." value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} rows={5} />
                        </div>
                        <div className="space-y-2">
                            <Label>Target Class (leave blank for all)</Label>
                            <Input placeholder="e.g. 10th" value={form.target_class} onChange={(e) => setForm({ ...form, target_class: e.target.value })} />
                        </div>
                        <div className="flex items-center justify-between p-4 bg-amber-50 rounded-xl">
                            <div className="flex items-center gap-3">
                                <AlertTriangle className="w-5 h-5 text-amber-600" />
                                <div>
                                    <p className="text-sm font-medium text-amber-900">Mark as Urgent</p>
                                    <p className="text-xs text-amber-700">Will be highlighted for parents</p>
                                </div>
                            </div>
                            <Switch checked={form.is_urgent} onCheckedChange={(v) => setForm({ ...form, is_urgent: v })} />
                        </div>
                        <Button type="submit" disabled={isSaving} className="w-full bg-violet-600 hover:bg-violet-700 text-white gap-2">
                            {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Megaphone className="w-4 h-4" />}
                            Publish Announcement
                        </Button>
                    </form>
                </div>

                {/* List */}
                <div className="space-y-4">
                    {isLoading && <div className="text-center py-16"><Loader2 className="w-8 h-8 animate-spin mx-auto text-gray-400" /></div>}
                    {announcements.map((ann: any) => (
                        <div key={ann.id} className={`bg-white rounded-2xl p-6 shadow-sm border ${ann.is_urgent ? "border-amber-200" : "border-gray-100"}`}>
                            <div className="flex items-start justify-between mb-2">
                                <div className="flex items-center gap-2">
                                    {ann.is_urgent && <AlertTriangle className="w-4 h-4 text-amber-500" />}
                                    <h3 className="font-semibold text-gray-900">{ann.title}</h3>
                                </div>
                                <Button variant="ghost" size="sm" onClick={() => handleDelete(ann.id)} className="text-gray-400 hover:text-red-600">
                                    <Trash2 className="w-4 h-4" />
                                </Button>
                            </div>
                            <p className="text-sm text-gray-600 mb-3">{ann.message}</p>
                            <div className="flex items-center gap-2 text-xs text-gray-400">
                                {ann.target_class && <span className="bg-indigo-50 text-indigo-600 px-2 py-0.5 rounded-full">Class {ann.target_class}</span>}
                                {ann.is_urgent && <span className="bg-amber-50 text-amber-600 px-2 py-0.5 rounded-full">Urgent</span>}
                                <span>{new Date(ann.created_at).toLocaleDateString("en-IN")}</span>
                            </div>
                        </div>
                    ))}
                    {!isLoading && announcements.length === 0 && (
                        <div className="text-center py-16 text-gray-400">
                            <Megaphone className="w-16 h-16 mx-auto mb-3 opacity-30" />
                            <p>No announcements yet</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
