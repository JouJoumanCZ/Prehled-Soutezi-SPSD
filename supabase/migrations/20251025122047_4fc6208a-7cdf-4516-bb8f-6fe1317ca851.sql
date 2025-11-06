-- Add RLS policy for admins to delete support requests
CREATE POLICY "Admins can delete support requests"
ON public.support_requests
FOR DELETE
USING (is_admin());