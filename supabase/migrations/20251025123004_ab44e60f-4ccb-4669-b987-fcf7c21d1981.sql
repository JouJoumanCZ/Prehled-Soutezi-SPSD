-- Create table for blocked support emails
CREATE TABLE public.blocked_support_emails (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE,
  reason TEXT,
  blocked_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.blocked_support_emails ENABLE ROW LEVEL SECURITY;

-- Admins can view all blocked emails
CREATE POLICY "Admins can view blocked emails"
ON public.blocked_support_emails
FOR SELECT
USING (is_admin());

-- Admins can insert blocked emails
CREATE POLICY "Admins can block emails"
ON public.blocked_support_emails
FOR INSERT
WITH CHECK (is_admin());

-- Admins can delete blocked emails (unblock)
CREATE POLICY "Admins can unblock emails"
ON public.blocked_support_emails
FOR DELETE
USING (is_admin());

-- Users can check if their email is blocked
CREATE POLICY "Users can check if blocked"
ON public.blocked_support_emails
FOR SELECT
USING (true);