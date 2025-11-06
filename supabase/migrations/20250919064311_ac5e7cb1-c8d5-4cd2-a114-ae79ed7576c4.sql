-- Add INSERT policy for profiles table to allow new user creation
CREATE POLICY "Allow inserting own profile during signup" 
ON public.profiles 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);