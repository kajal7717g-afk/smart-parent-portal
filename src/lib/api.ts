// API client for Python backend
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

// Token management
const TOKEN_KEY = 'auth_token';

export const getToken = (): string | null => {
    return localStorage.getItem(TOKEN_KEY);
};

export const setToken = (token: string): void => {
    localStorage.setItem(TOKEN_KEY, token);
};

export const removeToken = (): void => {
    localStorage.removeItem(TOKEN_KEY);
};

// API request helper
async function apiRequest<T>(
    endpoint: string,
    options: RequestInit = {}
): Promise<T> {
    const token = getToken();

    const headers: HeadersInit = {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
    };

    if (token) {
        (headers as Record<string, string>)['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...options,
        headers,
    });

    if (!response.ok) {
        const error = await response.json().catch(() => ({ detail: 'An error occurred' }));
        throw new Error(error.detail || `HTTP error! status: ${response.status}`);
    }

    return response.json();
}

// Types
export interface User {
    id: string;
    user_id: string;
    email: string;
    full_name: string;
    phone?: string;
    avatar_url?: string;
    created_at: string;
    updated_at: string;
}

export interface AuthResponse {
    access_token: string;
    token_type: string;
    user: User;
}

export interface Student {
    id: string;
    parent_id: string;
    name: string;
    roll_number: string;
    class_: string;
    section?: string;
    date_of_birth?: string;
    avatar_url?: string;
    created_at: string;
    updated_at: string;
}

export interface AttendanceRecord {
    id: string;
    student_id: string;
    date: string;
    status: string;
    created_at: string;
}

export interface AttendanceSummary {
    total_days: number;
    present_days: number;
    absent_days: number;
    late_days: number;
    percentage: number;
    monthly_data: { month: string; present: number; absent: number; total: number }[];
    recent_records: AttendanceRecord[];
}

export interface MarksRecord {
    id: string;
    student_id: string;
    subject_id: string;
    marks_obtained: number;
    total_marks: number;
    exam_type: string;
    exam_date: string;
    semester: string;
    created_at: string;
}

export interface MarksSummary {
    overall_grade: string;
    overall_percentage: number;
    semester_data: { semester: string; percentage: number }[];
    subject_wise: { subject: string; marks: number; total: number; grade: string }[];
}

export interface Subject {
    id: string;
    name: string;
    code: string;
    teacher_name?: string;
    created_at: string;
}

export interface Notification {
    id: string;
    parent_id: string;
    student_id?: string;
    title: string;
    message: string;
    type: 'attendance' | 'performance' | 'ai_insight' | 'general';
    is_read: boolean;
    created_at: string;
}

export interface Prediction {
    id: string;
    student_id: string;
    subject_id?: string;
    prediction_type: string;
    insight: string;
    recommendation?: string;
    predicted_score?: number;
    risk_level: 'low' | 'medium' | 'high';
    confidence?: number;
    created_at: string;
}

// Auth API
export const authApi = {
    register: (data: { email: string; password: string; full_name: string; phone?: string }) =>
        apiRequest<AuthResponse>('/api/auth/register', {
            method: 'POST',
            body: JSON.stringify(data),
        }),

    login: (data: { email: string; password: string }) =>
        apiRequest<AuthResponse>('/api/auth/login', {
            method: 'POST',
            body: JSON.stringify(data),
        }),

    logout: () =>
        apiRequest<{ message: string }>('/api/auth/logout', {
            method: 'POST',
        }),

    me: () => apiRequest<User>('/api/auth/me'),
};

// Students API
export const studentsApi = {
    list: () => apiRequest<Student[]>('/api/students'),

    get: (id: string) => apiRequest<Student>(`/api/students/${id}`),

    create: (data: { name: string; roll_number: string; class_: string; section?: string }) =>
        apiRequest<Student>('/api/students', {
            method: 'POST',
            body: JSON.stringify(data),
        }),
};

// Attendance API
export const attendanceApi = {
    list: (studentId: string) =>
        apiRequest<AttendanceRecord[]>(`/api/students/${studentId}/attendance`),

    summary: (studentId: string) =>
        apiRequest<AttendanceSummary>(`/api/students/${studentId}/attendance/summary`),
};

// Marks API
export const marksApi = {
    list: (studentId: string) =>
        apiRequest<MarksRecord[]>(`/api/students/${studentId}/marks`),

    summary: (studentId: string) =>
        apiRequest<MarksSummary>(`/api/students/${studentId}/marks/summary`),
};

// Subjects API
export const subjectsApi = {
    list: () => apiRequest<Subject[]>('/api/subjects'),

    get: (id: string) => apiRequest<Subject>(`/api/subjects/${id}`),
};

// Notifications API
export const notificationsApi = {
    list: () => apiRequest<Notification[]>('/api/notifications'),

    unread: () => apiRequest<Notification[]>('/api/notifications/unread'),

    markAsRead: (id: string) =>
        apiRequest<Notification>(`/api/notifications/${id}/read`, {
            method: 'PATCH',
        }),

    markAllAsRead: () =>
        apiRequest<{ message: string }>('/api/notifications/mark-all-read', {
            method: 'POST',
        }),
};

// Predictions API
export const predictionsApi = {
    list: (studentId: string) =>
        apiRequest<Prediction[]>(`/api/students/${studentId}/predictions`),
};

// Health check
export const healthCheck = () => apiRequest<{ status: string }>('/api/health');
