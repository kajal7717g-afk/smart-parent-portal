import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { PageHeader } from "@/components/layout/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Bell, CalendarDays, TrendingUp, Sparkles, CheckCircle2, Circle, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

const getTypeStyles = (type: string) => {
  switch (type) {
    case "attendance": return "bg-warning/10 text-warning";
    case "performance": return "bg-success/10 text-success";
    case "ai_insight": return "bg-accent/10 text-accent";
    default: return "bg-primary/10 text-primary";
  }
};

const getTypeIcon = (type: string) => {
  switch (type) {
    case "attendance": return CalendarDays;
    case "performance": return TrendingUp;
    case "ai_insight": return Sparkles;
    default: return Bell;
  }
};

export default function Notifications() {
  const { profile } = useAuth();
  const qc = useQueryClient();

  const { data: notifications = [], isLoading } = useQuery({
    queryKey: ["parent-notifications", profile?.id],
    enabled: !!profile?.id,
    queryFn: async () => {
      const { data } = await supabase
        .from("notifications")
        .select("*")
        .eq("parent_id", profile!.id)
        .order("created_at", { ascending: false });
      return data ?? [];
    },
  });

  const markRead = useMutation({
    mutationFn: async (id: string) => {
      await supabase.from("notifications").update({ is_read: true }).eq("id", id);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["parent-notifications"] }),
  });

  const markAllRead = useMutation({
    mutationFn: async () => {
      await supabase.from("notifications").update({ is_read: true }).eq("parent_id", profile!.id).eq("is_read", false);
    },
    onSuccess: () => {
      toast.success("All notifications marked as read");
      qc.invalidateQueries({ queryKey: ["parent-notifications"] });
    },
  });

  const unreadCount = notifications.filter((n: any) => !n.is_read).length;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-surface flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-surface">
      <PageHeader
        title="Notifications"
        subtitle={`${unreadCount} unread`}
        action={
          unreadCount > 0 && (
            <Button variant="ghost" size="sm" onClick={() => markAllRead.mutate()} className="text-primary">
              Mark all read
            </Button>
          )
        }
      />

      <div className="px-4 pb-8">
        {notifications.length === 0 ? (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center py-12">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-muted flex items-center justify-center">
              <Bell className="w-8 h-8 text-muted-foreground" />
            </div>
            <h3 className="font-semibold mb-2">No notifications</h3>
            <p className="text-sm text-muted-foreground">You're all caught up!</p>
          </motion.div>
        ) : (
          <div className="space-y-3">
            {notifications.map((notification: any, index: number) => {
              const Icon = getTypeIcon(notification.type);
              const date = new Date(notification.created_at);
              return (
                <motion.div
                  key={notification.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  onClick={() => !notification.is_read && markRead.mutate(notification.id)}
                  className={`bg-card rounded-2xl p-4 shadow-card cursor-pointer transition-all hover:shadow-medium ${!notification.is_read ? "border-l-4 border-l-primary" : ""
                    }`}
                >
                  <div className="flex items-start gap-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${getTypeStyles(notification.type)}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <h4 className="font-semibold text-sm truncate">{notification.title}</h4>
                        {notification.is_read ? (
                          <CheckCircle2 className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                        ) : (
                          <Circle className="w-4 h-4 text-primary fill-primary flex-shrink-0" />
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground mb-2">{notification.message}</p>
                      <div className="flex items-center justify-between">
                        <Badge variant="secondary" className="rounded-full text-xs capitalize">
                          {notification.type.replace("_", " ")}
                        </Badge>
                        <span className="text-xs text-muted-foreground">
                          {date.toLocaleDateString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                        </span>
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
