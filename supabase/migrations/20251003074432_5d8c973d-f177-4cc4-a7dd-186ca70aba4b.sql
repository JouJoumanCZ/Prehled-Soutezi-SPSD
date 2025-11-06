-- Add column to track Google authentication permission
ALTER TABLE public.profiles
ADD COLUMN google_auth_enabled boolean DEFAULT false;

-- Update RLS policy to allow users to update their own google_auth_enabled status
CREATE POLICY "Users can update own google auth status"
ON public.profiles
FOR UPDATE
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);