-- Update handle_new_identity to prevent new Google signups
-- Only allow Google login for users who already have an approved account
CREATE OR REPLACE FUNCTION public.handle_new_identity()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  user_profile RECORD;
BEGIN
  -- If this is a Google identity, check if user already exists and is approved
  IF NEW.provider = 'google' THEN
    -- Get the user's profile
    SELECT * INTO user_profile
    FROM public.profiles
    WHERE user_id = NEW.user_id;
    
    -- If profile exists and is approved, enable Google auth
    IF user_profile.approved = true THEN
      UPDATE public.profiles 
      SET google_auth_enabled = true
      WHERE user_id = NEW.user_id;
    ELSE
      -- This is a new Google signup or unapproved user - reject it
      -- We'll let the cleanup function handle deletion
      -- Just don't approve them
      NULL;
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$;