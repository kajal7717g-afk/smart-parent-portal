import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { PageHeader } from "@/components/layout/PageHeader";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { BookOpen, FileText, Calendar, Clock, CheckCircle2, AlertTriangle, Loader2 } from "lucide-react";
import { format, isPast, isToday, isTomorrow } from "date-fns";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

const getDueLabel = (dueDate: string) => {
  const date = new Date(dueDate);
  if (isPast(date) && !isToday(date)) return { label: "Overdue", color: "text-destructive" };
  if (isToday(date)) return { label: "Due Today", color: "text-warning" };
  if (isTomorrow(date)) return { label: "Due Tomorrow", color: "text-warning" };
  return { label: format(date, "dd MMM"), color: "text-muted-foreground" };
};

const subjectColors: Record<string, string> = {
  Mathematics: "bg-blue-500", Science: "bg-green-500", English: "bg-purple-500",
  Hindi: "bg-orange-500", "Social Studies": "bg-pink-500", "Computer Science": "bg-cyan-500",
};

export default function Homework() {
  const { profile } = useAuth();
  const [activeTab, setActiveTab] = useState("all");

  const { data: students = [] } = useQuery({
    queryKey: ["parent-students", profile?.id],
    enabled: !!profile?.id,
    queryFn: async () => {
      const { data } = await supabase.from("students").select("id, name, class").eq("parent_id", profile!.id);
      return data ?? [];
    },
  });

  const student = students[0];

  const { data: homeworkList = [], isLoading } = useQuery({
    queryKey: ["student-homework", student?.class],
    enabled: !!student?.class,
    queryFn: async () => {
      const { data } = await supabase
        .from("homework")
        .select("*, subjects(name, code)")
        .eq("class", student.class)
        .order("due_date", { ascending: true });
      return data ?? [];
    },
  });

  const filtered = homeworkList.filter((item: any) => {
    if (activeTab === "all") return true;
    if (activeTab === "pending") return !isPast(new Date(item.due_date)) || isToday(new Date(item.due_date));
    if (activeTab === "overdue") return isPast(new Date(item.due_date)) && !isToday(new Date(item.due_date));
    return true;
  });

  const pendingCount = homeworkList.filter((i: any) => !isPast(new Date(i.due_date)) || isToday(new Date(i.due_date))).length;
  const overdueCount = homeworkList.filter((i: any) => isPast(new Date(i.due_date)) && !isToday(new Date(i.due_date))).length;

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-4">
      <PageHeader title="Homework & Assignments" subtitle={student?.name || "Student"} />

      <div className="px-4 space-y-4">
        {/* Stats */}
        <div className="grid grid-cols-2 gap-3">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="bg-card rounded-xl p-4 shadow-card">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-warning/10 flex items-center justify-center">
                <Clock className="w-5 h-5 text-warning" />
              </div>
              <div>
                <p className="text-2xl font-bold font-display">{pendingCount}</p>
                <p className="text-xs text-muted-foreground">Pending</p>
              </div>
            </div>
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="bg-card rounded-xl p-4 shadow-card">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-destructive/10 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5 text-destructive" />
              </div>
              <div>
                <p className="text-2xl font-bold font-display">{overdueCount}</p>
                <p className="text-xs text-muted-foreground">Overdue</p>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="w-full grid grid-cols-3 h-auto p-1">
            <TabsTrigger value="all" className="text-xs py-2">All</TabsTrigger>
            <TabsTrigger value="pending" className="text-xs py-2"><Clock className="w-3 h-3 mr-1" />Pending</TabsTrigger>
            <TabsTrigger value="overdue" className="text-xs py-2"><AlertTriangle className="w-3 h-3 mr-1" />Overdue</TabsTrigger>
          </TabsList>

          <TabsContent value={activeTab} className="mt-4 space-y-3">
            <AnimatePresence mode="popLayout">
              {filtered.length === 0 ? (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-8 text-muted-foreground">
                  <BookOpen className="w-12 h-12 mx-auto mb-2 opacity-50" />
                  <p>No homework found</p>
                </motion.div>
              ) : (
                filtered.map((item: any, index: number) => {
                  const isOverdue = isPast(new Date(item.due_date)) && !isToday(new Date(item.due_date));
                  const subjectName = item.subjects?.name || "Unknown";
                  const bgColor = subjectColors[subjectName] || "bg-gray-500";
                  return (
                    <motion.div
                      key={item.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      transition={{ delay: index * 0.05 }}
                      className="bg-card rounded-xl p-4 shadow-card"
                    >
                      <div className="flex items-start gap-3">
                        <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center text-white text-xs font-bold shrink-0", bgColor)}>
                          {subjectName.slice(0, 2).toUpperCase()}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <h4 className="font-medium text-sm leading-tight">{item.title}</h4>
                              <p className="text-xs text-muted-foreground mt-0.5">{subjectName}</p>
                            </div>
                            <Badge variant={isOverdue ? "destructive" : "secondary"} className="shrink-0 text-xs">
                              <BookOpen className="w-3 h-3 mr-1" />homework
                            </Badge>
                          </div>
                          <p className="text-xs text-muted-foreground mt-2 line-clamp-2">{item.description}</p>
                          <div className="flex items-center gap-3 mt-3 text-xs">
                            <span className="flex items-center gap-1 text-muted-foreground">
                              <Calendar className="w-3 h-3" />
                              {format(new Date(item.created_at), "dd MMM")}
                            </span>
                            <span className={cn("flex items-center gap-1 font-medium", getDueLabel(item.due_date).color)}>
                              <Clock className="w-3 h-3" />
                              {getDueLabel(item.due_date).label}
                            </span>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  );
                })
              )}
            </AnimatePresence>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
