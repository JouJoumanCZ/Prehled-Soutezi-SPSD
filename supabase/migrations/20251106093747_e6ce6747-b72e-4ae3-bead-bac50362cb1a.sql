-- Allow admins to insert email settings if needed
CREATE POLICY "Admins can insert email settings"
ON public.email_settings
FOR INSERT
TO authenticated
WITH CHECK (is_admin());

-- Ensure there's always an initial record
INSERT INTO public.email_settings (sending_enabled)
SELECT true
WHERE NOT EXISTS (SELECT 1 FROM public.email_settings);
