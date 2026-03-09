import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Bell, Send, Loader2, Users } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

const NOTIFICATION_TYPES = ["general", "attendance", "performance", "ai_insight"] as const;

export default function AdminNotifications() {
    const { profile } = useAuth();
    const qc = useQueryClient();
    const [form, setForm] = useState({ parent_id: "all", student_id: "", type: "general", title: "", message: "" });
    const [isSending, setIsSending] = useState(false);

    const { data: parents = [] } = useQuery({
        queryKey: ["admin-parents-list"],
        queryFn: async () => {
            const { data } = await supabase
                .from("profiles")
                .select("id, full_name, email, students(id, name)")
                .eq("role", "parent")
                .order("full_name");
            return data ?? [];
        },
    });

    const { data: sentNotifications = [], isLoading } = useQuery({
        queryKey: ["admin-sent-notifications"],
        queryFn: async () => {
            const { data } = await supabase
                .from("notifications")
                .select("*, profiles!notifications_parent_id_fkey(full_name)")
                .order("created_at", { ascending: false })
                .limit(20);
            return data ?? [];
        },
    });

    const selectedParent = parents.find((p: any) => p.id === form.parent_id);

    const handleSend = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!form.title || !form.message) { toast.error("Title and message are required"); return; }
        setIsSending(true);
        try {
            if (form.parent_id === "all") {
                // Send to all parents
                const records = parents.map((p: any) => ({
                    parent_id: p.id,
                    type: form.type as any,
                    title: form.title,
                    message: form.message,
                    sent_by: profile?.id,
                }));
                const { error } = await supabase.from("notifications").insert(records);
                if (error) throw error;
                toast.success(`Notification sent to all ${parents.length} parents`);
            } else {
                const { error } = await supabase.from("notifications").insert({
                    parent_id: form.parent_id,
                    student_id: form.student_id || null,
                    type: form.type as any,
                    title: form.title,
                    message: form.message,
                    sent_by: profile?.id,
                });
                if (error) throw error;
                toast.success("Notification sent successfully");
            }
            setForm({ parent_id: "all", student_id: "", type: "general", title: "", message: "" });
            qc.invalidateQueries({ queryKey: ["admin-sent-notifications"] });
        } catch (err: any) {
            toast.error(err.message);
        } finally {
            setIsSending(false);
        }
    };

    return (
        <div>
            <div className="mb-8">
                <h1 className="text-2xl font-bold text-gray-900">Send Notifications</h1>
                <p className="text-gray-500 mt-1">Send notifications to parents</p>
            </div>

            <div className="grid grid-cols-2 gap-6">
                {/* Send Form */}
                <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                    <h2 className="font-semibold text-gray-900 mb-4 flex items-center gap-2"><Send className="w-5 h-5 text-violet-500" /> Compose Notification</h2>
                    <form onSubmit={handleSend} className="space-y-4">
                        <div className="space-y-2">
                            <Label>Send To *</Label>
                            <Select value={form.parent_id} onValueChange={(v) => setForm({ ...form, parent_id: v, student_id: "" })}>
                                <SelectTrigger><SelectValue placeholder="Select recipient" /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all"><span className="flex items-center gap-2"><Users className="w-4 h-4" /> All Parents</span></SelectItem>
                                    {parents.map((p: any) => <SelectItem key={p.id} value={p.id}>{p.full_name} ({p.email})</SelectItem>)}
                                </SelectContent>
                            </Select>
                        </div>

                        {form.parent_id !== "all" && selectedParent?.students?.length > 0 && (
                            <div className="space-y-2">
                                <Label>Related Student (optional)</Label>
                                <Select value={form.student_id} onValueChange={(v) => setForm({ ...form, student_id: v })}>
                                    <SelectTrigger><SelectValue placeholder="Select student" /></SelectTrigger>
                                    <SelectContent>
                                        {selectedParent.students.map((s: any) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                            </div>
                        )}

                        <div className="space-y-2">
                            <Label>Type *</Label>
                            <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v })}>
                                <SelectTrigger><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    {NOTIFICATION_TYPES.map(t => <SelectItem key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1).replace("_", " ")}</SelectItem>)}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2">
                            <Label>Title *</Label>
                            <Input placeholder="Notification title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
                        </div>

                        <div className="space-y-2">
                            <Label>Message *</Label>
                            <Textarea placeholder="Write your message..." value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} rows={4} />
                        </div>

                        <Button type="submit" disabled={isSending} className="w-full bg-violet-600 hover:bg-violet-700 text-white gap-2">
                            {isSending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                            {form.parent_id === "all" ? `Send to All Parents (${parents.length})` : "Send Notification"}
                        </Button>
                    </form>
                </div>

                {/* Recent Sent */}
                <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                    <h2 className="font-semibold text-gray-900 mb-4 flex items-center gap-2"><Bell className="w-5 h-5 text-indigo-500" /> Recently Sent</h2>
                    {isLoading && <div className="text-center py-8"><Loader2 className="w-6 h-6 animate-spin mx-auto text-gray-400" /></div>}
                    <div className="space-y-3 max-h-[500px] overflow-y-auto">
                        {sentNotifications.map((n: any) => (
                            <div key={n.id} className="p-4 rounded-xl bg-gray-50 border border-gray-100">
                                <div className="flex items-start justify-between mb-1">
                                    <p className="font-medium text-sm text-gray-900">{n.title}</p>
                                    <span className="text-xs bg-violet-50 text-violet-600 px-2 py-0.5 rounded-full">{n.type}</span>
                                </div>
                                <p className="text-xs text-gray-600 mb-2">{n.message}</p>
                                <p className="text-xs text-gray-400">To: {n.profiles?.full_name} • {new Date(n.created_at).toLocaleDateString("en-IN")}</p>
                            </div>
                        ))}
                        {!isLoading && sentNotifications.length === 0 && (
                            <p className="text-center text-gray-400 py-8">No notifications sent yet</p>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
