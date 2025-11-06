-- Update the profile access control policy to allow users to see organizer names
DROP POLICY IF EXISTS "Profile access control" ON public.profiles;

CREATE POLICY "Profile access control" ON public.profiles
FOR SELECT USING (
  -- Users can see their own profile
  (auth.uid() = user_id) OR 
  -- Admins can see all profiles
  (get_current_user_role() = 'admin'::text) OR
  -- Anyone can see basic info of contest organizers
  (user_id IN (
    SELECT organizer_id FROM public.contests
  ))
);