import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { FileText, CheckCircle2, XCircle, Clock, Loader2 } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

export default function AdminLeaves() {
    const { profile } = useAuth();
    const qc = useQueryClient();
    const [remarks, setRemarks] = useState<Record<string, string>>({});
    const [processing, setProcessing] = useState<string | null>(null);
    const [filter, setFilter] = useState<"all" | "pending" | "approved" | "rejected">("pending");

    const { data: leaves = [], isLoading } = useQuery({
        queryKey: ["admin-leaves", filter],
        queryFn: async () => {
            let query = supabase
                .from("leave_applications")
                .select("*, students(name, class, section), profiles!leave_applications_parent_id_fkey(full_name, email)")
                .order("created_at", { ascending: false });
            if (filter !== "all") query = query.eq("status", filter);
            const { data } = await query;
            return data ?? [];
        },
    });

    const handleAction = async (id: string, action: "approved" | "rejected") => {
        setProcessing(id);
        try {
            const { error } = await supabase
                .from("leave_applications")
                .update({
                    status: action,
                    admin_remarks: remarks[id] || null,
                    reviewed_by: profile?.id,
                    reviewed_at: new Date().toISOString(),
                })
                .eq("id", id);
            if (error) throw error;
            toast.success(`Leave ${action} successfully`);
            qc.invalidateQueries({ queryKey: ["admin-leaves"] });
        } catch (err: any) {
            toast.error(err.message);
        } finally {
            setProcessing(null);
        }
    };

    const filterTabs = [
        { value: "pending", label: "Pending", color: "bg-amber-100 text-amber-700" },
        { value: "approved", label: "Approved", color: "bg-emerald-100 text-emerald-700" },
        { value: "rejected", label: "Rejected", color: "bg-red-100 text-red-700" },
        { value: "all", label: "All", color: "bg-gray-100 text-gray-700" },
    ];

    return (
        <div>
            <div className="mb-8">
                <h1 className="text-2xl font-bold text-gray-900">Leave Requests</h1>
                <p className="text-gray-500 mt-1">Review and approve student leave applications</p>
            </div>

            <div className="flex gap-2 mb-6">
                {filterTabs.map(tab => (
                    <button
                        key={tab.value}
                        onClick={() => setFilter(tab.value as any)}
                        className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${filter === tab.value ? tab.color : "bg-white text-gray-500 border border-gray-200 hover:bg-gray-50"
                            }`}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            {isLoading && <div className="text-center py-16"><Loader2 className="w-8 h-8 animate-spin mx-auto text-gray-400" /></div>}

            <div className="space-y-4">
                {leaves.map((leave: any) => (
                    <div key={leave.id} className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                        <div className="flex items-start justify-between mb-4">
                            <div className="flex items-start gap-4">
                                <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center">
                                    <FileText className="w-5 h-5 text-amber-600" />
                                </div>
                                <div>
                                    <h3 className="font-semibold text-gray-900">{leave.students?.name}</h3>
                                    <p className="text-sm text-gray-500">Class {leave.students?.class}{leave.students?.section ? ` - ${leave.students.section}` : ""}</p>
                                    <p className="text-xs text-gray-400 mt-0.5">Parent: {leave.profiles?.full_name} ({leave.profiles?.email})</p>
                                </div>
                            </div>
                            <span className={`text-xs px-3 py-1.5 rounded-full font-medium flex items-center gap-1 ${leave.status === "pending" ? "bg-amber-100 text-amber-700" :
                                    leave.status === "approved" ? "bg-emerald-100 text-emerald-700" :
                                        "bg-red-100 text-red-700"
                                }`}>
                                {leave.status === "pending" ? <Clock className="w-3 h-3" /> :
                                    leave.status === "approved" ? <CheckCircle2 className="w-3 h-3" /> :
                                        <XCircle className="w-3 h-3" />}
                                {leave.status.charAt(0).toUpperCase() + leave.status.slice(1)}
                            </span>
                        </div>

                        <div className="grid grid-cols-2 gap-4 mb-4 p-4 bg-gray-50 rounded-xl">
                            <div>
                                <p className="text-xs text-gray-500">From</p>
                                <p className="text-sm font-medium text-gray-900">{new Date(leave.start_date).toLocaleDateString("en-IN")}</p>
                            </div>
                            <div>
                                <p className="text-xs text-gray-500">To</p>
                                <p className="text-sm font-medium text-gray-900">{new Date(leave.end_date).toLocaleDateString("en-IN")}</p>
                            </div>
                            <div className="col-span-2">
                                <p className="text-xs text-gray-500">Reason</p>
                                <p className="text-sm text-gray-700">{leave.reason}</p>
                            </div>
                            {leave.admin_remarks && (
                                <div className="col-span-2">
                                    <p className="text-xs text-gray-500">Admin Remarks</p>
                                    <p className="text-sm text-gray-700">{leave.admin_remarks}</p>
                                </div>
                            )}
                        </div>

                        {leave.status === "pending" && (
                            <div className="space-y-3">
                                <div className="space-y-1">
                                    <Label className="text-xs text-gray-500">Remarks (optional)</Label>
                                    <Textarea
                                        placeholder="Add remarks for the parent..."
                                        value={remarks[leave.id] || ""}
                                        onChange={(e) => setRemarks({ ...remarks, [leave.id]: e.target.value })}
                                        rows={2}
                                        className="text-sm"
                                    />
                                </div>
                                <div className="flex gap-3">
                                    <Button
                                        onClick={() => handleAction(leave.id, "approved")}
                                        disabled={processing === leave.id}
                                        className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white gap-2"
                                    >
                                        {processing === leave.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                                        Approve
                                    </Button>
                                    <Button
                                        onClick={() => handleAction(leave.id, "rejected")}
                                        disabled={processing === leave.id}
                                        variant="outline"
                                        className="flex-1 border-red-200 text-red-600 hover:bg-red-50 gap-2"
                                    >
                                        <XCircle className="w-4 h-4" /> Reject
                                    </Button>
                                </div>
                            </div>
                        )}
                    </div>
                ))}
                {!isLoading && leaves.length === 0 && (
                    <div className="text-center py-16 text-gray-400">
                        <FileText className="w-16 h-16 mx-auto mb-3 opacity-30" />
                        <p>No {filter === "all" ? "" : filter} leave requests</p>
                    </div>
                )}
            </div>
        </div>
    );
}
