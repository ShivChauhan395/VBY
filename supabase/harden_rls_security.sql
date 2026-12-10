-- ==============================================================================
-- VBY - CA Office Management System
-- Database Security & RLS Hardening Migration
-- ==============================================================================

-- 1. Applications Table Hardening:
-- Allow SELECT, INSERT, and UPDATE (including soft-delete via is_deleted = TRUE).
-- Block hard DELETE from public anon role (prevents accidental or malicious full-table wipes).
DROP POLICY IF EXISTS "Allow delete applications" ON public.applications;
CREATE POLICY "Allow delete applications" ON public.applications
    FOR DELETE TO authenticated USING (TRUE);

-- 2. P&L Entries Table Hardening:
-- Block hard DELETE from public anon role. Soft-delete is used instead.
DROP POLICY IF EXISTS "Allow delete pnl entries" ON public.pnl_entries;
CREATE POLICY "Allow delete pnl entries" ON public.pnl_entries
    FOR DELETE TO authenticated USING (TRUE);

-- 3. Activity Logs Table Hardening:
-- Audit logs MUST be append-only and immutable.
-- Allow SELECT and INSERT only. Block UPDATE and DELETE for anon and authenticated.
DROP POLICY IF EXISTS "Allow delete activity logs" ON public.activity_logs;
DROP POLICY IF EXISTS "Allow update activity logs" ON public.activity_logs;

-- 4. App Settings Table Hardening:
-- App settings is a singleton configuration table.
-- Allow SELECT and UPDATE only. Block INSERT and DELETE to prevent multiple conflicting settings rows or accidental wiping.
DROP POLICY IF EXISTS "Allow insert settings" ON public.app_settings;
DROP POLICY IF EXISTS "Allow delete settings" ON public.app_settings;

-- 5. Revoke destructive table-dropping and schema altering privileges from anon role
REVOKE TRUNCATE ON ALL TABLES IN SCHEMA public FROM anon;
