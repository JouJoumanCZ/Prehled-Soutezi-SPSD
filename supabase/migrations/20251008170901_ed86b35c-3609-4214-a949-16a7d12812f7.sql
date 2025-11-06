-- Drop old policy that only allows admins
DROP POLICY IF EXISTS "Admins can insert contests" ON contests;

-- Create new policy that allows both admins and teachers to insert contests
CREATE POLICY "Admins and teachers can insert contests" 
ON contests 
FOR INSERT 
TO authenticated
WITH CHECK (
  public.has_role(auth.uid(), 'admin'::app_role) OR 
  public.has_role(auth.uid(), 'teacher'::app_role)
);

-- Drop old update policy
DROP POLICY IF EXISTS "Admins can update contests" ON contests;

-- Create new policy that allows both admins and teachers to update contests
CREATE POLICY "Admins and teachers can update contests" 
ON contests 
FOR UPDATE 
TO authenticated
USING (
  public.has_role(auth.uid(), 'admin'::app_role) OR 
  public.has_role(auth.uid(), 'teacher'::app_role)
)
WITH CHECK (
  public.has_role(auth.uid(), 'admin'::app_role) OR 
  public.has_role(auth.uid(), 'teacher'::app_role)
);

-- Drop old delete policy
DROP POLICY IF EXISTS "Admins can delete contests" ON contests;

-- Create new policy that allows both admins and teachers to delete contests
CREATE POLICY "Admins and teachers can delete contests" 
ON contests 
FOR DELETE 
TO authenticated
USING (
  public.has_role(auth.uid(), 'admin'::app_role) OR 
  public.has_role(auth.uid(), 'teacher'::app_role)
);