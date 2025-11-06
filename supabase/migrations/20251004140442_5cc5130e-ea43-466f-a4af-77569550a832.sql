-- Update handle_new_identity to automatically approve users who link Google to existing email account
CREATE OR REPLACE FUNCTION public.handle_new_identity()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  user_profile RECORD;
  has_email_identity BOOLEAN;
BEGIN
  -- If this is a Google identity, check if user already exists
  IF NEW.provider = 'google' THEN
    -- Get the user's profile
    SELECT * INTO user_profile
    FROM public.profiles
    WHERE user_id = NEW.user_id;
    
    -- Check if user has an email identity (existing email/password account)
    SELECT EXISTS (
      SELECT 1 
      FROM auth.identities 
      WHERE user_id = NEW.user_id 
      AND provider = 'email'
    ) INTO has_email_identity;
    
    -- If user has email identity, automatically approve and enable Google auth
    IF has_email_identity = true THEN
      UPDATE public.profiles 
      SET 
        approved = true,
        google_auth_enabled = true
      WHERE user_id = NEW.user_id;
    -- If profile exists and is already approved, just enable Google auth
    ELSIF user_profile.approved = true THEN
      UPDATE public.profiles 
      SET google_auth_enabled = true
      WHERE user_id = NEW.user_id;
    ELSE
      -- This is a new Google signup without email account - reject it
      NULL;
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$;