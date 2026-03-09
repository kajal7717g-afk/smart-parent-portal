import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CalendarIcon, Send, Clock, CheckCircle2, XCircle, Loader2 } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

const leaveTypes = ["Sick Leave", "Medical", "Family Function", "Personal", "Emergency", "Other"];

const getStatusIcon = (status: string) => {
  switch (status) {
    case "approved": return <CheckCircle2 className="w-4 h-4 text-success" />;
    case "rejected": return <XCircle className="w-4 h-4 text-destructive" />;
    default: return <Clock className="w-4 h-4 text-warning" />;
  }
};

const getStatusColor = (status: string) => {
  switch (status) {
    case "approved": return "bg-success/10 text-success";
    case "rejected": return "bg-destructive/10 text-destructive";
    default: return "bg-warning/10 text-warning";
  }
};

export default function LeaveApplication() {
  const { profile } = useAuth();
  const qc = useQueryClient();
  const [fromDate, setFromDate] = useState<Date>();
  const [toDate, setToDate] = useState<Date>();
  const [leaveType, setLeaveType] = useState("");
  const [reason, setReason] = useState("");

  const { data: students = [] } = useQuery({
    queryKey: ["parent-students", profile?.id],
    enabled: !!profile?.id,
    queryFn: async () => {
      const { data } = await supabase.from("students").select("id, name").eq("parent_id", profile!.id);
      return data ?? [];
    },
  });

  const student = students[0];

  const { data: leaveHistory = [], isLoading } = useQuery({
    queryKey: ["leave-history", student?.id],
    enabled: !!student?.id,
    queryFn: async () => {
      const { data } = await supabase
        .from("leave_applications")
        .select("*")
        .eq("student_id", student.id)
        .order("created_at", { ascending: false });
      return data ?? [];
    },
  });

  const submitLeave = useMutation({
    mutationFn: async () => {
      if (!fromDate || !toDate || !leaveType || !reason || !student || !profile) {
        throw new Error("Please fill all required fields");
      }
      const { error } = await supabase.from("leave_applications").insert({
        student_id: student.id,
        parent_id: profile.id,
        start_date: format(fromDate, "yyyy-MM-dd"),
        end_date: format(toDate, "yyyy-MM-dd"),
        reason: `${leaveType}: ${reason}`,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Leave application submitted successfully");
      setFromDate(undefined);
      setToDate(undefined);
      setLeaveType("");
      setReason("");
      qc.invalidateQueries({ queryKey: ["leave-history"] });
    },
    onError: (err: any) => toast.error(err.message),
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitLeave.mutate();
  };

  return (
    <div className="min-h-screen pb-4">
      <PageHeader title="Leave Application" subtitle={student?.name || "Student"} />

      <div className="px-4 space-y-6">
        {/* New Application Form */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-card rounded-2xl p-5 shadow-card">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
              <Send className="w-4 h-4 text-primary" />
            </div>
            <h3 className="font-semibold font-display">New Application</h3>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label>Leave Type *</Label>
              <Select value={leaveType} onValueChange={setLeaveType}>
                <SelectTrigger><SelectValue placeholder="Select leave type" /></SelectTrigger>
                <SelectContent>{leaveTypes.map((type) => <SelectItem key={type} value={type}>{type}</SelectItem>)}</SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>From Date *</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className={cn("w-full justify-start text-left font-normal", !fromDate && "text-muted-foreground")}>
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {fromDate ? format(fromDate, "dd/MM/yy") : "Select"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar mode="single" selected={fromDate} onSelect={setFromDate} initialFocus />
                  </PopoverContent>
                </Popover>
              </div>
              <div className="space-y-2">
                <Label>To Date *</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className={cn("w-full justify-start text-left font-normal", !toDate && "text-muted-foreground")}>
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {toDate ? format(toDate, "dd/MM/yy") : "Select"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar mode="single" selected={toDate} onSelect={setToDate} initialFocus />
                  </PopoverContent>
                </Popover>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Reason *</Label>
              <Textarea placeholder="Enter reason for leave..." value={reason} onChange={(e) => setReason(e.target.value)} rows={3} />
            </div>

            <Button type="submit" className="w-full bg-gradient-primary" disabled={submitLeave.isPending}>
              {submitLeave.isPending ? (
                <span className="flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" />Submitting...</span>
              ) : (
                <span className="flex items-center gap-2"><Send className="w-4 h-4" />Submit Application</span>
              )}
            </Button>
          </form>
        </motion.div>

        {/* Leave History */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <h3 className="font-semibold font-display mb-3">Leave History</h3>
          {isLoading && <div className="text-center py-8"><Loader2 className="w-6 h-6 animate-spin mx-auto text-muted-foreground" /></div>}
          <div className="space-y-3">
            {leaveHistory.map((leave: any, index: number) => (
              <motion.div
                key={leave.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.15 + index * 0.05 }}
                className="bg-card rounded-xl p-4 shadow-card"
              >
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <h4 className="font-medium">{leave.reason.split(":")[0]}</h4>
                    <p className="text-xs text-muted-foreground">
                      {format(new Date(leave.start_date), "dd MMM")} - {format(new Date(leave.end_date), "dd MMM yyyy")}
                    </p>
                  </div>
                  <span className={cn("px-2 py-1 rounded-full text-xs font-medium flex items-center gap-1 capitalize", getStatusColor(leave.status))}>
                    {getStatusIcon(leave.status)}{leave.status}
                  </span>
                </div>
                <p className="text-sm text-muted-foreground">{leave.reason.includes(":") ? leave.reason.split(":").slice(1).join(":").trim() : leave.reason}</p>
                {leave.admin_remarks && (
                  <p className="text-xs text-muted-foreground mt-2 italic">Admin: {leave.admin_remarks}</p>
                )}
                <p className="text-xs text-muted-foreground mt-2">
                  Applied on: {format(new Date(leave.created_at), "dd MMM yyyy")}
                </p>
              </motion.div>
            ))}
            {!isLoading && leaveHistory.length === 0 && (
              <p className="text-center text-muted-foreground py-6">No leave applications yet</p>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
