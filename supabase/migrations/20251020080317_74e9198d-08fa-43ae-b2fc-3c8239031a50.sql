-- Update the insert policy for contests to check if teachers are approved
DROP POLICY IF EXISTS "Admins and teachers can insert contests" ON public.contests;

CREATE POLICY "Admins and teachers can insert contests" 
ON public.contests 
FOR INSERT 
WITH CHECK (
  has_role(auth.uid(), 'admin'::app_role) 
  OR 
  (has_role(auth.uid(), 'teacher'::app_role) AND EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE user_id = auth.uid() 
    AND approved = true
  ))
);