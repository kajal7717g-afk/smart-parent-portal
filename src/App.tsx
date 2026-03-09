import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AppLayout } from "@/components/layout/AppLayout";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { AuthProvider } from "@/contexts/AuthContext";
import { useAuth } from "@/contexts/AuthContext";
import { Loader2 } from "lucide-react";
import { useEffect, useState } from "react";

// Parent Pages
import Splash from "./pages/Splash";
import Auth from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import StudentProfile from "./pages/StudentProfile";
import Attendance from "./pages/Attendance";
import Performance from "./pages/Performance";
import AIInsights from "./pages/AIInsights";
import Notifications from "./pages/Notifications";
import Settings from "./pages/Settings";
import LeaveApplication from "./pages/LeaveApplication";
import Homework from "./pages/Homework";
import NotFound from "./pages/NotFound";

// Admin Pages
import AdminDashboard from "./pages/admin/AdminDashboard";
import ManageParents from "./pages/admin/ManageParents";
import ManageStudents from "./pages/admin/ManageStudents";
import AdminAttendance from "./pages/admin/AdminAttendance";
import AdminMarks from "./pages/admin/AdminMarks";
import AdminSubjects from "./pages/admin/AdminSubjects";
import AdminHomework from "./pages/admin/AdminHomework";
import AdminLeaves from "./pages/admin/AdminLeaves";
import AdminNotifications from "./pages/admin/AdminNotifications";
import AdminAnnouncements from "./pages/admin/AdminAnnouncements";

const queryClient = new QueryClient();

// Auth guard for parent routes
function ParentRoute({ children }: { children: React.ReactNode }) {
  const { user, isAdmin, isLoading } = useAuth();
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    if (!isLoading) return;
    const t = setTimeout(() => setTimedOut(true), 3000);
    return () => clearTimeout(t);
  }, [isLoading]);

  if (isLoading && !timedOut) return <div className="min-h-screen flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  if (!user) return <Navigate to="/auth" replace />;
  if (isAdmin) return <Navigate to="/admin" replace />;
  return <>{children}</>;
}

// Auth guard for admin routes
function AdminRoute({ children }: { children: React.ReactNode }) {
  const { user, isAdmin, isLoading } = useAuth();
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    if (!isLoading) return;
    const t = setTimeout(() => setTimedOut(true), 3000);
    return () => clearTimeout(t);
  }, [isLoading]);

  if (isLoading && !timedOut) return <div className="min-h-screen flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  if (!user) return <Navigate to="/auth" replace />;
  if (!isAdmin) return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <LanguageProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <Routes>
              {/* Public routes */}
              <Route path="/" element={<Splash />} />
              <Route path="/auth" element={<Auth />} />

              {/* Parent routes */}
              <Route element={<ParentRoute><AppLayout /></ParentRoute>}>
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/student" element={<StudentProfile />} />
                <Route path="/attendance" element={<Attendance />} />
                <Route path="/performance" element={<Performance />} />
                <Route path="/insights" element={<AIInsights />} />
                <Route path="/notifications" element={<Notifications />} />
                <Route path="/settings" element={<Settings />} />
                <Route path="/leave-application" element={<LeaveApplication />} />
                <Route path="/leave" element={<LeaveApplication />} />
                <Route path="/homework" element={<Homework />} />
              </Route>

              {/* Admin routes */}
              <Route element={<AdminRoute><AdminLayout /></AdminRoute>}>
                <Route path="/admin" element={<AdminDashboard />} />
                <Route path="/admin/parents" element={<ManageParents />} />
                <Route path="/admin/students" element={<ManageStudents />} />
                <Route path="/admin/attendance" element={<AdminAttendance />} />
                <Route path="/admin/marks" element={<AdminMarks />} />
                <Route path="/admin/subjects" element={<AdminSubjects />} />
                <Route path="/admin/homework" element={<AdminHomework />} />
                <Route path="/admin/leaves" element={<AdminLeaves />} />
                <Route path="/admin/notifications" element={<AdminNotifications />} />
                <Route path="/admin/announcements" element={<AdminAnnouncements />} />
              </Route>

              {/* Catch-all */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        </TooltipProvider>
      </LanguageProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
