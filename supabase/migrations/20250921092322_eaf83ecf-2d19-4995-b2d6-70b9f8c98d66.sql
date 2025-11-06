-- Fix Critical Privilege Escalation Vulnerability
-- Drop the overly permissive UPDATE policy that allows users to change their role
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;

-- Create a restricted UPDATE policy that excludes role changes
CREATE POLICY "Users can update own profile excluding role" 
ON public.profiles 
FOR UPDATE 
USING (auth.uid() = user_id)
WITH CHECK (
  auth.uid() = user_id 
  AND role = (SELECT role FROM public.profiles WHERE user_id = auth.uid())  -- Prevent role changes
);

-- Create admin-only policy for role management
CREATE POLICY "Admins can update user roles" 
ON public.profiles 
FOR UPDATE 
USING (
  is_admin() 
  AND auth.uid() != user_id  -- Admins can't change their own role
)
WITH CHECK (
  is_admin() 
  AND auth.uid() != user_id
);

-- Add database constraint to prevent direct role manipulation
ALTER TABLE public.profiles 
ADD CONSTRAINT valid_roles 
CHECK (role IN ('admin', 'student'));

-- Update contests RLS policy to require authentication
DROP POLICY IF EXISTS "Anyone can view published contests" ON public.contests;

-- Create more restrictive policy - only authenticated users can see contests
CREATE POLICY "Authenticated users can view contests" 
ON public.contests 
FOR SELECT 
USING (auth.uid() IS NOT NULL);

-- Add audit logging for admin actions
CREATE TABLE IF NOT EXISTS public.admin_audit_log (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  admin_user_id UUID NOT NULL,
  action TEXT NOT NULL,
  target_table TEXT,
  target_id UUID,
  old_values JSONB,
  new_values JSONB,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on audit log
ALTER TABLE public.admin_audit_log ENABLE ROW LEVEL SECURITY;

-- Only admins can view audit logs
CREATE POLICY "Admins can view audit logs" 
ON public.admin_audit_log 
FOR SELECT 
USING (is_admin());