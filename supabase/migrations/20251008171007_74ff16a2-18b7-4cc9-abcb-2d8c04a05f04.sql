-- Drop old policy that only allows admins to view all registrations
DROP POLICY IF EXISTS "Admins can view all registrations" ON registrations;

-- Create new policy that allows both admins and teachers to view all registrations
CREATE POLICY "Admins and teachers can view all registrations" 
ON registrations 
FOR SELECT 
TO authenticated
USING (
  public.has_role(auth.uid(), 'admin'::app_role) OR 
  public.has_role(auth.uid(), 'teacher'::app_role) OR
  auth.uid() = user_id
);