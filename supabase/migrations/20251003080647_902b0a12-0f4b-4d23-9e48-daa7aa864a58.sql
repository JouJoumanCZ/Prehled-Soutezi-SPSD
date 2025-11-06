-- Update the handle_new_user function to automatically approve Google users
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  has_google_provider boolean;
BEGIN
  -- Check if user has Google provider
  has_google_provider := EXISTS (
    SELECT 1 
    FROM auth.identities 
    WHERE user_id = NEW.id 
    AND provider = 'google'
  );

  -- Insert profile with automatic approval for Google users
  INSERT INTO public.profiles (user_id, email, full_name, approved, google_auth_enabled)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    has_google_provider,  -- Auto-approve Google users
    has_google_provider   -- Enable Google auth for Google users
  );
  
  RETURN NEW;
END;
$function$;