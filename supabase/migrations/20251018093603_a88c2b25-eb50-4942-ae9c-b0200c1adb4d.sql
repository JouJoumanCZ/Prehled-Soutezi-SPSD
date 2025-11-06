-- Drop and recreate handle_new_user to properly handle class-based approval
DROP FUNCTION IF EXISTS public.handle_new_user() CASCADE;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  teacher_class_id UUID;
BEGIN
  -- Get the teacher class ID
  SELECT id INTO teacher_class_id
  FROM public.classes
  WHERE name = 'učitel'
  LIMIT 1;

  -- Insert profile with class_id from metadata if available
  INSERT INTO public.profiles (
    user_id, 
    email, 
    full_name, 
    class_id,
    approved, 
    google_auth_enabled
  )
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    COALESCE((NEW.raw_user_meta_data->>'class_id')::UUID, NULL),
    false,  -- Will be updated by handle_profile_class_approval trigger
    false   -- Will be updated by identity trigger
  );
  
  RETURN NEW;
END;
$$;

-- Create trigger to automatically approve students (non-teachers)
CREATE OR REPLACE FUNCTION public.handle_profile_class_approval()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  teacher_class_id UUID;
  is_teacher BOOLEAN;
BEGIN
  -- Only run on INSERT or when class_id changes
  IF (TG_OP = 'INSERT' OR (TG_OP = 'UPDATE' AND OLD.class_id IS DISTINCT FROM NEW.class_id)) THEN
    -- Get the teacher class ID
    SELECT id INTO teacher_class_id
    FROM public.classes
    WHERE name = 'učitel'
    LIMIT 1;
    
    -- Check if the user's class is teacher
    is_teacher := (NEW.class_id = teacher_class_id);
    
    -- Auto-approve if not a teacher, require manual approval for teachers
    IF NOT is_teacher AND NEW.class_id IS NOT NULL THEN
      NEW.approved := true;
    ELSE
      NEW.approved := false;
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Drop existing trigger if it exists
DROP TRIGGER IF EXISTS on_profile_class_approval ON public.profiles;

-- Create trigger for automatic approval based on class
CREATE TRIGGER on_profile_class_approval
  BEFORE INSERT OR UPDATE OF class_id ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_profile_class_approval();

-- Recreate the auth trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW 
  EXECUTE FUNCTION public.handle_new_user();