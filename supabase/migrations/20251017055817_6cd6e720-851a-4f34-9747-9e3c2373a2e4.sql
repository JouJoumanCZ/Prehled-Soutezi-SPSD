-- Update handle_new_identity function to properly set google_auth_enabled
CREATE OR REPLACE FUNCTION public.handle_new_identity()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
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
    -- If this is a pure Google signup, just enable google auth (keep approved = false for admin review)
    ELSE
      UPDATE public.profiles 
      SET google_auth_enabled = true
      WHERE user_id = NEW.user_id;
    END IF;
  END IF;
  
  RETURN NEW;
END;
$function$;