-- ============================================================
-- ILYON ACADEMY MANAGEMENT SYSTEM
-- PostgreSQL schema for Neon
-- Version: 1.0
-- Run this script in the Neon SQL Editor on an empty database.
--
-- Design notes:
-- 1. One PostgreSQL database for all Ilyon branches.
-- 2. branch_id scopes branch-level operational records.
-- 3. Payments are recorded and verified manually.
-- 4. A parent account can be linked to multiple students.
-- 5. A tutor can be assigned to multiple branches.
-- 6. Flexible tutor compensation methods are supported.
-- 7. Clinic visits support flexible student arrival times.
-- ============================================================

BEGIN;

-- ---------- Reusable trigger function ----------
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

-- ---------- A. Organization and branches ----------
CREATE TABLE organization_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_name VARCHAR(180) NOT NULL DEFAULT 'Ilyon Academy',
    legal_name VARCHAR(180),
    logo_file_id UUID,
    email VARCHAR(180),
    phone VARCHAR(40),
    whatsapp VARCHAR(40),
    website_url TEXT,
    address TEXT,
    city VARCHAR(100),
    province VARCHAR(100),
    postal_code VARCHAR(20),
    timezone VARCHAR(60) NOT NULL DEFAULT 'Asia/Jakarta',
    currency CHAR(3) NOT NULL DEFAULT 'IDR',
    settings JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE branches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    branch_code VARCHAR(30) NOT NULL UNIQUE,
    branch_name VARCHAR(150) NOT NULL,
    phone VARCHAR(40),
    whatsapp VARCHAR(40),
    email VARCHAR(180),
    address TEXT,
    city VARCHAR(100),
    province VARCHAR(100),
    postal_code VARCHAR(20),
    is_head_office BOOLEAN NOT NULL DEFAULT FALSE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    opened_at DATE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE branch_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    branch_id UUID NOT NULL UNIQUE REFERENCES branches(id) ON DELETE CASCADE,
    settings JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------- B. Authentication, roles, permissions ----------
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(180) UNIQUE,
    phone VARCHAR(40) UNIQUE,
    password_hash TEXT NOT NULL,
    full_name VARCHAR(180) NOT NULL,
    avatar_file_id UUID,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    email_verified_at TIMESTAMPTZ,
    phone_verified_at TIMESTAMPTZ,
    last_login_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (email IS NOT NULL OR phone IS NOT NULL)
);

CREATE TABLE roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    role_code VARCHAR(40) NOT NULL UNIQUE,
    role_name VARCHAR(100) NOT NULL,
    description TEXT,
    is_system_role BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE permissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    permission_code VARCHAR(100) NOT NULL UNIQUE,
    permission_name VARCHAR(150) NOT NULL,
    module VARCHAR(80) NOT NULL,
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE role_permissions (
    role_id UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    permission_id UUID NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (role_id, permission_id)
);

-- branch_id NULL means organization-wide role assignment.
CREATE TABLE user_branch_roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role_id UUID NOT NULL REFERENCES roles(id) ON DELETE RESTRICT,
    branch_id UUID REFERENCES branches(id) ON DELETE CASCADE,
    assigned_by UUID REFERENCES users(id) ON DELETE SET NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, role_id, branch_id)
);

CREATE TABLE user_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    session_token_hash TEXT NOT NULL UNIQUE,
    ip_address INET,
    user_agent TEXT,
    expires_at TIMESTAMPTZ NOT NULL,
    revoked_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE password_reset_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ NOT NULL,
    used_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------- C. Students and parents ----------
CREATE TABLE students (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_code VARCHAR(40) NOT NULL UNIQUE,
    primary_branch_id UUID REFERENCES branches(id) ON DELETE SET NULL,
    full_name VARCHAR(180) NOT NULL,
    nickname VARCHAR(100),
    gender VARCHAR(20) CHECK (gender IN ('male','female','other','unspecified')),
    birth_date DATE,
    school_name VARCHAR(180),
    school_grade VARCHAR(80),
    school_dismissal_time TIME,
    address TEXT,
    city VARCHAR(100),
    province VARCHAR(100),
    student_phone VARCHAR(40),
    notes TEXT,
    status VARCHAR(30) NOT NULL DEFAULT 'active'
        CHECK (status IN ('active','inactive','graduated','transferred','withdrawn')),
    photo_file_id UUID,
    created_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

CREATE TABLE parents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID UNIQUE REFERENCES users(id) ON DELETE SET NULL,
    full_name VARCHAR(180) NOT NULL,
    relationship_label VARCHAR(50),
    phone VARCHAR(40),
    whatsapp VARCHAR(40),
    email VARCHAR(180),
    address TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE student_parents (
    student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    parent_id UUID NOT NULL REFERENCES parents(id) ON DELETE CASCADE,
    is_primary_contact BOOLEAN NOT NULL DEFAULT FALSE,
    can_view_progress BOOLEAN NOT NULL DEFAULT TRUE,
    can_receive_notifications BOOLEAN NOT NULL DEFAULT TRUE,
    relationship_label VARCHAR(50),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (student_id, parent_id)
);

CREATE TABLE student_branch_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    from_branch_id UUID REFERENCES branches(id) ON DELETE SET NULL,
    to_branch_id UUID NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
    effective_date DATE NOT NULL DEFAULT CURRENT_DATE,
    reason TEXT,
    recorded_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------- D. Tutors and staff ----------
CREATE TABLE tutor_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    tutor_code VARCHAR(40) UNIQUE,
    education_level VARCHAR(100),
    education_major VARCHAR(150),
    experience_years NUMERIC(4,1) CHECK (experience_years >= 0),
    expertise TEXT[],
    employment_status VARCHAR(30) NOT NULL DEFAULT 'active'
        CHECK (employment_status IN ('active','inactive','resigned','on_leave')),
    join_date DATE,
    emergency_contact_name VARCHAR(180),
    emergency_contact_phone VARCHAR(40),
    address TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE tutor_branch_assignments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tutor_id UUID NOT NULL REFERENCES tutor_profiles(id) ON DELETE CASCADE,
    branch_id UUID NOT NULL REFERENCES branches(id) ON DELETE CASCADE,
    assigned_from DATE NOT NULL DEFAULT CURRENT_DATE,
    assigned_until DATE,
    is_primary BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (tutor_id, branch_id, assigned_from),
    CHECK (assigned_until IS NULL OR assigned_until >= assigned_from)
);

CREATE TABLE staff_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    staff_code VARCHAR(40) UNIQUE,
    job_title VARCHAR(120),
    employment_status VARCHAR(30) NOT NULL DEFAULT 'active'
        CHECK (employment_status IN ('active','inactive','resigned','on_leave')),
    join_date DATE,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------- E. Programs, subjects, classes and schedules ----------
CREATE TABLE programs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    program_code VARCHAR(40) NOT NULL UNIQUE,
    program_name VARCHAR(150) NOT NULL,
    delivery_type VARCHAR(30) NOT NULL
        CHECK (delivery_type IN ('onsite','visit','online','other')),
    program_model VARCHAR(40) NOT NULL
        CHECK (program_model IN ('daily_clinic','monthly_regular','private','small_group','special_course','custom')),
    description TEXT,
    default_duration_minutes INTEGER CHECK (default_duration_minutes > 0),
    default_price NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (default_price >= 0),
    billing_period VARCHAR(30) NOT NULL DEFAULT 'per_session'
        CHECK (billing_period IN ('per_session','weekly','monthly','package','custom')),
    min_students INTEGER CHECK (min_students IS NULL OR min_students >= 1),
    max_students INTEGER CHECK (max_students IS NULL OR max_students >= 1),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (max_students IS NULL OR min_students IS NULL OR max_students >= min_students)
);

CREATE TABLE subjects (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    subject_code VARCHAR(40) NOT NULL UNIQUE,
    subject_name VARCHAR(120) NOT NULL,
    description TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE program_subjects (
    program_id UUID NOT NULL REFERENCES programs(id) ON DELETE CASCADE,
    subject_id UUID NOT NULL REFERENCES subjects(id) ON DELETE RESTRICT,
    is_required BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (program_id, subject_id)
);

CREATE TABLE student_enrollments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id UUID NOT NULL REFERENCES students(id) ON DELETE RESTRICT,
    branch_id UUID NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
    program_id UUID NOT NULL REFERENCES programs(id) ON DELETE RESTRICT,
    start_date DATE NOT NULL DEFAULT CURRENT_DATE,
    end_date DATE,
    status VARCHAR(30) NOT NULL DEFAULT 'active'
        CHECK (status IN ('pending','active','paused','completed','cancelled')),
    agreed_price NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (agreed_price >= 0),
    billing_period VARCHAR(30),
    notes TEXT,
    created_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (end_date IS NULL OR end_date >= start_date)
);

CREATE TABLE classes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    branch_id UUID NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
    program_id UUID NOT NULL REFERENCES programs(id) ON DELETE RESTRICT,
    class_code VARCHAR(40),
    class_name VARCHAR(150) NOT NULL,
    subject_id UUID REFERENCES subjects(id) ON DELETE SET NULL,
    location TEXT,
    capacity INTEGER CHECK (capacity IS NULL OR capacity >= 1),
    status VARCHAR(30) NOT NULL DEFAULT 'active'
        CHECK (status IN ('active','inactive','completed')),
    start_date DATE,
    end_date DATE,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (branch_id, class_code)
);

CREATE TABLE class_members (
    class_id UUID NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES students(id) ON DELETE RESTRICT,
    enrollment_id UUID REFERENCES student_enrollments(id) ON DELETE SET NULL,
    joined_at DATE NOT NULL DEFAULT CURRENT_DATE,
    left_at DATE,
    status VARCHAR(30) NOT NULL DEFAULT 'active'
        CHECK (status IN ('active','completed','left')),
    PRIMARY KEY (class_id, student_id),
    CHECK (left_at IS NULL OR left_at >= joined_at)
);

CREATE TABLE class_tutors (
    class_id UUID NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
    tutor_id UUID NOT NULL REFERENCES tutor_profiles(id) ON DELETE RESTRICT,
    assigned_from DATE NOT NULL DEFAULT CURRENT_DATE,
    assigned_until DATE,
    is_primary BOOLEAN NOT NULL DEFAULT FALSE,
    PRIMARY KEY (class_id, tutor_id, assigned_from),
    CHECK (assigned_until IS NULL OR assigned_until >= assigned_from)
);

CREATE TABLE schedules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    branch_id UUID NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
    class_id UUID REFERENCES classes(id) ON DELETE SET NULL,
    program_id UUID NOT NULL REFERENCES programs(id) ON DELETE RESTRICT,
    subject_id UUID REFERENCES subjects(id) ON DELETE SET NULL,
    tutor_id UUID REFERENCES tutor_profiles(id) ON DELETE SET NULL,
    schedule_title VARCHAR(180),
    day_of_week SMALLINT CHECK (day_of_week BETWEEN 0 AND 6),
    start_time TIME,
    end_time TIME,
    start_date DATE,
    end_date DATE,
    location TEXT,
    is_flexible BOOLEAN NOT NULL DEFAULT FALSE,
    status VARCHAR(30) NOT NULL DEFAULT 'active'
        CHECK (status IN ('active','cancelled','completed')),
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (start_time IS NULL OR end_time IS NULL OR end_time > start_time),
    CHECK (start_date IS NULL OR end_date IS NULL OR end_date >= start_date)
);

-- ---------- F. Attendance and clinic visits ----------
CREATE TABLE attendance_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    branch_id UUID NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
    schedule_id UUID REFERENCES schedules(id) ON DELETE SET NULL,
    class_id UUID REFERENCES classes(id) ON DELETE SET NULL,
    session_date DATE NOT NULL DEFAULT CURRENT_DATE,
    start_time TIMESTAMPTZ,
    end_time TIMESTAMPTZ,
    session_type VARCHAR(30) NOT NULL DEFAULT 'scheduled'
        CHECK (session_type IN ('scheduled','clinic','private','small_group','makeup','other')),
    status VARCHAR(30) NOT NULL DEFAULT 'open'
        CHECK (status IN ('open','completed','cancelled')),
    notes TEXT,
    created_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (end_time IS NULL OR start_time IS NULL OR end_time >= start_time)
);

CREATE TABLE student_attendance (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID NOT NULL REFERENCES attendance_sessions(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES students(id) ON DELETE RESTRICT,
    status VARCHAR(20) NOT NULL
        CHECK (status IN ('present','late','sick','permission','absent')),
    check_in_at TIMESTAMPTZ,
    check_out_at TIMESTAMPTZ,
    note TEXT,
    recorded_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (session_id, student_id),
    CHECK (check_out_at IS NULL OR check_in_at IS NULL OR check_out_at >= check_in_at)
);

CREATE TABLE tutor_attendance (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    branch_id UUID NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
    tutor_id UUID NOT NULL REFERENCES tutor_profiles(id) ON DELETE RESTRICT,
    attendance_date DATE NOT NULL DEFAULT CURRENT_DATE,
    check_in_at TIMESTAMPTZ,
    check_out_at TIMESTAMPTZ,
    status VARCHAR(20) NOT NULL
        CHECK (status IN ('present','late','sick','permission','absent')),
    note TEXT,
    recorded_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (tutor_id, attendance_date),
    CHECK (check_out_at IS NULL OR check_in_at IS NULL OR check_out_at >= check_in_at)
);

CREATE TABLE clinic_visits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    branch_id UUID NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
    student_id UUID NOT NULL REFERENCES students(id) ON DELETE RESTRICT,
    enrollment_id UUID REFERENCES student_enrollments(id) ON DELETE SET NULL,
    visit_date DATE NOT NULL DEFAULT CURRENT_DATE,
    check_in_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    check_out_at TIMESTAMPTZ,
    tutor_id UUID REFERENCES tutor_profiles(id) ON DELETE SET NULL,
    subject_id UUID REFERENCES subjects(id) ON DELETE SET NULL,
    learning_summary TEXT,
    status VARCHAR(20) NOT NULL DEFAULT 'completed'
        CHECK (status IN ('in_progress','completed','cancelled')),
    recorded_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (check_out_at IS NULL OR check_out_at >= check_in_at)
);

-- ---------- G. Invoices, payments and finance ----------
CREATE TABLE invoices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    invoice_number VARCHAR(50) NOT NULL UNIQUE,
    branch_id UUID NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
    student_id UUID NOT NULL REFERENCES students(id) ON DELETE RESTRICT,
    parent_id UUID REFERENCES parents(id) ON DELETE SET NULL,
    enrollment_id UUID REFERENCES student_enrollments(id) ON DELETE SET NULL,
    issue_date DATE NOT NULL DEFAULT CURRENT_DATE,
    due_date DATE,
    period_start DATE,
    period_end DATE,
    subtotal NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (subtotal >= 0),
    discount_amount NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (discount_amount >= 0),
    total_amount NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (total_amount >= 0),
    paid_amount NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (paid_amount >= 0),
    status VARCHAR(30) NOT NULL DEFAULT 'unpaid'
        CHECK (status IN ('draft','unpaid','partial','paid','overdue','cancelled')),
    notes TEXT,
    created_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (due_date IS NULL OR due_date >= issue_date),
    CHECK (paid_amount <= total_amount)
);

CREATE TABLE invoice_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    invoice_id UUID NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
    description VARCHAR(240) NOT NULL,
    quantity NUMERIC(12,2) NOT NULL DEFAULT 1 CHECK (quantity > 0),
    unit_price NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (unit_price >= 0),
    line_total NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (line_total >= 0),
    enrollment_id UUID REFERENCES student_enrollments(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    payment_number VARCHAR(50) NOT NULL UNIQUE,
    invoice_id UUID NOT NULL REFERENCES invoices(id) ON DELETE RESTRICT,
    branch_id UUID NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
    student_id UUID NOT NULL REFERENCES students(id) ON DELETE RESTRICT,
    amount NUMERIC(14,2) NOT NULL CHECK (amount > 0),
    payment_method VARCHAR(30) NOT NULL DEFAULT 'bank_transfer'
        CHECK (payment_method IN ('cash','bank_transfer','e_wallet','other')),
    paid_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    reference_number VARCHAR(120),
    status VARCHAR(30) NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending','verified','rejected','refunded')),
    submitted_by UUID REFERENCES users(id) ON DELETE SET NULL,
    verified_by UUID REFERENCES users(id) ON DELETE SET NULL,
    verified_at TIMESTAMPTZ,
    verification_note TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (verified_at IS NULL OR verified_at >= paid_at)
);

CREATE TABLE payment_proofs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    payment_id UUID NOT NULL REFERENCES payments(id) ON DELETE CASCADE,
    file_id UUID,
    file_url TEXT,
    original_file_name VARCHAR(255),
    mime_type VARCHAR(120),
    uploaded_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (file_id IS NOT NULL OR file_url IS NOT NULL)
);

CREATE TABLE expense_categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    category_name VARCHAR(120) NOT NULL UNIQUE,
    description TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE expenses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    expense_number VARCHAR(50) UNIQUE,
    branch_id UUID NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
    category_id UUID REFERENCES expense_categories(id) ON DELETE SET NULL,
    expense_date DATE NOT NULL DEFAULT CURRENT_DATE,
    description TEXT NOT NULL,
    amount NUMERIC(14,2) NOT NULL CHECK (amount > 0),
    payment_method VARCHAR(30)
        CHECK (payment_method IN ('cash','bank_transfer','e_wallet','other')),
    receipt_file_id UUID,
    recorded_by UUID REFERENCES users(id) ON DELETE SET NULL,
    approved_by UUID REFERENCES users(id) ON DELETE SET NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'approved'
        CHECK (status IN ('draft','pending','approved','rejected')),
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE tutor_compensation_rules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tutor_id UUID NOT NULL REFERENCES tutor_profiles(id) ON DELETE CASCADE,
    branch_id UUID REFERENCES branches(id) ON DELETE CASCADE,
    compensation_type VARCHAR(30) NOT NULL
        CHECK (compensation_type IN ('monthly_fixed','per_session','per_student','mixed')),
    fixed_amount NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (fixed_amount >= 0),
    per_session_amount NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (per_session_amount >= 0),
    per_student_amount NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (per_student_amount >= 0),
    effective_from DATE NOT NULL DEFAULT CURRENT_DATE,
    effective_until DATE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (effective_until IS NULL OR effective_until >= effective_from)
);

CREATE TABLE tutor_payroll (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    payroll_number VARCHAR(50) NOT NULL UNIQUE,
    branch_id UUID NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
    tutor_id UUID NOT NULL REFERENCES tutor_profiles(id) ON DELETE RESTRICT,
    period_start DATE NOT NULL,
    period_end DATE NOT NULL,
    base_amount NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (base_amount >= 0),
    adjustment_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
    deduction_amount NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (deduction_amount >= 0),
    total_amount NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (total_amount >= 0),
    status VARCHAR(20) NOT NULL DEFAULT 'draft'
        CHECK (status IN ('draft','approved','paid','cancelled')),
    paid_at TIMESTAMPTZ,
    approved_by UUID REFERENCES users(id) ON DELETE SET NULL,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (period_end >= period_start)
);

CREATE TABLE tutor_payroll_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    payroll_id UUID NOT NULL REFERENCES tutor_payroll(id) ON DELETE CASCADE,
    description VARCHAR(240) NOT NULL,
    quantity NUMERIC(12,2) NOT NULL DEFAULT 1 CHECK (quantity > 0),
    unit_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
    total_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
    source_session_id UUID REFERENCES attendance_sessions(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------- H. Curriculum, learning and progress ----------
CREATE TABLE curriculum_levels (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    subject_id UUID NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
    level_code VARCHAR(40) NOT NULL,
    level_name VARCHAR(120) NOT NULL,
    level_order INTEGER NOT NULL DEFAULT 1 CHECK (level_order > 0),
    description TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (subject_id, level_code),
    UNIQUE (subject_id, level_order)
);

CREATE TABLE curriculum_materials (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    level_id UUID NOT NULL REFERENCES curriculum_levels(id) ON DELETE CASCADE,
    material_title VARCHAR(180) NOT NULL,
    material_description TEXT,
    material_order INTEGER NOT NULL DEFAULT 1 CHECK (material_order > 0),
    content TEXT,
    attachment_file_id UUID,
    estimated_duration_minutes INTEGER CHECK (estimated_duration_minutes > 0),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (level_id, material_order)
);

CREATE TABLE learning_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    branch_id UUID NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
    student_id UUID NOT NULL REFERENCES students(id) ON DELETE RESTRICT,
    tutor_id UUID REFERENCES tutor_profiles(id) ON DELETE SET NULL,
    session_id UUID REFERENCES attendance_sessions(id) ON DELETE SET NULL,
    clinic_visit_id UUID REFERENCES clinic_visits(id) ON DELETE SET NULL,
    subject_id UUID REFERENCES subjects(id) ON DELETE SET NULL,
    material_id UUID REFERENCES curriculum_materials(id) ON DELETE SET NULL,
    learning_date DATE NOT NULL DEFAULT CURRENT_DATE,
    topic VARCHAR(180),
    activity_notes TEXT,
    strengths TEXT,
    difficulties TEXT,
    follow_up TEXT,
    score NUMERIC(6,2),
    max_score NUMERIC(6,2),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (score IS NULL OR score >= 0),
    CHECK (max_score IS NULL OR max_score > 0),
    CHECK (score IS NULL OR max_score IS NULL OR score <= max_score)
);

CREATE TABLE assessments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    branch_id UUID NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
    subject_id UUID NOT NULL REFERENCES subjects(id) ON DELETE RESTRICT,
    level_id UUID REFERENCES curriculum_levels(id) ON DELETE SET NULL,
    assessment_name VARCHAR(180) NOT NULL,
    assessment_type VARCHAR(30) NOT NULL DEFAULT 'test'
        CHECK (assessment_type IN ('quiz','test','exam','practice','review','other')),
    assessment_date DATE,
    max_score NUMERIC(8,2) NOT NULL DEFAULT 100 CHECK (max_score > 0),
    description TEXT,
    created_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE assessment_scores (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    assessment_id UUID NOT NULL REFERENCES assessments(id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES students(id) ON DELETE RESTRICT,
    score NUMERIC(8,2) NOT NULL CHECK (score >= 0),
    feedback TEXT,
    assessed_by UUID REFERENCES users(id) ON DELETE SET NULL,
    assessed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (assessment_id, student_id)
);

CREATE TABLE student_progress (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id UUID NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    subject_id UUID NOT NULL REFERENCES subjects(id) ON DELETE RESTRICT,
    level_id UUID REFERENCES curriculum_levels(id) ON DELETE SET NULL,
    progress_status VARCHAR(30) NOT NULL DEFAULT 'in_progress'
        CHECK (progress_status IN ('not_started','in_progress','mastered','needs_review')),
    progress_percent NUMERIC(5,2) CHECK (progress_percent BETWEEN 0 AND 100),
    started_at DATE,
    completed_at DATE,
    updated_by UUID REFERENCES users(id) ON DELETE SET NULL,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE progress_reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    branch_id UUID NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
    student_id UUID NOT NULL REFERENCES students(id) ON DELETE RESTRICT,
    parent_id UUID REFERENCES parents(id) ON DELETE SET NULL,
    tutor_id UUID REFERENCES tutor_profiles(id) ON DELETE SET NULL,
    report_period_start DATE NOT NULL,
    report_period_end DATE NOT NULL,
    report_title VARCHAR(180),
    academic_summary TEXT,
    behavior_summary TEXT,
    recommendations TEXT,
    published_at TIMESTAMPTZ,
    created_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (report_period_end >= report_period_start)
);

-- ---------- I. Announcements and notifications ----------
CREATE TABLE announcements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    branch_id UUID REFERENCES branches(id) ON DELETE CASCADE,
    title VARCHAR(180) NOT NULL,
    body TEXT NOT NULL,
    audience VARCHAR(30) NOT NULL DEFAULT 'all'
        CHECK (audience IN ('all','admin','tutor','parent','student')),
    publish_from TIMESTAMPTZ,
    publish_until TIMESTAMPTZ,
    is_published BOOLEAN NOT NULL DEFAULT FALSE,
    created_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (publish_until IS NULL OR publish_from IS NULL OR publish_until >= publish_from)
);

CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    branch_id UUID REFERENCES branches(id) ON DELETE CASCADE,
    title VARCHAR(180) NOT NULL,
    message TEXT NOT NULL,
    notification_type VARCHAR(50),
    reference_table VARCHAR(80),
    reference_id UUID,
    read_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE notification_reads (
    notification_id UUID NOT NULL REFERENCES notifications(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    read_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (notification_id, user_id)
);

-- ---------- J. Registration and public website ----------
CREATE TABLE registration_leads (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    branch_id UUID REFERENCES branches(id) ON DELETE SET NULL,
    student_name VARCHAR(180) NOT NULL,
    birth_date DATE,
    school_name VARCHAR(180),
    school_grade VARCHAR(80),
    parent_name VARCHAR(180) NOT NULL,
    parent_phone VARCHAR(40) NOT NULL,
    parent_email VARCHAR(180),
    address TEXT,
    program_id UUID REFERENCES programs(id) ON DELETE SET NULL,
    preferred_schedule TEXT,
    notes TEXT,
    status VARCHAR(30) NOT NULL DEFAULT 'new'
        CHECK (status IN ('new','contacted','trial','accepted','rejected','converted')),
    converted_student_id UUID REFERENCES students(id) ON DELETE SET NULL,
    handled_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE registration_documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    registration_lead_id UUID NOT NULL REFERENCES registration_leads(id) ON DELETE CASCADE,
    file_id UUID,
    file_url TEXT,
    document_type VARCHAR(80),
    original_file_name VARCHAR(255),
    uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (file_id IS NOT NULL OR file_url IS NOT NULL)
);

CREATE TABLE website_content (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    content_type VARCHAR(40) NOT NULL
        CHECK (content_type IN ('page','article','program_info','about','faq','other')),
    slug VARCHAR(180) NOT NULL UNIQUE,
    title VARCHAR(220) NOT NULL,
    excerpt TEXT,
    body TEXT,
    cover_file_id UUID,
    status VARCHAR(20) NOT NULL DEFAULT 'draft'
        CHECK (status IN ('draft','published','archived')),
    published_at TIMESTAMPTZ,
    created_by UUID REFERENCES users(id) ON DELETE SET NULL,
    updated_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE gallery (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    branch_id UUID REFERENCES branches(id) ON DELETE SET NULL,
    title VARCHAR(180),
    description TEXT,
    file_id UUID,
    file_url TEXT,
    display_order INTEGER NOT NULL DEFAULT 0,
    is_published BOOLEAN NOT NULL DEFAULT TRUE,
    uploaded_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (file_id IS NOT NULL OR file_url IS NOT NULL)
);

-- ---------- K. File metadata ----------
CREATE TABLE files (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    uploaded_by UUID REFERENCES users(id) ON DELETE SET NULL,
    storage_provider VARCHAR(50) NOT NULL DEFAULT 'external',
    storage_key TEXT,
    file_url TEXT,
    original_file_name VARCHAR(255) NOT NULL,
    stored_file_name VARCHAR(255),
    mime_type VARCHAR(150),
    file_size_bytes BIGINT CHECK (file_size_bytes IS NULL OR file_size_bytes >= 0),
    checksum_sha256 VARCHAR(64),
    is_private BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (storage_key IS NOT NULL OR file_url IS NOT NULL)
);

-- Add file foreign keys after files table exists.
ALTER TABLE organization_settings
    ADD CONSTRAINT fk_org_logo_file FOREIGN KEY (logo_file_id) REFERENCES files(id) ON DELETE SET NULL;
ALTER TABLE users
    ADD CONSTRAINT fk_users_avatar_file FOREIGN KEY (avatar_file_id) REFERENCES files(id) ON DELETE SET NULL;
ALTER TABLE students
    ADD CONSTRAINT fk_students_photo_file FOREIGN KEY (photo_file_id) REFERENCES files(id) ON DELETE SET NULL;
ALTER TABLE expenses
    ADD CONSTRAINT fk_expenses_receipt_file FOREIGN KEY (receipt_file_id) REFERENCES files(id) ON DELETE SET NULL;
ALTER TABLE curriculum_materials
    ADD CONSTRAINT fk_material_attachment_file FOREIGN KEY (attachment_file_id) REFERENCES files(id) ON DELETE SET NULL;
ALTER TABLE learning_records
    ADD CONSTRAINT fk_learning_attachment_placeholder FOREIGN KEY (material_id) REFERENCES curriculum_materials(id) ON DELETE SET NULL;
ALTER TABLE payment_proofs
    ADD CONSTRAINT fk_payment_proof_file FOREIGN KEY (file_id) REFERENCES files(id) ON DELETE SET NULL;
ALTER TABLE registration_documents
    ADD CONSTRAINT fk_registration_document_file FOREIGN KEY (file_id) REFERENCES files(id) ON DELETE SET NULL;
ALTER TABLE website_content
    ADD CONSTRAINT fk_website_cover_file FOREIGN KEY (cover_file_id) REFERENCES files(id) ON DELETE SET NULL;
ALTER TABLE gallery
    ADD CONSTRAINT fk_gallery_file FOREIGN KEY (file_id) REFERENCES files(id) ON DELETE SET NULL;

-- ---------- L. Audit and system configuration ----------
CREATE TABLE audit_logs (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    branch_id UUID REFERENCES branches(id) ON DELETE SET NULL,
    action VARCHAR(100) NOT NULL,
    entity_table VARCHAR(100),
    entity_id UUID,
    old_values JSONB,
    new_values JSONB,
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE system_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    setting_key VARCHAR(150) NOT NULL UNIQUE,
    setting_value JSONB NOT NULL DEFAULT '{}'::jsonb,
    description TEXT,
    updated_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------- Indexes for common queries ----------
CREATE INDEX idx_students_branch_status ON students(primary_branch_id, status) WHERE deleted_at IS NULL;
CREATE INDEX idx_students_name ON students USING gin (to_tsvector('simple', full_name));
CREATE INDEX idx_student_parents_parent ON student_parents(parent_id);
CREATE INDEX idx_enrollments_student_status ON student_enrollments(student_id, status);
CREATE INDEX idx_enrollments_branch ON student_enrollments(branch_id);
CREATE INDEX idx_tutor_branch_branch ON tutor_branch_assignments(branch_id);
CREATE INDEX idx_schedules_branch_date ON schedules(branch_id, start_date, status);
CREATE INDEX idx_attendance_sessions_branch_date ON attendance_sessions(branch_id, session_date);
CREATE INDEX idx_student_attendance_student ON student_attendance(student_id, created_at DESC);
CREATE INDEX idx_clinic_visits_branch_date ON clinic_visits(branch_id, visit_date);
CREATE INDEX idx_clinic_visits_student_date ON clinic_visits(student_id, visit_date DESC);
CREATE INDEX idx_invoices_branch_status ON invoices(branch_id, status);
CREATE INDEX idx_invoices_student_date ON invoices(student_id, issue_date DESC);
CREATE INDEX idx_payments_invoice_status ON payments(invoice_id, status);
CREATE INDEX idx_expenses_branch_date ON expenses(branch_id, expense_date DESC);
CREATE INDEX idx_learning_records_student_date ON learning_records(student_id, learning_date DESC);
CREATE INDEX idx_progress_reports_student_period ON progress_reports(student_id, report_period_end DESC);
CREATE INDEX idx_notifications_user_created ON notifications(user_id, created_at DESC);
CREATE INDEX idx_audit_logs_user_created ON audit_logs(user_id, created_at DESC);
CREATE INDEX idx_audit_logs_entity ON audit_logs(entity_table, entity_id);

-- ---------- updated_at triggers ----------
DO $$
DECLARE
    t TEXT;
BEGIN
    FOREACH t IN ARRAY ARRAY[
        'organization_settings','branches','branch_settings','users','students',
        'parents','tutor_profiles','staff_profiles','programs','student_enrollments',
        'classes','schedules','invoices','expenses','curriculum_materials',
        'learning_records','student_progress','announcements','registration_leads',
        'website_content','system_settings'
    ]
    LOOP
        EXECUTE format(
            'CREATE TRIGGER %I BEFORE UPDATE ON %I FOR EACH ROW EXECUTE FUNCTION set_updated_at()',
            'trg_' || t || '_updated_at', t
        );
    END LOOP;
END $$;

-- ---------- Initial roles ----------
INSERT INTO roles (role_code, role_name, description) VALUES
('super_admin', 'Admin Pusat', 'Mengelola seluruh cabang dan pengaturan lembaga.'),
('branch_admin', 'Admin Cabang', 'Mengelola operasional cabang yang ditugaskan.'),
('tutor', 'Tutor', 'Mengelola jadwal, absensi, catatan, dan perkembangan siswa yang ditugaskan.'),
('parent', 'Orang Tua', 'Memantau data, pembayaran, dan perkembangan anak.')
ON CONFLICT (role_code) DO NOTHING;

-- ---------- Initial subjects ----------
INSERT INTO subjects (subject_code, subject_name) VALUES
('CALISTUNG', 'Calistung'),
('MATH', 'Matematika'),
('ENGLISH', 'English'),
('MANDARIN', 'Mandarin'),
('JAPANESE', 'Japanese'),
('ARABIC', 'Bahasa Arab')
ON CONFLICT (subject_code) DO NOTHING;

-- ---------- Initial expense categories ----------
INSERT INTO expense_categories (category_name, description) VALUES
('Sewa', 'Biaya sewa tempat atau bangunan.'),
('Listrik dan Internet', 'Biaya listrik, air, dan internet.'),
('Alat Tulis dan Pembelajaran', 'Perlengkapan belajar dan alat tulis.'),
('Operasional', 'Pengeluaran operasional lainnya.'),
('Gaji dan Honor', 'Pembayaran gaji dan honor.')
ON CONFLICT (category_name) DO NOTHING;

COMMIT;

-- ============================================================
-- IMPORTANT IMPLEMENTATION NOTES
-- ============================================================
-- 1. Generate student_code in the application, for example IYS-00001.
--    Use a transaction/sequence-backed generator to prevent duplicates.
-- 2. Store only password hashes generated by a secure password-hashing
--    algorithm in the backend. Never store plain-text passwords.
-- 3. Enforce role and branch access in the PHP API on every request.
--    A branch_id column alone does not secure data.
-- 4. When a payment is verified, update the invoice paid_amount/status
--    in the same database transaction. Do not trust browser totals.
-- 5. Keep financial and attendance records; avoid hard deletion.
-- 6. File binaries should live in object storage or another file service.
--    The files table stores metadata and storage references.
-- 7. Add PostgreSQL Row Level Security only after the backend access
--    model and connection strategy are finalized.
-- 8. This schema is a strong initial foundation. Review business rules
--    and test migrations in a development Neon database before production.


tambahan

BEGIN;

-- ==========================================
-- 1. MENAMBAHKAN ROLE STAFF
-- ==========================================

INSERT INTO roles (
    role_code,
    role_name,
    description,
    is_system_role
)
VALUES (
    'staff',
    'Staff',
    'Mengelola operasional sesuai penugasan cabang.',
    TRUE
)
ON CONFLICT (role_code) DO NOTHING;


-- ==========================================
-- 2. MEMBUAT TABEL PENUGASAN CABANG STAFF
-- ==========================================

CREATE TABLE IF NOT EXISTS staff_branch_assignments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    staff_id UUID NOT NULL
        REFERENCES staff_profiles(id)
        ON DELETE CASCADE,

    branch_id UUID NOT NULL
        REFERENCES branches(id)
        ON DELETE RESTRICT,

    assigned_from DATE NOT NULL DEFAULT CURRENT_DATE,

    assigned_until DATE,

    reason TEXT,

    assigned_by UUID
        REFERENCES users(id)
        ON DELETE SET NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT staff_branch_assignments_date_check
        CHECK (
            assigned_until IS NULL
            OR assigned_until >= assigned_from
        )
);


-- ==========================================
-- 3. MENJAMIN SATU PENUGASAN AKTIF PER STAFF
-- ==========================================

CREATE UNIQUE INDEX IF NOT EXISTS
    staff_branch_assignments_one_active_idx
ON staff_branch_assignments (staff_id)
WHERE assigned_until IS NULL;


-- ==========================================
-- 4. INDEX UNTUK PENCARIAN DATA
-- ==========================================

CREATE INDEX IF NOT EXISTS
    staff_branch_assignments_branch_idx
ON staff_branch_assignments (branch_id);

CREATE INDEX IF NOT EXISTS
    staff_branch_assignments_staff_history_idx
ON staff_branch_assignments (
    staff_id,
    assigned_from DESC
);

COMMIT;
-- ==========================================
-- 1. STRUKTUR TABEL USERS
-- ==========================================

SELECT
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'users'
ORDER BY ordinal_position;


-- ==========================================
-- 2. RELASI FILES, TUTOR, DAN STAFF
-- ==========================================

SELECT
    tc.table_name,
    kcu.column_name,
    ccu.table_name AS referenced_table,
    ccu.column_name AS referenced_column,
    tc.constraint_name
FROM information_schema.table_constraints tc
JOIN information_schema.key_column_usage kcu
    ON tc.constraint_name = kcu.constraint_name
   AND tc.constraint_schema = kcu.constraint_schema
JOIN information_schema.constraint_column_usage ccu
    ON ccu.constraint_name = tc.constraint_name
   AND ccu.constraint_schema = tc.constraint_schema
WHERE tc.constraint_type = 'FOREIGN KEY'
  AND tc.table_schema = 'public'
  AND tc.table_name IN (
      'files',
      'tutor_profiles',
      'staff_profiles'
  )
ORDER BY tc.table_name, kcu.column_name;


-- ==========================================
-- 3. CARI TABEL TERKAIT SDM
-- ==========================================

SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_type = 'BASE TABLE'
  AND (
      table_name ILIKE '%leave%'
      OR table_name ILIKE '%permit%'
      OR table_name ILIKE '%absence%'
      OR table_name ILIKE '%employee%'
      OR table_name ILIKE '%staff%'
      OR table_name ILIKE '%tutor%'
      OR table_name ILIKE '%document%'
  )
ORDER BY table_name;


SELECT
    tc.table_name,
    tc.constraint_name,
    tc.constraint_type,
    kcu.column_name,
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name
FROM information_schema.table_constraints tc
LEFT JOIN information_schema.key_column_usage kcu
    ON tc.constraint_name = kcu.constraint_name
    AND tc.table_schema = kcu.table_schema
LEFT JOIN information_schema.constraint_column_usage ccu
    ON tc.constraint_name = ccu.constraint_name
    AND tc.table_schema = ccu.table_schema
WHERE tc.table_schema = 'public'
  AND tc.table_name IN (
      'staff_profiles',
      'tutor_profiles',
      'files'
  )
ORDER BY tc.table_name, tc.constraint_type, tc.constraint_name;

SELECT
    sp.user_id,
    u.full_name,
    u.email
FROM staff_profiles sp
JOIN tutor_profiles tp
    ON tp.user_id = sp.user_id
JOIN users u
    ON u.id = sp.user_id;

    SELECT
    'staff_profiles' AS profile_type,
    COUNT(*) AS total_profiles,
    COUNT(DISTINCT user_id) AS unique_users
FROM staff_profiles

UNION ALL

SELECT
    'tutor_profiles' AS profile_type,
    COUNT(*) AS total_profiles,
    COUNT(DISTINCT user_id) AS unique_users
FROM tutor_profiles

UNION ALL

SELECT
    'all_profiles' AS profile_type,
    COUNT(*) AS total_profiles,
    COUNT(DISTINCT user_id) AS unique_users
FROM (
    SELECT user_id FROM staff_profiles
    UNION ALL
    SELECT user_id FROM tutor_profiles
) AS profiles;


BEGIN;

-- ==========================================
-- 1. LOCK PROFILE TABLES
-- ==========================================

LOCK TABLE staff_profiles, tutor_profiles
IN SHARE ROW EXCLUSIVE MODE;


-- ==========================================
-- 2. CREATE HR PERSON PROFILES
-- ==========================================

CREATE TABLE hr_person_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    user_id UUID NOT NULL UNIQUE
        REFERENCES users(id) ON DELETE CASCADE,

    profile_type VARCHAR(10) NOT NULL
        CHECK (profile_type IN ('staff', 'tutor')),

    profile_id UUID NOT NULL UNIQUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- ==========================================
-- 3. MIGRATE EXISTING STAFF AND TUTOR
-- ==========================================

INSERT INTO hr_person_profiles (
    user_id,
    profile_type,
    profile_id
)
SELECT
    user_id,
    'staff',
    id
FROM staff_profiles

UNION ALL

SELECT
    user_id,
    'tutor',
    id
FROM tutor_profiles;


-- ==========================================
-- 4. CREATE PROFILE REGISTRY TRIGGER
-- ==========================================

CREATE OR REPLACE FUNCTION sync_hr_person_profile()
RETURNS TRIGGER AS $$
DECLARE
    v_profile_type VARCHAR(10);
BEGIN

    IF TG_TABLE_NAME = 'staff_profiles' THEN
        v_profile_type := 'staff';
    ELSE
        v_profile_type := 'tutor';
    END IF;

    IF TG_OP = 'DELETE' THEN

        DELETE FROM hr_person_profiles
        WHERE user_id = OLD.user_id
          AND profile_id = OLD.id;

        RETURN OLD;

    ELSIF TG_OP = 'UPDATE' THEN

        IF NEW.user_id IS DISTINCT FROM OLD.user_id THEN

            DELETE FROM hr_person_profiles
            WHERE user_id = OLD.user_id
              AND profile_id = OLD.id;

            INSERT INTO hr_person_profiles (
                user_id,
                profile_type,
                profile_id
            )
            VALUES (
                NEW.user_id,
                v_profile_type,
                NEW.id
            );

        ELSE

            UPDATE hr_person_profiles
            SET profile_id = NEW.id
            WHERE user_id = OLD.user_id
              AND profile_id = OLD.id;

        END IF;

        RETURN NEW;

    ELSE

        INSERT INTO hr_person_profiles (
            user_id,
            profile_type,
            profile_id
        )
        VALUES (
            NEW.user_id,
            v_profile_type,
            NEW.id
        );

        RETURN NEW;

    END IF;

END;
$$ LANGUAGE plpgsql;


-- ==========================================
-- 5. ATTACH STAFF TRIGGER
-- ==========================================

CREATE TRIGGER trg_staff_hr_person_profile
AFTER INSERT OR UPDATE OR DELETE
ON staff_profiles
FOR EACH ROW
EXECUTE FUNCTION sync_hr_person_profile();


-- ==========================================
-- 6. ATTACH TUTOR TRIGGER
-- ==========================================

CREATE TRIGGER trg_tutor_hr_person_profile
AFTER INSERT OR UPDATE OR DELETE
ON tutor_profiles
FOR EACH ROW
EXECUTE FUNCTION sync_hr_person_profile();


COMMIT;

SELECT
    c.relname AS table_name,
    t.tgname AS trigger_name,
    CASE t.tgenabled
        WHEN 'O' THEN 'ENABLED'
        WHEN 'D' THEN 'DISABLED'
        WHEN 'R' THEN 'REPLICA'
        WHEN 'A' THEN 'ALWAYS'
    END AS trigger_status,
    pg_get_triggerdef(t.oid) AS trigger_definition
FROM pg_trigger t
JOIN pg_class c
    ON c.oid = t.tgrelid
JOIN pg_namespace n
    ON n.oid = c.relnamespace
WHERE n.nspname = 'public'
  AND t.tgname IN (
      'trg_staff_hr_person_profile',
      'trg_tutor_hr_person_profile'
  )
ORDER BY c.relname;

BEGIN;

CREATE TABLE hr_documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    hr_person_profile_id UUID NOT NULL
        REFERENCES hr_person_profiles(id)
        ON DELETE RESTRICT,

    file_id UUID NOT NULL UNIQUE
        REFERENCES files(id)
        ON DELETE RESTRICT,

    document_type VARCHAR(40) NOT NULL
        CHECK (
            document_type IN (
                'identity',
                'education',
                'certification',
                'cv',
                'employment_contract',
                'employment_letter',
                'other'
            )
        ),

    document_name VARCHAR(180) NOT NULL,
    document_number VARCHAR(100),

    issued_date DATE,
    expiry_date DATE,

    verification_status VARCHAR(20) NOT NULL DEFAULT 'pending'
        CHECK (
            verification_status IN (
                'pending',
                'verified',
                'rejected'
            )
        ),

    verified_by UUID
        REFERENCES users(id)
        ON DELETE SET NULL,

    verified_at TIMESTAMPTZ,

    notes TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT chk_hr_document_dates
        CHECK (
            issued_date IS NULL
            OR expiry_date IS NULL
            OR expiry_date >= issued_date
        ),

    CONSTRAINT chk_hr_document_verification
        CHECK (
            (
                verification_status = 'pending'
                AND verified_by IS NULL
                AND verified_at IS NULL
            )
            OR
            (
                verification_status IN ('verified', 'rejected')
                AND verified_by IS NOT NULL
                AND verified_at IS NOT NULL
            )
        )
);

CREATE INDEX idx_hr_documents_profile
    ON hr_documents(hr_person_profile_id);

CREATE INDEX idx_hr_documents_verification
    ON hr_documents(verification_status);

CREATE INDEX idx_hr_documents_expiry
    ON hr_documents(expiry_date)
    WHERE expiry_date IS NOT NULL;

COMMIT;

BEGIN;

ALTER TABLE hr_documents
DROP CONSTRAINT hr_documents_verified_by_fkey;

ALTER TABLE hr_documents
ADD CONSTRAINT hr_documents_verified_by_fkey
FOREIGN KEY (verified_by)
REFERENCES users(id)
ON DELETE RESTRICT;

COMMIT;


CREATE TABLE hr_document_storage_cleanup_jobs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    file_id UUID NOT NULL
        REFERENCES files(id) ON DELETE CASCADE,

    storage_key TEXT NOT NULL,

    attempts INTEGER NOT NULL DEFAULT 0
        CHECK (attempts >= 0),

    last_error TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT uq_hr_document_cleanup_file_key
        UNIQUE (file_id, storage_key)
);

CREATE INDEX idx_hr_document_cleanup_created
    ON hr_document_storage_cleanup_jobs(created_at);



BEGIN;

-- =========================================================
-- 1. RECRUITMENT VACANCIES
-- =========================================================

CREATE TABLE recruitment_vacancies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    vacancy_code VARCHAR(40) NOT NULL UNIQUE,
    title VARCHAR(180) NOT NULL,

    branch_id UUID REFERENCES branches(id) ON DELETE RESTRICT,

    employment_type VARCHAR(30) NOT NULL DEFAULT 'full_time'
        CHECK (employment_type IN (
            'full_time', 'part_time', 'contract',
            'internship', 'freelance'
        )),

    location VARCHAR(180),
    description TEXT NOT NULL,
    responsibilities TEXT,
    requirements TEXT,

    openings INTEGER NOT NULL DEFAULT 1 CHECK (openings >= 1),

    status VARCHAR(20) NOT NULL DEFAULT 'draft'
        CHECK (status IN ('draft', 'published', 'closed', 'archived')),

    published_at TIMESTAMPTZ,
    closes_at TIMESTAMPTZ,

    created_by UUID REFERENCES users(id) ON DELETE SET NULL,
    updated_by UUID REFERENCES users(id) ON DELETE SET NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CHECK (
        closes_at IS NULL
        OR published_at IS NULL
        OR closes_at >= published_at
    )
);


-- =========================================================
-- 2. RECRUITMENT APPLICATIONS
-- =========================================================

CREATE TABLE recruitment_applications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    vacancy_id UUID NOT NULL
        REFERENCES recruitment_vacancies(id) ON DELETE RESTRICT,

    application_number VARCHAR(40) NOT NULL UNIQUE,

    full_name VARCHAR(180) NOT NULL,
    email VARCHAR(180) NOT NULL,
    phone VARCHAR(40) NOT NULL,

    address TEXT,
    city VARCHAR(100),
    province VARCHAR(100),

    education_level VARCHAR(100),
    education_major VARCHAR(150),

    experience_years NUMERIC(4,1)
        CHECK (experience_years IS NULL OR experience_years >= 0),

    current_occupation VARCHAR(150),
    cover_letter TEXT,
    portfolio_url TEXT,

    tracking_token_hash VARCHAR(64) NOT NULL UNIQUE,

    status VARCHAR(30) NOT NULL DEFAULT 'submitted'
        CHECK (status IN (
            'submitted', 'screening', 'shortlisted',
            'interview', 'accepted', 'rejected',
            'talent_pool', 'withdrawn'
        )),

    submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    converted_user_id UUID UNIQUE
        REFERENCES users(id) ON DELETE RESTRICT,

    converted_profile_type VARCHAR(10)
        CHECK (
            converted_profile_type IS NULL
            OR converted_profile_type IN ('staff', 'tutor')
        ),

    converted_profile_id UUID,

    converted_at TIMESTAMPTZ,
    converted_by UUID REFERENCES users(id) ON DELETE RESTRICT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT chk_recruitment_application_conversion
        CHECK (
            (
                converted_user_id IS NULL
                AND converted_profile_type IS NULL
                AND converted_profile_id IS NULL
                AND converted_at IS NULL
                AND converted_by IS NULL
            )
            OR
            (
                converted_user_id IS NOT NULL
                AND converted_profile_type IS NOT NULL
                AND converted_profile_id IS NOT NULL
                AND converted_at IS NOT NULL
                AND converted_by IS NOT NULL
            )
        )
);

CREATE UNIQUE INDEX recruitment_applications_email_unique_idx
ON recruitment_applications (LOWER(email));

CREATE INDEX recruitment_applications_vacancy_status_idx
ON recruitment_applications (vacancy_id, status);

CREATE INDEX recruitment_applications_created_idx
ON recruitment_applications (created_at DESC);


-- =========================================================
-- 3. RECRUITMENT DOCUMENTS
-- =========================================================

CREATE TABLE recruitment_documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    application_id UUID NOT NULL
        REFERENCES recruitment_applications(id) ON DELETE RESTRICT,

    file_id UUID NOT NULL UNIQUE
        REFERENCES files(id) ON DELETE RESTRICT,

    document_type VARCHAR(40) NOT NULL
        CHECK (document_type IN (
            'cv', 'identity', 'education',
            'certification', 'portfolio', 'other'
        )),

    document_name VARCHAR(180) NOT NULL,

    verification_status VARCHAR(20) NOT NULL DEFAULT 'pending'
        CHECK (verification_status IN ('pending', 'verified', 'rejected')),

    verified_by UUID REFERENCES users(id) ON DELETE RESTRICT,
    verified_at TIMESTAMPTZ,
    notes TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT chk_recruitment_document_verification
        CHECK (
            (
                verification_status = 'pending'
                AND verified_by IS NULL
                AND verified_at IS NULL
            )
            OR
            (
                verification_status IN ('verified', 'rejected')
                AND verified_by IS NOT NULL
                AND verified_at IS NOT NULL
            )
        )
);

CREATE INDEX recruitment_documents_application_idx
ON recruitment_documents (application_id);

CREATE INDEX recruitment_documents_verification_idx
ON recruitment_documents (verification_status);


-- =========================================================
-- 4. RECRUITMENT STAGE HISTORIES
-- =========================================================

CREATE TABLE recruitment_stage_histories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    application_id UUID NOT NULL
        REFERENCES recruitment_applications(id) ON DELETE RESTRICT,

    from_status VARCHAR(30)
        CHECK (
            from_status IS NULL
            OR from_status IN (
                'submitted', 'screening', 'shortlisted',
                'interview', 'accepted', 'rejected',
                'talent_pool', 'withdrawn'
            )
        ),

    to_status VARCHAR(30) NOT NULL
        CHECK (to_status IN (
            'submitted', 'screening', 'shortlisted',
            'interview', 'accepted', 'rejected',
            'talent_pool', 'withdrawn'
        )),

    notes TEXT,
    changed_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX recruitment_stage_histories_application_idx
ON recruitment_stage_histories (application_id, created_at DESC);


-- =========================================================
-- 5. RECRUITMENT INTERVIEWS
-- =========================================================

CREATE TABLE recruitment_interviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    application_id UUID NOT NULL
        REFERENCES recruitment_applications(id) ON DELETE RESTRICT,

    interview_round INTEGER NOT NULL DEFAULT 1
        CHECK (interview_round >= 1),

    interview_type VARCHAR(20) NOT NULL DEFAULT 'onsite'
        CHECK (interview_type IN ('onsite', 'online', 'phone')),

    scheduled_at TIMESTAMPTZ NOT NULL,

    duration_minutes INTEGER
        CHECK (duration_minutes IS NULL OR duration_minutes > 0),

    location_or_link TEXT,

    interviewer_id UUID REFERENCES users(id) ON DELETE RESTRICT,

    status VARCHAR(20) NOT NULL DEFAULT 'scheduled'
        CHECK (status IN ('scheduled', 'completed', 'cancelled', 'no_show')),

    outcome VARCHAR(20) NOT NULL DEFAULT 'pending'
        CHECK (outcome IN ('pending', 'passed', 'failed', 'hold')),

    internal_notes TEXT,

    created_by UUID REFERENCES users(id) ON DELETE SET NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX recruitment_interviews_application_idx
ON recruitment_interviews (application_id, scheduled_at);

CREATE INDEX recruitment_interviews_interviewer_idx
ON recruitment_interviews (interviewer_id, scheduled_at);


-- =========================================================
-- 6. RECRUITMENT EVALUATIONS
-- =========================================================

CREATE TABLE recruitment_evaluations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    application_id UUID NOT NULL
        REFERENCES recruitment_applications(id) ON DELETE RESTRICT,

    evaluator_id UUID NOT NULL
        REFERENCES users(id) ON DELETE RESTRICT,

    interview_id UUID
        REFERENCES recruitment_interviews(id) ON DELETE SET NULL,

    evaluation_stage VARCHAR(30) NOT NULL
        CHECK (evaluation_stage IN ('screening', 'interview', 'final')),

    score NUMERIC(5,2)
        CHECK (score IS NULL OR score BETWEEN 0 AND 100),

    recommendation VARCHAR(25) NOT NULL DEFAULT 'pending'
        CHECK (recommendation IN (
            'pending', 'recommended', 'not_recommended', 'hold'
        )),

    strengths TEXT,
    weaknesses TEXT,
    internal_notes TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE (application_id, evaluator_id, evaluation_stage)
);

CREATE INDEX recruitment_evaluations_application_idx
ON recruitment_evaluations (application_id);


-- =========================================================
-- 7. RECRUITMENT DOCUMENT STORAGE CLEANUP
-- =========================================================

CREATE TABLE recruitment_document_storage_cleanup_jobs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    file_id UUID NOT NULL
        REFERENCES files(id) ON DELETE CASCADE,

    storage_key TEXT NOT NULL,

    attempts INTEGER NOT NULL DEFAULT 0 CHECK (attempts >= 0),
    last_error TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT uq_recruitment_document_cleanup_file_key
        UNIQUE (file_id, storage_key)
);

CREATE INDEX recruitment_document_cleanup_created_idx
ON recruitment_document_storage_cleanup_jobs (created_at);


-- =========================================================
-- 8. UPDATED_AT TRIGGERS
-- =========================================================

CREATE TRIGGER trg_recruitment_vacancies_updated_at
BEFORE UPDATE ON recruitment_vacancies
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_recruitment_applications_updated_at
BEFORE UPDATE ON recruitment_applications
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_recruitment_documents_updated_at
BEFORE UPDATE ON recruitment_documents
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_recruitment_interviews_updated_at
BEFORE UPDATE ON recruitment_interviews
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

COMMIT;

BEGIN;

ALTER TABLE password_reset_tokens
ADD COLUMN token_type VARCHAR(30)
NOT NULL DEFAULT 'password_reset'
CHECK (
    token_type IN (
        'password_activation',
        'password_reset'
    )
);

CREATE INDEX idx_password_reset_tokens_user_type
ON password_reset_tokens (
    user_id,
    token_type,
    expires_at
);

COMMIT;

ALTER TABLE recruitment_applications
ADD COLUMN IF NOT EXISTS tracking_token_encrypted TEXT;

CREATE TABLE email_verification_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    user_id UUID NOT NULL
        REFERENCES users(id)
        ON DELETE CASCADE,

    token_hash VARCHAR(64) NOT NULL UNIQUE,

    expires_at TIMESTAMPTZ NOT NULL,

    used_at TIMESTAMPTZ,

    attempts INTEGER NOT NULL DEFAULT 0,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT email_verification_attempts_check
        CHECK (attempts >= 0 AND attempts <= 5)
);

CREATE INDEX idx_email_verification_user
ON email_verification_tokens(user_id);

CREATE INDEX idx_email_verification_expiry
ON email_verification_tokens(expires_at);

CREATE TABLE email_verification_challenges (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    user_id UUID NOT NULL UNIQUE
        REFERENCES users(id) ON DELETE CASCADE,

    challenge_hash VARCHAR(64) NOT NULL UNIQUE,

    expires_at TIMESTAMPTZ NOT NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_email_verification_challenges_expiry
ON email_verification_challenges(expires_at);


CREATE TABLE registration_devices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    device_token_hash VARCHAR(64) NOT NULL UNIQUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE parent_registration_device_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    device_id UUID NOT NULL
        REFERENCES registration_devices(id)
        ON DELETE CASCADE,

    user_id UUID NOT NULL UNIQUE
        REFERENCES users(id)
        ON DELETE CASCADE,

    registered_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_parent_registration_device_logs_window
ON parent_registration_device_logs (
    device_id,
    registered_at
);

CREATE INDEX idx_registration_devices_last_seen
ON registration_devices (last_seen_at);



BEGIN;

-- =====================================================
-- 1. PROGRAMS: ubah menjadi master kategori pembelajaran
-- =====================================================

-- Kolom lama dipertahankan untuk kompatibilitas sementara.
-- Nilainya tidak lagi menjadi sumber konfigurasi layanan.

ALTER TABLE public.programs
    ALTER COLUMN delivery_type DROP NOT NULL,
    ALTER COLUMN program_model DROP NOT NULL,
    ALTER COLUMN billing_period DROP NOT NULL;

ALTER TABLE public.programs
    DROP CONSTRAINT IF EXISTS programs_delivery_type_check,
    DROP CONSTRAINT IF EXISTS programs_program_model_check,
    DROP CONSTRAINT IF EXISTS programs_billing_period_check;


-- =====================================================
-- 2. PROGRAM OFFERINGS
-- =====================================================

CREATE TABLE public.program_offerings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    program_id UUID NOT NULL
        REFERENCES public.programs(id) ON DELETE RESTRICT,

    offering_code VARCHAR(50) NOT NULL UNIQUE,
    offering_name VARCHAR(150) NOT NULL,

    delivery_type VARCHAR(20) NOT NULL,
    learning_method VARCHAR(30) NOT NULL,

    billing_period VARCHAR(20) NOT NULL,

    price NUMERIC(14,2) NOT NULL DEFAULT 0,
    pricing_unit VARCHAR(20) NOT NULL DEFAULT 'per_student',

    meeting_quota INTEGER,
    is_unlimited BOOLEAN NOT NULL DEFAULT FALSE,

    min_students INTEGER,
    max_students INTEGER,

    session_duration_minutes INTEGER,
    is_flexible_duration BOOLEAN NOT NULL DEFAULT FALSE,

    description TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT program_offerings_delivery_check
        CHECK (delivery_type IN ('online', 'onsite', 'visit')),

    CONSTRAINT program_offerings_method_check
        CHECK (learning_method IN (
            'regular',
            'private',
            'small_group',
            'clinic'
        )),

    CONSTRAINT program_offerings_billing_check
        CHECK (billing_period IN (
            'per_session',
            'weekly',
            'monthly',
            'package',
            'custom'
        )),

    CONSTRAINT program_offerings_pricing_unit_check
        CHECK (pricing_unit IN ('per_student', 'per_group')),

    CONSTRAINT program_offerings_price_check
        CHECK (price >= 0),

    CONSTRAINT program_offerings_quota_check
        CHECK (
            (is_unlimited = TRUE AND meeting_quota IS NULL)
            OR
            (is_unlimited = FALSE AND
                (meeting_quota IS NULL OR meeting_quota > 0))
        ),

    CONSTRAINT program_offerings_students_check
        CHECK (
            (min_students IS NULL OR min_students >= 1)
            AND
            (max_students IS NULL OR max_students >= 1)
            AND
            (min_students IS NULL OR max_students IS NULL
                OR max_students >= min_students)
        ),

    CONSTRAINT program_offerings_duration_check
        CHECK (
            session_duration_minutes IS NULL
            OR session_duration_minutes > 0
        )
);

CREATE INDEX idx_program_offerings_program
    ON public.program_offerings(program_id);

CREATE INDEX idx_program_offerings_active
    ON public.program_offerings(program_id, is_active);


-- =====================================================
-- 3. ENROLLMENT CONTRACTS
-- =====================================================

CREATE TABLE public.enrollment_contracts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    branch_id UUID NOT NULL
        REFERENCES public.branches(id) ON DELETE RESTRICT,

    offering_id UUID NOT NULL
        REFERENCES public.program_offerings(id) ON DELETE RESTRICT,

    contract_code VARCHAR(50) NOT NULL UNIQUE,

    learning_method VARCHAR(30) NOT NULL,

    start_date DATE NOT NULL DEFAULT CURRENT_DATE,
    end_date DATE,

    total_price NUMERIC(14,2) NOT NULL DEFAULT 0,
    billing_period VARCHAR(20) NOT NULL,
    meeting_quota INTEGER,
    is_unlimited BOOLEAN NOT NULL DEFAULT FALSE,

    status VARCHAR(20) NOT NULL DEFAULT 'pending',

    notes TEXT,
    created_by UUID
        REFERENCES public.users(id) ON DELETE SET NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT enrollment_contracts_method_check
        CHECK (learning_method IN (
            'private',
            'small_group',
            'regular',
            'clinic'
        )),

    CONSTRAINT enrollment_contracts_price_check
        CHECK (total_price >= 0),

    CONSTRAINT enrollment_contracts_billing_check
        CHECK (billing_period IN (
            'per_session',
            'weekly',
            'monthly',
            'package',
            'custom'
        )),

    CONSTRAINT enrollment_contracts_quota_check
        CHECK (
            (is_unlimited = TRUE AND meeting_quota IS NULL)
            OR
            (is_unlimited = FALSE AND
                (meeting_quota IS NULL OR meeting_quota > 0))
        ),

    CONSTRAINT enrollment_contracts_date_check
        CHECK (end_date IS NULL OR end_date >= start_date),

    CONSTRAINT enrollment_contracts_status_check
        CHECK (status IN (
            'pending',
            'active',
            'paused',
            'completed',
            'cancelled'
        ))
);

CREATE INDEX idx_enrollment_contracts_branch
    ON public.enrollment_contracts(branch_id);

CREATE INDEX idx_enrollment_contracts_offering
    ON public.enrollment_contracts(offering_id);

CREATE INDEX idx_enrollment_contracts_status
    ON public.enrollment_contracts(status);


-- =====================================================
-- 4. STUDENT ENROLLMENTS: tambahkan offering
-- =====================================================

ALTER TABLE public.student_enrollments
    ADD COLUMN offering_id UUID;

ALTER TABLE public.student_enrollments
    ADD CONSTRAINT student_enrollments_offering_id_fkey
    FOREIGN KEY (offering_id)
    REFERENCES public.program_offerings(id)
    ON DELETE RESTRICT;

CREATE INDEX idx_enrollments_offering
    ON public.student_enrollments(offering_id);


-- =====================================================
-- 5. ENROLLMENT CONTRACT MEMBERS
-- =====================================================

CREATE TABLE public.enrollment_contract_members (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    contract_id UUID NOT NULL
        REFERENCES public.enrollment_contracts(id) ON DELETE RESTRICT,

    enrollment_id UUID NOT NULL UNIQUE
        REFERENCES public.student_enrollments(id) ON DELETE RESTRICT,

    contribution_amount NUMERIC(14,2) NOT NULL DEFAULT 0,

    joined_at DATE NOT NULL DEFAULT CURRENT_DATE,
    left_at DATE,

    status VARCHAR(20) NOT NULL DEFAULT 'active',

    notes TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT contract_members_contribution_check
        CHECK (contribution_amount >= 0),

    CONSTRAINT contract_members_date_check
        CHECK (left_at IS NULL OR left_at >= joined_at),

    CONSTRAINT contract_members_status_check
        CHECK (status IN ('active', 'completed', 'left'))
);

CREATE UNIQUE INDEX idx_contract_members_unique_enrollment
    ON public.enrollment_contract_members(enrollment_id);

CREATE INDEX idx_contract_members_contract
    ON public.enrollment_contract_members(contract_id);

COMMIT;


BEGIN;

-- Hapus aturan UNIQUE global pada student_code
ALTER TABLE students
DROP CONSTRAINT students_student_code_key;

-- Ganti dengan UNIQUE berdasarkan cabang dan kode siswa
ALTER TABLE students
ADD CONSTRAINT students_branch_student_code_key
UNIQUE (primary_branch_id, student_code);

-- Setiap siswa wajib memiliki cabang pemilik
ALTER TABLE students
ALTER COLUMN primary_branch_id SET NOT NULL;

COMMIT;

BEGIN;

-- ==========================================
-- 1. UNIQUE untuk identitas siswa dan cabang
-- ==========================================

ALTER TABLE students
ADD CONSTRAINT students_id_primary_branch_unique
UNIQUE (id, primary_branch_id);


-- ==========================================
-- 2. UNIQUE untuk offering dan program
-- ==========================================

ALTER TABLE program_offerings
ADD CONSTRAINT program_offerings_id_program_unique
UNIQUE (id, program_id);


-- ==========================================
-- 3. Enrollment harus menggunakan cabang
--    yang sama dengan cabang pemilik siswa
-- ==========================================

ALTER TABLE student_enrollments
ADD CONSTRAINT enrollment_student_branch_fkey
FOREIGN KEY (student_id, branch_id)
REFERENCES students (id, primary_branch_id);


-- ==========================================
-- 4. Program enrollment harus sama dengan
--    program milik offering
-- ==========================================

ALTER TABLE student_enrollments
ADD CONSTRAINT enrollment_offering_program_fkey
FOREIGN KEY (offering_id, program_id)
REFERENCES program_offerings (id, program_id);

COMMIT;

BEGIN;

ALTER TABLE public.enrollment_contracts
ADD COLUMN offering_code VARCHAR(50) NOT NULL,
ADD COLUMN offering_name VARCHAR(150) NOT NULL,
ADD COLUMN delivery_type VARCHAR(20) NOT NULL,
ADD COLUMN pricing_unit VARCHAR(20) NOT NULL,
ADD COLUMN unit_price NUMERIC NOT NULL,
ADD COLUMN session_duration_minutes INTEGER,
ADD COLUMN is_flexible_duration BOOLEAN NOT NULL,
ADD COLUMN min_students INTEGER,
ADD COLUMN max_students INTEGER;

-- Validasi jenis layanan
ALTER TABLE public.enrollment_contracts
ADD CONSTRAINT enrollment_contracts_delivery_check
CHECK (
    delivery_type IN ('online', 'onsite', 'visit')
);

-- Validasi satuan harga
ALTER TABLE public.enrollment_contracts
ADD CONSTRAINT enrollment_contracts_pricing_unit_check
CHECK (
    pricing_unit IN ('per_student', 'per_group')
);

-- Validasi harga dasar
ALTER TABLE public.enrollment_contracts
ADD CONSTRAINT enrollment_contracts_unit_price_check
CHECK (unit_price >= 0);

-- Validasi durasi
ALTER TABLE public.enrollment_contracts
ADD CONSTRAINT enrollment_contracts_duration_check
CHECK (
    session_duration_minutes IS NULL
    OR session_duration_minutes > 0
);

-- Validasi jumlah siswa
ALTER TABLE public.enrollment_contracts
ADD CONSTRAINT enrollment_contracts_students_check
CHECK (
    (min_students IS NULL OR min_students >= 1)
    AND
    (max_students IS NULL OR max_students >= 1)
    AND
    (
        min_students IS NULL
        OR max_students IS NULL
        OR max_students >= min_students
    )
);

COMMIT;

BEGIN;

-- Hapus batasan satu Enrollment hanya boleh memiliki satu Contract
ALTER TABLE public.enrollment_contract_members
DROP CONSTRAINT enrollment_contract_members_enrollment_id_key;

-- Batasi hanya satu keanggotaan Contract aktif per Enrollment
CREATE UNIQUE INDEX enrollment_contract_members_one_active_per_enrollment
ON public.enrollment_contract_members (enrollment_id)
WHERE status = 'active';

COMMIT;

DROP INDEX IF EXISTS public.idx_contract_members_unique_enrollment;


-- =====================================================
-- PARENT STUDENT CLAIMS
-- Permintaan Parent untuk menghubungkan siswa yang sudah ada
-- =====================================================

CREATE TABLE IF NOT EXISTS parent_student_claims (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    parent_id UUID NOT NULL
        REFERENCES parents(id),

    student_id UUID NOT NULL
        REFERENCES students(id),

    relationship_label VARCHAR(50),

    status VARCHAR(20) NOT NULL DEFAULT 'pending'
        CHECK (
            status IN (
                'pending',
                'approved',
                'rejected',
                'cancelled'
            )
        ),

    reviewed_by UUID
        REFERENCES users(id),

    reviewed_at TIMESTAMPTZ,

    review_notes TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- =====================================================
-- INDEX
-- =====================================================

CREATE INDEX IF NOT EXISTS idx_parent_student_claims_parent
ON parent_student_claims(parent_id);

CREATE INDEX IF NOT EXISTS idx_parent_student_claims_student
ON parent_student_claims(student_id);

CREATE INDEX IF NOT EXISTS idx_parent_student_claims_status
ON parent_student_claims(status);

CREATE INDEX IF NOT EXISTS idx_parent_student_claims_created
ON parent_student_claims(created_at DESC);


-- =====================================================
-- PREVENT DUPLICATE PENDING CLAIM
-- Parent yang sama tidak boleh mengajukan klaim
-- siswa yang sama berkali-kali secara bersamaan.
-- =====================================================

CREATE UNIQUE INDEX IF NOT EXISTS
uq_parent_student_claims_pending
ON parent_student_claims(parent_id, student_id)
WHERE status = 'pending';


-- ==========================================
-- UPDATE PARENT STUDENT CLAIMS
-- ILYON ACADEMY
-- ==========================================

BEGIN;

-- 1. Student ID boleh kosong sampai admin
--    memilih data siswa yang sesuai.
ALTER TABLE parent_student_claims
ALTER COLUMN student_id DROP NOT NULL;

-- 2. Tambahkan kode klaim.
ALTER TABLE parent_student_claims
ADD COLUMN IF NOT EXISTS claim_code VARCHAR(20);

-- 3. Tambahkan identitas anak dan kontak orang tua.
ALTER TABLE parent_student_claims
ADD COLUMN IF NOT EXISTS student_name VARCHAR(180);

ALTER TABLE parent_student_claims
ADD COLUMN IF NOT EXISTS birth_date DATE;

ALTER TABLE parent_student_claims
ADD COLUMN IF NOT EXISTS whatsapp_number VARCHAR(30);

-- 4. Unique index untuk kode klaim.
CREATE UNIQUE INDEX IF NOT EXISTS
uq_parent_student_claims_claim_code
ON parent_student_claims(claim_code)
WHERE claim_code IS NOT NULL;

-- 5. Index untuk pencarian klaim.
CREATE INDEX IF NOT EXISTS
idx_parent_student_claims_whatsapp
ON parent_student_claims(whatsapp_number);

CREATE INDEX IF NOT EXISTS
idx_parent_student_claims_student_name
ON parent_student_claims(student_name);

COMMIT;


BEGIN;

-- Menyimpan unit yang dipilih orang tua.
ALTER TABLE parent_student_claims
ADD COLUMN IF NOT EXISTS branch_id UUID
REFERENCES branches(id);

-- Mengisi branch_id untuk klaim lama
-- berdasarkan unit utama siswa.
UPDATE parent_student_claims psc
SET branch_id = s.primary_branch_id
FROM students s
WHERE psc.student_id = s.id
  AND psc.branch_id IS NULL;

-- Index untuk daftar klaim berdasarkan unit.
CREATE INDEX IF NOT EXISTS
idx_parent_student_claims_branch_status
ON parent_student_claims(branch_id, status);

COMMIT;

ALTER TABLE parent_student_claims
ADD COLUMN IF NOT EXISTS requested_student_id UUID
REFERENCES students(id)
ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS
idx_parent_student_claims_requested_student
ON parent_student_claims(requested_student_id);

ALTER TABLE students
ADD CONSTRAINT students_student_code_global_key
UNIQUE (student_code);

CREATE SEQUENCE IF NOT EXISTS students_isc_sequence
START WITH 1
INCREMENT BY 1
MINVALUE 1
NO MAXVALUE
NO CYCLE;

CREATE UNIQUE INDEX IF NOT EXISTS
uq_parent_student_claims_pending_requested_student
ON parent_student_claims (parent_id, requested_student_id)
WHERE status = 'pending'
  AND requested_student_id IS NOT NULL;