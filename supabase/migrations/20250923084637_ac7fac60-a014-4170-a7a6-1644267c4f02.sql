-- Fix user profile privacy - ensure users can only see their own profiles
-- Drop existing conflicting SELECT policies and create a single comprehensive one

-- Drop the existing SELECT policies on profiles table
DROP POLICY IF EXISTS "Admins can view all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;

-- Create a single, secure SELECT policy that covers both admin and user access
CREATE POLICY "Profile access control" 
ON public.profiles 
FOR SELECT 
USING (
  -- Users can see their own profile OR admin users can see all profiles
  (auth.uid() = user_id) OR (public.get_current_user_role() = 'admin')
);

-- Also ensure that the function we're using is properly secured
-- Update the function to be more explicit and secure
CREATE OR REPLACE FUNCTION public.get_current_user_role()
RETURNS TEXT AS $$
  SELECT role 
  FROM public.profiles 
  WHERE user_id = auth.uid()
  LIMIT 1;
$$ LANGUAGE SQL SECURITY DEFINER STABLE SET search_path = public;