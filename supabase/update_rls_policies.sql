-- ==============================================================================
-- Update RLS Policies to allow Select, Insert, Update (including soft-delete), and Delete
-- ==============================================================================

-- Applications
DROP POLICY IF EXISTS "Allow select applications" ON public.applications;
CREATE POLICY "Allow select applications" ON public.applications
    FOR SELECT TO anon, authenticated USING (TRUE);

DROP POLICY IF EXISTS "Allow insert applications" ON public.applications;
CREATE POLICY "Allow insert applications" ON public.applications
    FOR INSERT TO anon, authenticated WITH CHECK (TRUE);

DROP POLICY IF EXISTS "Allow update applications" ON public.applications;
CREATE POLICY "Allow update applications" ON public.applications
    FOR UPDATE TO anon, authenticated USING (TRUE) WITH CHECK (TRUE);

DROP POLICY IF EXISTS "Allow delete applications" ON public.applications;
CREATE POLICY "Allow delete applications" ON public.applications
    FOR DELETE TO anon, authenticated USING (TRUE);

-- P&L Entries
DROP POLICY IF EXISTS "Allow select pnl entries" ON public.pnl_entries;
CREATE POLICY "Allow select pnl entries" ON public.pnl_entries
    FOR SELECT TO anon, authenticated USING (TRUE);

DROP POLICY IF EXISTS "Allow insert pnl entries" ON public.pnl_entries;
CREATE POLICY "Allow insert pnl entries" ON public.pnl_entries
    FOR INSERT TO anon, authenticated WITH CHECK (TRUE);

DROP POLICY IF EXISTS "Allow update pnl entries" ON public.pnl_entries;
CREATE POLICY "Allow update pnl entries" ON public.pnl_entries
    FOR UPDATE TO anon, authenticated USING (TRUE) WITH CHECK (TRUE);

DROP POLICY IF EXISTS "Allow delete pnl entries" ON public.pnl_entries;
CREATE POLICY "Allow delete pnl entries" ON public.pnl_entries
    FOR DELETE TO anon, authenticated USING (TRUE);
