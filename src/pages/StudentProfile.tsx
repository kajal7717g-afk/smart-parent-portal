import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { PageHeader } from "@/components/layout/PageHeader";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { User, Calendar, BookOpen, GraduationCap, Phone, Mail, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export default function StudentProfile() {
  const { profile } = useAuth();

  // Fetch student linked to this parent
  const { data: students = [], isLoading: studentLoading } = useQuery({
    queryKey: ["parent-students", profile?.id],
    enabled: !!profile?.id,
    queryFn: async () => {
      const { data } = await supabase
        .from("students")
        .select("id, name, class, section, roll_number, date_of_birth")
        .eq("parent_id", profile!.id);
      return data ?? [];
    },
  });

  // Fetch subjects for the student's class
  const student = students[0];
  const { data: subjects = [] } = useQuery({
    queryKey: ["class-subjects", student?.class],
    enabled: !!student?.class,
    queryFn: async () => {
      const { data } = await supabase
        .from("subjects")
        .select("id, name, code, teacher_name")
        .eq("class", student.class);
      return data ?? [];
    },
  });

  if (studentLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!student) {
    return (
      <div className="min-h-screen bg-gradient-surface">
        <PageHeader title="Student Profile" showBack />
        <div className="flex flex-col items-center justify-center px-6 pt-20 text-center">
          <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center mb-4">
            <GraduationCap className="w-10 h-10 text-muted-foreground" />
          </div>
          <h2 className="text-xl font-bold font-display mb-2">No Student Linked Yet</h2>
          <p className="text-muted-foreground text-sm max-w-xs">
            Ask your school admin to link your child's profile to your account.
          </p>
        </div>
      </div>
    );
  }

  const initials = student.name.split(" ").map((n: string) => n[0]).join("").toUpperCase();

  return (
    <div className="min-h-screen bg-gradient-surface">
      <PageHeader title="Student Profile" showBack />

      <div className="px-4 pb-8 space-y-6">
        {/* Profile card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-card rounded-2xl p-6 shadow-card text-center"
        >
          <Avatar className="w-24 h-24 mx-auto mb-4 border-4 border-primary/20">
            <AvatarImage src={undefined} />
            <AvatarFallback className="bg-gradient-primary text-white text-2xl font-bold">
              {initials}
            </AvatarFallback>
          </Avatar>

          <h2 className="text-xl font-bold font-display mb-1">{student.name}</h2>
          <p className="text-muted-foreground mb-4">
            Class {student.class}{student.section ? ` • Section ${student.section}` : ""}
          </p>

          <div className="flex justify-center gap-2">
            <Badge variant="secondary" className="rounded-full">
              <GraduationCap className="w-3 h-3 mr-1" />
              Roll #{student.roll_number}
            </Badge>
          </div>
        </motion.div>

        {/* Student info */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-card rounded-2xl p-5 shadow-card"
        >
          <h3 className="font-semibold font-display mb-4 flex items-center gap-2">
            <User className="w-4 h-4 text-primary" />
            Student Information
          </h3>

          <div className="space-y-4">
            {student.date_of_birth && (
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                  <Calendar className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Date of Birth</p>
                  <p className="font-medium">
                    {new Date(student.date_of_birth).toLocaleDateString("en-IN", {
                      year: "numeric", month: "long", day: "numeric",
                    })}
                  </p>
                </div>
              </div>
            )}

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-secondary/10 flex items-center justify-center">
                <BookOpen className="w-5 h-5 text-secondary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Class</p>
                <p className="font-medium">
                  Class {student.class}{student.section ? ` - Section ${student.section}` : ""}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center">
                <GraduationCap className="w-5 h-5 text-accent" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Roll Number</p>
                <p className="font-medium">{student.roll_number}</p>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Subjects */}
        {subjects.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-card rounded-2xl p-5 shadow-card"
          >
            <h3 className="font-semibold font-display mb-4 flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-primary" />
              Subjects & Teachers
            </h3>

            <div className="space-y-3">
              {subjects.map((subject: any, index: number) => (
                <motion.div
                  key={subject.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.3 + index * 0.05 }}
                  className="flex items-center justify-between p-3 rounded-xl bg-muted/50"
                >
                  <div>
                    <p className="font-medium">{subject.name}</p>
                    {subject.teacher_name && (
                      <p className="text-xs text-muted-foreground">{subject.teacher_name}</p>
                    )}
                  </div>
                  {subject.code && (
                    <Badge variant="outline" className="text-xs">{subject.code}</Badge>
                  )}
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}

        {/* Parent Contact */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-card rounded-2xl p-5 shadow-card"
        >
          <h3 className="font-semibold font-display mb-4 flex items-center gap-2">
            <User className="w-4 h-4 text-primary" />
            Parent Contact
          </h3>

          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                <User className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Guardian Name</p>
                <p className="font-medium">{profile?.full_name || "—"}</p>
              </div>
            </div>

            {profile?.phone && (
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-success/10 flex items-center justify-center">
                  <Phone className="w-5 h-5 text-success" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Phone</p>
                  <p className="font-medium">{profile.phone}</p>
                </div>
              </div>
            )}

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-secondary/10 flex items-center justify-center">
                <Mail className="w-5 h-5 text-secondary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Email</p>
                <p className="font-medium">{profile?.email || "—"}</p>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
