-- ==============================================================================
-- VBY - CA Office Management System
-- PostgreSQL Schema for Supabase
-- ==============================================================================

-- 1. Enable UUID Extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. Applications Sequence for collision-free serial numbers across all PCs
CREATE SEQUENCE IF NOT EXISTS applications_serial_seq START WITH 158 INCREMENT BY 1;

-- 3. Applications Table
CREATE TABLE IF NOT EXISTS public.applications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    serial BIGINT UNIQUE NOT NULL DEFAULT nextval('applications_serial_seq'),
    area VARCHAR(50) NOT NULL DEFAULT 'Surat',
    name VARCHAR(255) NOT NULL,
    mobile VARCHAR(20) NOT NULL,
    portal_id VARCHAR(100),
    portal_password VARCHAR(100),
    app_no VARCHAR(100),
    submission_date DATE,
    sanction_date DATE,
    reference VARCHAR(255),
    dealer VARCHAR(255),
    ex_show NUMERIC(14, 2) DEFAULT 0,
    on_road NUMERIC(14, 2) DEFAULT 0,
    dealer_rate NUMERIC(6, 2) DEFAULT 1.30,
    fees_decided NUMERIC(14, 2) DEFAULT 0,
    fee_received NUMERIC(14, 2) DEFAULT 0,
    received_date DATE,
    received_by VARCHAR(100),
    dic_rate NUMERIC(6, 2) DEFAULT 1.05,
    payment_decided NUMERIC(14, 2) DEFAULT 0,
    payment_paid NUMERIC(14, 2) DEFAULT 0,
    payment_date DATE,
    paid_by VARCHAR(100),
    net_amount NUMERIC(14, 2) DEFAULT 0,
    remarks TEXT,
    is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexing for fast search and dashboard queries
CREATE INDEX IF NOT EXISTS idx_applications_serial ON public.applications(serial);
CREATE INDEX IF NOT EXISTS idx_applications_name ON public.applications(name);
CREATE INDEX IF NOT EXISTS idx_applications_mobile ON public.applications(mobile);
CREATE INDEX IF NOT EXISTS idx_applications_dates ON public.applications(submission_date, sanction_date, received_date, payment_date);
CREATE INDEX IF NOT EXISTS idx_applications_is_deleted ON public.applications(is_deleted);

-- 4. P&L Manual Entries Table (Other Income & Other Expenses)
CREATE TABLE IF NOT EXISTS public.pnl_entries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entry_id VARCHAR(50),
    type VARCHAR(20) NOT NULL CHECK (type IN ('income', 'expense')),
    entry_date DATE NOT NULL DEFAULT CURRENT_DATE,
    amount NUMERIC(14, 2) NOT NULL CHECK (amount > 0),
    category VARCHAR(100),
    description TEXT NOT NULL,
    is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pnl_entries_date ON public.pnl_entries(entry_date);
CREATE INDEX IF NOT EXISTS idx_pnl_entries_type ON public.pnl_entries(type);

-- 5. Activity Log Table
CREATE TABLE IF NOT EXISTS public.activity_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    action VARCHAR(50) NOT NULL,
    serial BIGINT,
    name VARCHAR(255),
    detail TEXT,
    pc VARCHAR(100) DEFAULT 'Office PC',
    user_email VARCHAR(255),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_activity_logs_created_at ON public.activity_logs(created_at DESC);

-- 6. Application Settings Table (Singleton)
CREATE TABLE IF NOT EXISTS public.app_settings (
    id VARCHAR(50) PRIMARY KEY DEFAULT 'global_settings',
    app_name VARCHAR(100) DEFAULT 'VBY',
    default_dic NUMERIC(6, 2) DEFAULT 1.05,
    default_dealer NUMERIC(6, 2) DEFAULT 1.30,
    dealers JSONB DEFAULT '["Tata Ambika","AL VIP","MH Nanavati","MS Kataria","MS Amar","AL Jahanvi","MH President","AL Navjivan","SLW - Shree Laxmi","Other"]'::jsonb,
    portal_common_id VARCHAR(100) DEFAULT '7016067483',
    portal_common_pass VARCHAR(100) DEFAULT 'Sky@2029',
    portal_valsad_id VARCHAR(100) DEFAULT '9925196730',
    portal_valsad_pass VARCHAR(100) DEFAULT 'Sachin@209',
    report_password VARCHAR(100) DEFAULT 'admin123',
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Insert initial settings row if not exists
INSERT INTO public.app_settings (id, app_name, default_dic, default_dealer)
VALUES ('global_settings', 'VBY', 1.05, 1.30)
ON CONFLICT (id) DO NOTHING;

-- 7. Automatic updated_at Trigger Function
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_applications_updated_at ON public.applications;
CREATE TRIGGER trg_applications_updated_at
BEFORE UPDATE ON public.applications
FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_pnl_entries_updated_at ON public.pnl_entries;
CREATE TRIGGER trg_pnl_entries_updated_at
BEFORE UPDATE ON public.pnl_entries
FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- 8. Enable Row Level Security (RLS)
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pnl_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;

-- 9. Row Level Security Policies (Allow team access via anon and authenticated keys)
DROP POLICY IF EXISTS "Allow select applications" ON public.applications;
CREATE POLICY "Allow select applications" ON public.applications
    FOR SELECT TO anon, authenticated USING (is_deleted = FALSE);

DROP POLICY IF EXISTS "Allow insert applications" ON public.applications;
CREATE POLICY "Allow insert applications" ON public.applications
    FOR INSERT TO anon, authenticated WITH CHECK (TRUE);

DROP POLICY IF EXISTS "Allow update applications" ON public.applications;
CREATE POLICY "Allow update applications" ON public.applications
    FOR UPDATE TO anon, authenticated USING (TRUE) WITH CHECK (TRUE);

-- P&L Entries
DROP POLICY IF EXISTS "Allow select pnl entries" ON public.pnl_entries;
CREATE POLICY "Allow select pnl entries" ON public.pnl_entries
    FOR SELECT TO anon, authenticated USING (is_deleted = FALSE);

DROP POLICY IF EXISTS "Allow insert pnl entries" ON public.pnl_entries;
CREATE POLICY "Allow insert pnl entries" ON public.pnl_entries
    FOR INSERT TO anon, authenticated WITH CHECK (TRUE);

DROP POLICY IF EXISTS "Allow update pnl entries" ON public.pnl_entries;
CREATE POLICY "Allow update pnl entries" ON public.pnl_entries
    FOR UPDATE TO anon, authenticated USING (TRUE) WITH CHECK (TRUE);

-- Activity Logs
DROP POLICY IF EXISTS "Allow select activity logs" ON public.activity_logs;
CREATE POLICY "Allow select activity logs" ON public.activity_logs
    FOR SELECT TO anon, authenticated USING (TRUE);

DROP POLICY IF EXISTS "Allow insert activity logs" ON public.activity_logs;
CREATE POLICY "Allow insert activity logs" ON public.activity_logs
    FOR INSERT TO anon, authenticated WITH CHECK (TRUE);

-- Settings
DROP POLICY IF EXISTS "Allow select settings" ON public.app_settings;
CREATE POLICY "Allow select settings" ON public.app_settings
    FOR SELECT TO anon, authenticated USING (TRUE);

DROP POLICY IF EXISTS "Allow update settings" ON public.app_settings;
CREATE POLICY "Allow update settings" ON public.app_settings
    FOR UPDATE TO anon, authenticated USING (TRUE) WITH CHECK (TRUE);

-- 10. Enable Supabase Realtime for Multi-PC instant synchronization
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables 
        WHERE pubname = 'supabase_realtime' AND tablename = 'applications'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.applications;
    END IF;
    IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables 
        WHERE pubname = 'supabase_realtime' AND tablename = 'pnl_entries'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.pnl_entries;
    END IF;
    IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables 
        WHERE pubname = 'supabase_realtime' AND tablename = 'activity_logs'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.activity_logs;
    END IF;
    IF NOT EXISTS (
        SELECT 1 FROM pg_publication_tables 
        WHERE pubname = 'supabase_realtime' AND tablename = 'app_settings'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.app_settings;
    END IF;
END $$;
