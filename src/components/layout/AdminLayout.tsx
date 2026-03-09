import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Loader2 } from 'lucide-react';

export function AdminLayout() {
    const { isAdmin, isLoading, user } = useAuth();

    if (isLoading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-gradient-surface">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
        );
    }

    if (!user) {
        return <Navigate to="/auth" replace />;
    }

    if (!isAdmin) {
        return <Navigate to="/dashboard" replace />;
    }

    return (
        <div className="min-h-screen bg-gray-50">
            {/* Admin sidebar */}
            <div className="flex">
                <AdminSidebar />
                <main className="flex-1 ml-64 p-6">
                    <Outlet />
                </main>
            </div>
        </div>
    );
}

import { Link, useLocation } from 'react-router-dom';
import {
    LayoutDashboard,
    Users,
    GraduationCap,
    CalendarDays,
    BarChart3,
    Bell,
    BookOpen,
    FileText,
    Settings,
    LogOut,
    Megaphone,
    BookMarked,
} from 'lucide-react';

const sidebarLinks = [
    { to: '/admin', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/admin/parents', icon: Users, label: 'Manage Parents' },
    { to: '/admin/students', icon: GraduationCap, label: 'Manage Students' },
    { to: '/admin/attendance', icon: CalendarDays, label: 'Attendance' },
    { to: '/admin/marks', icon: BarChart3, label: 'Marks Entry' },
    { to: '/admin/subjects', icon: BookMarked, label: 'Subjects' },
    { to: '/admin/homework', icon: BookOpen, label: 'Homework' },
    { to: '/admin/leaves', icon: FileText, label: 'Leave Requests' },
    { to: '/admin/notifications', icon: Bell, label: 'Notifications' },
    { to: '/admin/announcements', icon: Megaphone, label: 'Announcements' },
];

function AdminSidebar() {
    const location = useLocation();
    const { signOut, profile } = useAuth();

    return (
        <aside className="fixed top-0 left-0 h-screen w-64 bg-white border-r border-gray-200 flex flex-col z-50 shadow-sm">
            {/* Logo */}
            <div className="p-6 border-b border-gray-100">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center">
                        <GraduationCap className="w-6 h-6 text-white" />
                    </div>
                    <div>
                        <h1 className="font-bold text-gray-900 text-lg">ParentCompass</h1>
                        <p className="text-xs text-gray-500">Admin Panel</p>
                    </div>
                </div>
            </div>

            {/* Navigation */}
            <nav className="flex-1 py-4 overflow-y-auto">
                <div className="px-3 space-y-1">
                    {sidebarLinks.map((link) => {
                        const isActive = location.pathname === link.to ||
                            (link.to !== '/admin' && location.pathname.startsWith(link.to));
                        return (
                            <Link
                                key={link.to}
                                to={link.to}
                                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${isActive
                                        ? 'bg-violet-50 text-violet-700'
                                        : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                                    }`}
                            >
                                <link.icon className={`w-5 h-5 ${isActive ? 'text-violet-600' : 'text-gray-400'}`} />
                                {link.label}
                            </Link>
                        );
                    })}
                </div>
            </nav>

            {/* Admin profile & logout */}
            <div className="p-4 border-t border-gray-100">
                <div className="flex items-center gap-3 mb-3">
                    <div className="w-9 h-9 rounded-full bg-violet-100 flex items-center justify-center">
                        <span className="text-sm font-bold text-violet-600">
                            {profile?.full_name?.charAt(0) || 'A'}
                        </span>
                    </div>
                    <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">{profile?.full_name || 'Admin'}</p>
                        <p className="text-xs text-gray-500 truncate">{profile?.email}</p>
                    </div>
                </div>
                <button
                    onClick={signOut}
                    className="flex items-center gap-2 w-full px-3 py-2 rounded-lg text-sm text-red-600 hover:bg-red-50 transition-colors"
                >
                    <LogOut className="w-4 h-4" />
                    Sign Out
                </button>
            </div>
        </aside>
    );
}
