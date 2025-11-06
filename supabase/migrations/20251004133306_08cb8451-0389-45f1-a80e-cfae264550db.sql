-- First, update the existing Google account that wasn't approved
UPDATE public.profiles 
SET approved = true, google_auth_enabled = true
WHERE user_id = '4e97c921-df52-4ee1-8eee-0e8a31c4cb75';

-- Drop the old trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Update handle_new_user function to always approve and enable google_auth,
-- then check and update after identities are created
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
  -- Insert profile with approval by default (will be updated by identity trigger)
  INSERT INTO public.profiles (user_id, email, full_name, approved, google_auth_enabled)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    false,  -- Will be updated by identity trigger
    false   -- Will be updated by identity trigger
  );
  
  RETURN NEW;
END;
$$;

-- Create a new trigger function for identity creation
CREATE OR REPLACE FUNCTION public.handle_new_identity()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
BEGIN
  -- If this is a Google identity, auto-approve the user
  IF NEW.provider = 'google' THEN
    UPDATE public.profiles 
    SET approved = true, google_auth_enabled = true
    WHERE user_id = NEW.user_id;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Recreate the user trigger
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Create trigger for identity creation (this runs after Google OAuth)
CREATE TRIGGER on_auth_identity_created
  AFTER INSERT ON auth.identities
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_identity();