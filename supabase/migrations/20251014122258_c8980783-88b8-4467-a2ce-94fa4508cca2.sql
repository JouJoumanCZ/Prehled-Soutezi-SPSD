-- Allow unauthenticated users to view contests
DROP POLICY IF EXISTS "Authenticated users can view contests" ON public.contests;

CREATE POLICY "Everyone can view contests"
ON public.contests
FOR SELECT
USING (true);