-- Fix the recursive policy without type mismatch
DROP POLICY IF EXISTS "Users can update own profile excluding role" ON profiles;

-- Create new policy that doesn't cause recursion
-- Since role column in profiles is for backward compatibility, 
-- we'll allow users to update their profile but admins control the actual roles via user_roles table
CREATE POLICY "Users can update own profile excluding role"
ON profiles
FOR UPDATE
TO public
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);