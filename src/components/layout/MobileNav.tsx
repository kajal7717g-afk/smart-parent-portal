import { cn } from "@/lib/utils";
import { Link, useLocation } from "react-router-dom";
import { Home, CalendarDays, BookOpen, Sparkles, Bell } from "lucide-react";
import { motion } from "framer-motion";
import { useLanguage } from "@/contexts/LanguageContext";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export function MobileNav() {
  const location = useLocation();
  const { t } = useLanguage();
  const { profile } = useAuth();

  const { data: unreadCount = 0 } = useQuery({
    queryKey: ["nav-unread", profile?.id],
    enabled: !!profile?.id,
    queryFn: async () => {
      const { count } = await supabase
        .from("notifications")
        .select("id", { count: "exact" })
        .eq("parent_id", profile!.id)
        .eq("is_read", false);
      return count ?? 0;
    },
    refetchInterval: 30000, // refresh every 30s
  });

  const navItems = [
    { path: "/dashboard", icon: Home, labelKey: "nav.home" },
    { path: "/attendance", icon: CalendarDays, labelKey: "nav.attendance" },
    { path: "/homework", icon: BookOpen, labelKey: "nav.homework" },
    { path: "/insights", icon: Sparkles, labelKey: "nav.ai" },
    { path: "/notifications", icon: Bell, labelKey: "nav.alerts" },
  ];

  return (
    <nav className="mobile-nav pb-safe">
      <div className="flex items-center justify-around py-2">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path;
          const Icon = item.icon;
          const showBadge = item.path === "/notifications" && unreadCount > 0;

          return (
            <Link
              key={item.path}
              to={item.path}
              className={cn("mobile-nav-item relative", isActive && "active")}
            >
              <motion.div
                initial={false}
                animate={{ scale: isActive ? 1.1 : 1, y: isActive ? -2 : 0 }}
                transition={{ type: "spring", stiffness: 300, damping: 20 }}
                className="relative"
              >
                <Icon className="w-6 h-6" />
                {showBadge && (
                  <span className="notification-badge">{unreadCount > 9 ? "9+" : unreadCount}</span>
                )}
              </motion.div>
              <span className="text-xs mt-1">{t(item.labelKey)}</span>
              {isActive && (
                <motion.div
                  layoutId="nav-indicator"
                  className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-primary"
                />
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
