-- Allow everyone to view categories (including unauthenticated users)
DROP POLICY IF EXISTS "Authenticated users can view categories" ON public.categories;

CREATE POLICY "Everyone can view categories"
ON public.categories
FOR SELECT
USING (true);