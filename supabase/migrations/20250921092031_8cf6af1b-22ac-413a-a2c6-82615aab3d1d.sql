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
  AND OLD.role = NEW.role  -- Prevent role changes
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

-- Protect organizer information by creating a view for public contest access
CREATE OR REPLACE VIEW public.contests_public AS 
SELECT 
  id,
  title,
  description,
  category,
  start_date,
  end_date,
  registration_deadline,
  max_participants,
  current_participants,
  rules,
  prizes,
  status,
  image_url,
  created_at,
  updated_at
FROM public.contests;

-- Update contests RLS policy to use the view approach instead
DROP POLICY IF EXISTS "Anyone can view published contests" ON public.contests;

-- Create more restrictive policy - only authenticated users can see full contest details
CREATE POLICY "Authenticated users can view contests" 
ON public.contests 
FOR SELECT 
USING (auth.uid() IS NOT NULL);

-- Admins can see all contest details including organizer_id
CREATE POLICY "Admins can view all contest details" 
ON public.contests 
FOR SELECT 
USING (is_admin());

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

-- Create function to log admin actions
CREATE OR REPLACE FUNCTION public.log_admin_action()
RETURNS TRIGGER AS $$
BEGIN
  IF is_admin() THEN
    INSERT INTO public.admin_audit_log (
      admin_user_id,
      action,
      target_table,
      target_id,
      old_values,
      new_values
    ) VALUES (
      auth.uid(),
      TG_OP,
      TG_TABLE_NAME,
      COALESCE(NEW.id, OLD.id),
      CASE WHEN TG_OP = 'DELETE' THEN to_jsonb(OLD) ELSE NULL END,
      CASE WHEN TG_OP IN ('INSERT', 'UPDATE') THEN to_jsonb(NEW) ELSE NULL END
    );
  END IF;
  
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Add audit triggers for contests table
CREATE TRIGGER audit_contests_changes
AFTER INSERT OR UPDATE OR DELETE ON public.contests
FOR EACH ROW EXECUTE FUNCTION public.log_admin_action();