-- Drop existing INSERT policy for registrations
DROP POLICY IF EXISTS "Users can register for contests" ON public.registrations;

-- Create new policy that only allows approved users to register
CREATE POLICY "Approved users can register for contests"
ON public.registrations
FOR INSERT
WITH CHECK (
  auth.uid() = user_id 
  AND EXISTS (
    SELECT 1 FROM public.profiles
    WHERE profiles.user_id = auth.uid()
    AND profiles.approved = true
  )
);