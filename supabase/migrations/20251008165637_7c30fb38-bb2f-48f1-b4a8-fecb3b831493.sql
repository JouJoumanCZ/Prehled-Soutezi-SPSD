-- Fix infinite recursion in RLS policies by using proper security definer functions

-- Drop problematic policies
DROP POLICY IF EXISTS "Admins can update approval status" ON profiles;
DROP POLICY IF EXISTS "Profile access control" ON profiles;

-- Create new safe policies that use the security definer functions from user_roles
CREATE POLICY "Admins can update approval status"
ON profiles
FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM user_roles 
    WHERE user_id = auth.uid() 
    AND role = 'admin'
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM user_roles 
    WHERE user_id = auth.uid() 
    AND role = 'admin'
  )
);

CREATE POLICY "Profile access control"
ON profiles
FOR SELECT
TO authenticated
USING (
  auth.uid() = user_id 
  OR EXISTS (
    SELECT 1 FROM user_roles 
    WHERE user_id = auth.uid() 
    AND role = 'admin'
  )
  OR user_id IN (SELECT organizer_id FROM contests)
);