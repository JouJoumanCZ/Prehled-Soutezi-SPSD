-- Update existing profiles with Google authentication to be approved
UPDATE public.profiles
SET approved = true, google_auth_enabled = true
WHERE user_id IN (
  SELECT user_id 
  FROM auth.identities 
  WHERE provider = 'google'
);