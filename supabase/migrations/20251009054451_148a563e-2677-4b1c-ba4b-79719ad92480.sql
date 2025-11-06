-- Drop existing update and delete policies for contests
DROP POLICY IF EXISTS "Admins and teachers can update contests" ON contests;
DROP POLICY IF EXISTS "Admins and teachers can delete contests" ON contests;

-- Create new policy allowing admins to update all contests and teachers to update their own
CREATE POLICY "Admins can update all contests, teachers their own" 
ON contests 
FOR UPDATE 
TO authenticated
USING (
  public.has_role(auth.uid(), 'admin'::app_role) OR 
  (public.has_role(auth.uid(), 'teacher'::app_role) AND organizer_id = auth.uid())
)
WITH CHECK (
  public.has_role(auth.uid(), 'admin'::app_role) OR 
  (public.has_role(auth.uid(), 'teacher'::app_role) AND organizer_id = auth.uid())
);

-- Create new policy allowing admins to delete all contests and teachers to delete their own
CREATE POLICY "Admins can delete all contests, teachers their own" 
ON contests 
FOR DELETE 
TO authenticated
USING (
  public.has_role(auth.uid(), 'admin'::app_role) OR 
  (public.has_role(auth.uid(), 'teacher'::app_role) AND organizer_id = auth.uid())
);