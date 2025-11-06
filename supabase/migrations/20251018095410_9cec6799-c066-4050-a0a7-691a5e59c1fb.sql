-- Create function to automatically assign roles based on class
CREATE OR REPLACE FUNCTION public.assign_role_based_on_class()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  teacher_class_id UUID;
  is_teacher BOOLEAN;
  role_to_assign app_role;
BEGIN
  -- Only proceed if class_id is set
  IF NEW.class_id IS NOT NULL THEN
    -- Get the teacher class ID
    SELECT id INTO teacher_class_id
    FROM public.classes
    WHERE name = 'učitel'
    LIMIT 1;
    
    -- Determine if this is a teacher
    is_teacher := (NEW.class_id = teacher_class_id);
    
    -- Set the appropriate role
    IF is_teacher THEN
      role_to_assign := 'teacher'::app_role;
    ELSE
      role_to_assign := 'student'::app_role;
    END IF;
    
    -- Insert the role (ignore if already exists)
    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.user_id, role_to_assign)
    ON CONFLICT (user_id, role) DO NOTHING;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Drop existing trigger if it exists
DROP TRIGGER IF EXISTS on_profile_assign_role ON public.profiles;

-- Create trigger to assign role when profile is created or class_id is updated
CREATE TRIGGER on_profile_assign_role
  AFTER INSERT OR UPDATE OF class_id ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.assign_role_based_on_class();