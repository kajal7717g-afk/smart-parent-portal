-- ============================================================
-- ParentCompass - Complete Database Setup with Admin System
-- Run this in: Supabase Dashboard > SQL Editor > New Query
-- ============================================================

-- ─────────────────────────────────────────────
-- 1. ENUMS
-- ─────────────────────────────────────────────
CREATE TYPE public.user_role AS ENUM ('admin', 'parent');
CREATE TYPE public.notification_type AS ENUM ('attendance', 'performance', 'ai_insight', 'general');
CREATE TYPE public.risk_level AS ENUM ('low', 'medium', 'high');
CREATE TYPE public.leave_status AS ENUM ('pending', 'approved', 'rejected');
CREATE TYPE public.homework_status AS ENUM ('pending', 'submitted', 'graded');


-- ─────────────────────────────────────────────
-- 2. TABLES
-- ─────────────────────────────────────────────

-- Profiles table (linked to Supabase auth users)
CREATE TABLE public.profiles (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT,
    avatar_url TEXT,
    role user_role NOT NULL DEFAULT 'parent',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Students table
CREATE TABLE public.students (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    parent_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    class TEXT NOT NULL,
    section TEXT,
    roll_number TEXT NOT NULL,
    avatar_url TEXT,
    date_of_birth DATE,
    gender TEXT,
    blood_group TEXT,
    address TEXT,
    emergency_contact TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Subjects table
CREATE TABLE public.subjects (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    code TEXT NOT NULL UNIQUE,
    teacher_name TEXT,
    class TEXT,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Attendance table
CREATE TABLE public.attendance (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('present', 'absent', 'late', 'excused')),
    remarks TEXT,
    marked_by UUID REFERENCES public.profiles(id),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    UNIQUE(student_id, date)
);

-- Marks table
CREATE TABLE public.marks (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
    subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
    exam_type TEXT NOT NULL,
    marks_obtained DECIMAL(5,2) NOT NULL,
    total_marks DECIMAL(5,2) NOT NULL,
    semester TEXT NOT NULL,
    exam_date DATE NOT NULL,
    remarks TEXT,
    entered_by UUID REFERENCES public.profiles(id),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- AI Predictions table
CREATE TABLE public.predictions (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
    subject_id UUID REFERENCES public.subjects(id) ON DELETE SET NULL,
    prediction_type TEXT NOT NULL,
    predicted_score DECIMAL(5,2),
    risk_level risk_level NOT NULL DEFAULT 'low',
    insight TEXT NOT NULL,
    recommendation TEXT,
    confidence DECIMAL(3,2),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Notifications table
CREATE TABLE public.notifications (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    parent_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    student_id UUID REFERENCES public.students(id) ON DELETE CASCADE,
    type notification_type NOT NULL DEFAULT 'general',
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    is_read BOOLEAN NOT NULL DEFAULT false,
    sent_by UUID REFERENCES public.profiles(id),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Homework table
CREATE TABLE public.homework (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
    class TEXT NOT NULL,
    section TEXT,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    due_date DATE NOT NULL,
    assigned_by UUID REFERENCES public.profiles(id),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Homework submissions
CREATE TABLE public.homework_submissions (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    homework_id UUID NOT NULL REFERENCES public.homework(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
    status homework_status NOT NULL DEFAULT 'pending',
    submission_text TEXT,
    grade TEXT,
    feedback TEXT,
    submitted_at TIMESTAMP WITH TIME ZONE,
    graded_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    UNIQUE(homework_id, student_id)
);

-- Leave applications
CREATE TABLE public.leave_applications (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
    parent_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    reason TEXT NOT NULL,
    status leave_status NOT NULL DEFAULT 'pending',
    admin_remarks TEXT,
    reviewed_by UUID REFERENCES public.profiles(id),
    reviewed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Announcements (school-wide)
CREATE TABLE public.announcements (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    target_class TEXT,
    target_section TEXT,
    is_urgent BOOLEAN NOT NULL DEFAULT false,
    created_by UUID REFERENCES public.profiles(id),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);


-- ─────────────────────────────────────────────
-- 3. HELPER FUNCTION: Check if user is admin
-- ─────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.profiles
        WHERE user_id = auth.uid() AND role = 'admin'
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public;


-- ─────────────────────────────────────────────
-- 4. ROW LEVEL SECURITY (RLS)
-- ─────────────────────────────────────────────
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.marks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.predictions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.homework ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.homework_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leave_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;

-- ── PROFILES ──
CREATE POLICY "Users can view own profile" ON public.profiles
    FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Admin can view all profiles" ON public.profiles
    FOR SELECT USING (public.is_admin());
CREATE POLICY "Users can update own profile" ON public.profiles
    FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own profile" ON public.profiles
    FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Admin can insert any profile" ON public.profiles
    FOR INSERT WITH CHECK (public.is_admin());
CREATE POLICY "Admin can update any profile" ON public.profiles
    FOR UPDATE USING (public.is_admin());

-- ── STUDENTS ──
CREATE POLICY "Parents can view own students" ON public.students
    FOR SELECT USING (parent_id IN (SELECT id FROM public.profiles WHERE user_id = auth.uid()));
CREATE POLICY "Admin can view all students" ON public.students
    FOR SELECT USING (public.is_admin());
CREATE POLICY "Admin can insert students" ON public.students
    FOR INSERT WITH CHECK (public.is_admin());
CREATE POLICY "Admin can update students" ON public.students
    FOR UPDATE USING (public.is_admin());
CREATE POLICY "Admin can delete students" ON public.students
    FOR DELETE USING (public.is_admin());

-- ── SUBJECTS ──
CREATE POLICY "Anyone authenticated can view subjects" ON public.subjects
    FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admin can insert subjects" ON public.subjects
    FOR INSERT WITH CHECK (public.is_admin());
CREATE POLICY "Admin can update subjects" ON public.subjects
    FOR UPDATE USING (public.is_admin());
CREATE POLICY "Admin can delete subjects" ON public.subjects
    FOR DELETE USING (public.is_admin());

-- ── ATTENDANCE ──
CREATE POLICY "Parents can view student attendance" ON public.attendance
    FOR SELECT USING (
        student_id IN (
            SELECT s.id FROM public.students s
            JOIN public.profiles p ON s.parent_id = p.id
            WHERE p.user_id = auth.uid()
        )
    );
CREATE POLICY "Admin can view all attendance" ON public.attendance
    FOR SELECT USING (public.is_admin());
CREATE POLICY "Admin can insert attendance" ON public.attendance
    FOR INSERT WITH CHECK (public.is_admin());
CREATE POLICY "Admin can update attendance" ON public.attendance
    FOR UPDATE USING (public.is_admin());
CREATE POLICY "Admin can delete attendance" ON public.attendance
    FOR DELETE USING (public.is_admin());

-- ── MARKS ──
CREATE POLICY "Parents can view student marks" ON public.marks
    FOR SELECT USING (
        student_id IN (
            SELECT s.id FROM public.students s
            JOIN public.profiles p ON s.parent_id = p.id
            WHERE p.user_id = auth.uid()
        )
    );
CREATE POLICY "Admin can view all marks" ON public.marks
    FOR SELECT USING (public.is_admin());
CREATE POLICY "Admin can insert marks" ON public.marks
    FOR INSERT WITH CHECK (public.is_admin());
CREATE POLICY "Admin can update marks" ON public.marks
    FOR UPDATE USING (public.is_admin());
CREATE POLICY "Admin can delete marks" ON public.marks
    FOR DELETE USING (public.is_admin());

-- ── PREDICTIONS ──
CREATE POLICY "Parents can view student predictions" ON public.predictions
    FOR SELECT USING (
        student_id IN (
            SELECT s.id FROM public.students s
            JOIN public.profiles p ON s.parent_id = p.id
            WHERE p.user_id = auth.uid()
        )
    );
CREATE POLICY "Admin can view all predictions" ON public.predictions
    FOR SELECT USING (public.is_admin());
CREATE POLICY "Admin can insert predictions" ON public.predictions
    FOR INSERT WITH CHECK (public.is_admin());

-- ── NOTIFICATIONS ──
CREATE POLICY "Parents can view own notifications" ON public.notifications
    FOR SELECT USING (parent_id IN (SELECT id FROM public.profiles WHERE user_id = auth.uid()));
CREATE POLICY "Parents can update own notifications" ON public.notifications
    FOR UPDATE USING (parent_id IN (SELECT id FROM public.profiles WHERE user_id = auth.uid()));
CREATE POLICY "Admin can view all notifications" ON public.notifications
    FOR SELECT USING (public.is_admin());
CREATE POLICY "Admin can insert notifications" ON public.notifications
    FOR INSERT WITH CHECK (public.is_admin());
CREATE POLICY "Admin can delete notifications" ON public.notifications
    FOR DELETE USING (public.is_admin());

-- ── HOMEWORK ──
CREATE POLICY "Anyone authenticated can view homework" ON public.homework
    FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admin can insert homework" ON public.homework
    FOR INSERT WITH CHECK (public.is_admin());
CREATE POLICY "Admin can update homework" ON public.homework
    FOR UPDATE USING (public.is_admin());
CREATE POLICY "Admin can delete homework" ON public.homework
    FOR DELETE USING (public.is_admin());

-- ── HOMEWORK SUBMISSIONS ──
CREATE POLICY "Parents can view own student submissions" ON public.homework_submissions
    FOR SELECT USING (
        student_id IN (
            SELECT s.id FROM public.students s
            JOIN public.profiles p ON s.parent_id = p.id
            WHERE p.user_id = auth.uid()
        )
    );
CREATE POLICY "Admin can view all submissions" ON public.homework_submissions
    FOR SELECT USING (public.is_admin());
CREATE POLICY "Admin can manage submissions" ON public.homework_submissions
    FOR ALL USING (public.is_admin());

-- ── LEAVE APPLICATIONS ──
CREATE POLICY "Parents can view own leave applications" ON public.leave_applications
    FOR SELECT USING (parent_id IN (SELECT id FROM public.profiles WHERE user_id = auth.uid()));
CREATE POLICY "Parents can insert leave applications" ON public.leave_applications
    FOR INSERT WITH CHECK (parent_id IN (SELECT id FROM public.profiles WHERE user_id = auth.uid()));
CREATE POLICY "Admin can view all leave applications" ON public.leave_applications
    FOR SELECT USING (public.is_admin());
CREATE POLICY "Admin can update leave applications" ON public.leave_applications
    FOR UPDATE USING (public.is_admin());

-- ── ANNOUNCEMENTS ──
CREATE POLICY "Anyone authenticated can view announcements" ON public.announcements
    FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admin can insert announcements" ON public.announcements
    FOR INSERT WITH CHECK (public.is_admin());
CREATE POLICY "Admin can update announcements" ON public.announcements
    FOR UPDATE USING (public.is_admin());
CREATE POLICY "Admin can delete announcements" ON public.announcements
    FOR DELETE USING (public.is_admin());


-- ─────────────────────────────────────────────
-- 5. FUNCTIONS & TRIGGERS
-- ─────────────────────────────────────────────

-- Auto-update updated_at timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER update_profiles_updated_at
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_students_updated_at
    BEFORE UPDATE ON public.students
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Auto-create profile when a new user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (user_id, full_name, email, role)
    VALUES (
        NEW.id,
        COALESCE(NEW.raw_user_meta_data->>'full_name', 'User'),
        NEW.email,
        COALESCE((NEW.raw_user_meta_data->>'role')::user_role, 'parent')
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();


-- ─────────────────────────────────────────────
-- 6. SEED DATA (Sample subjects)
-- ─────────────────────────────────────────────
INSERT INTO public.subjects (name, code, teacher_name, class) VALUES
    ('Mathematics',        'MATH101', 'Mr. Sharma',  '10th'),
    ('Science',            'SCI101',  'Ms. Patel',   '10th'),
    ('English',            'ENG101',  'Mrs. Gupta',  '10th'),
    ('Social Studies',     'SS101',   'Mr. Kumar',   '10th'),
    ('Hindi',              'HIN101',  'Ms. Verma',   '10th'),
    ('Computer Science',   'CS101',   'Mr. Singh',   '10th'),
    ('Physical Education', 'PE101',   'Mr. Rao',     '10th'),
    ('Mathematics',        'MATH901', 'Mr. Sharma',  '9th'),
    ('Science',            'SCI901',  'Ms. Patel',   '9th'),
    ('English',            'ENG901',  'Mrs. Gupta',  '9th'),
    ('Social Studies',     'SS901',   'Mr. Kumar',   '9th'),
    ('Hindi',              'HIN901',  'Ms. Verma',   '9th')
ON CONFLICT (code) DO NOTHING;

-- ============================================================
-- ✅ DONE! Now make your admin user:
-- After running this SQL, go to Supabase > Authentication > Users
-- Create your admin account, then run:
--
--   UPDATE public.profiles
--   SET role = 'admin'
--   WHERE email = 'your-admin-email@gmail.com';
--
-- ============================================================
