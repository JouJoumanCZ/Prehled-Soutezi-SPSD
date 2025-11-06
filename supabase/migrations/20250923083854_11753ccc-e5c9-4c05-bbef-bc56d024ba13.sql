-- Security fixes migration

-- 1. Create a security definer function to safely check user roles (fixes recursion issue)
CREATE OR REPLACE FUNCTION public.get_current_user_role()
RETURNS TEXT AS $$
  SELECT role FROM public.profiles WHERE user_id = auth.uid();
$$ LANGUAGE SQL SECURITY DEFINER STABLE SET search_path = public;

-- 2. Update problematic RLS policies on profiles table
DROP POLICY IF EXISTS "Admins can view all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Admins can update user roles" ON public.profiles;

-- Create new safer policies using the security definer function
CREATE POLICY "Admins can view all profiles" 
ON public.profiles 
FOR SELECT 
USING (public.get_current_user_role() = 'admin');

CREATE POLICY "Admins can update user roles" 
ON public.profiles 
FOR UPDATE 
USING (public.get_current_user_role() = 'admin' AND auth.uid() <> user_id)
WITH CHECK (public.get_current_user_role() = 'admin' AND auth.uid() <> user_id);

-- 3. Fix categories table access - require authentication instead of public access
DROP POLICY IF EXISTS "Anyone can view categories" ON public.categories;
CREATE POLICY "Authenticated users can view categories" 
ON public.categories 
FOR SELECT 
USING (auth.uid() IS NOT NULL);

-- 4. Add audit logging triggers for enhanced security monitoring
CREATE OR REPLACE FUNCTION public.log_admin_action()
RETURNS TRIGGER AS $$
DECLARE
  admin_role TEXT;
BEGIN
  -- Check if the current user is an admin
  SELECT public.get_current_user_role() INTO admin_role;
  
  IF admin_role = 'admin' THEN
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
      CASE 
        WHEN TG_OP = 'DELETE' THEN OLD.id
        ELSE NEW.id
      END,
      CASE 
        WHEN TG_OP IN ('UPDATE', 'DELETE') THEN row_to_json(OLD)
        ELSE NULL
      END,
      CASE 
        WHEN TG_OP IN ('INSERT', 'UPDATE') THEN row_to_json(NEW)
        ELSE NULL
      END
    );
  END IF;
  
  RETURN CASE TG_OP 
    WHEN 'DELETE' THEN OLD
    ELSE NEW
  END;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Create audit triggers for key tables
CREATE TRIGGER audit_contests_changes
  AFTER INSERT OR UPDATE OR DELETE ON public.contests
  FOR EACH ROW EXECUTE FUNCTION public.log_admin_action();

CREATE TRIGGER audit_categories_changes
  AFTER INSERT OR UPDATE OR DELETE ON public.categories
  FOR EACH ROW EXECUTE FUNCTION public.log_admin_action();

CREATE TRIGGER audit_profiles_role_changes
  AFTER UPDATE OF role ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.log_admin_action();

-- 5. Add a function to check if current user is admin (alternative to direct role checks)
CREATE OR REPLACE FUNCTION public.current_user_is_admin()
RETURNS BOOLEAN AS $$
  SELECT public.get_current_user_role() = 'admin';
$$ LANGUAGE SQL SECURITY DEFINER STABLE SET search_path = public;