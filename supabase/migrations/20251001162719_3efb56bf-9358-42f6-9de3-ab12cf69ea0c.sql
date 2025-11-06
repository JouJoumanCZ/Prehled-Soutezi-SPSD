-- Add approved column to profiles table
ALTER TABLE public.profiles 
ADD COLUMN approved boolean NOT NULL DEFAULT false;

-- Set existing profiles as approved (only vojtech.garcic@gmail.com should exist)
UPDATE public.profiles 
SET approved = true 
WHERE email = 'vojtech.garcic@gmail.com';

-- Update the handle_new_user function to set approved = false for new users
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (user_id, email, full_name, approved)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    false  -- New users are not approved by default
  );
  RETURN NEW;
END;
$$;

-- Add RLS policy for admins to update approval status
CREATE POLICY "Admins can update approval status" 
ON public.profiles 
FOR UPDATE 
USING (is_admin())
WITH CHECK (is_admin());