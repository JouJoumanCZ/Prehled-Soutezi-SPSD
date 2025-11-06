-- Create registrations table to track contest registrations
CREATE TABLE public.registrations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  contest_id UUID NOT NULL REFERENCES public.contests(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(contest_id, user_id)
);

-- Enable RLS
ALTER TABLE public.registrations ENABLE ROW LEVEL SECURITY;

-- Create policies for registrations
CREATE POLICY "Users can view their own registrations"
ON public.registrations
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can register for contests"
ON public.registrations
FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can cancel their own registrations"
ON public.registrations
FOR DELETE
USING (auth.uid() = user_id);

-- Admins can view all registrations
CREATE POLICY "Admins can view all registrations"
ON public.registrations
FOR SELECT
USING (EXISTS (
  SELECT 1 FROM profiles 
  WHERE profiles.user_id = auth.uid() 
  AND profiles.role = 'admin'
));

-- Create function to update contest participant count
CREATE OR REPLACE FUNCTION update_contest_participants()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    -- Increase participant count
    UPDATE contests 
    SET current_participants = current_participants + 1
    WHERE id = NEW.contest_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    -- Decrease participant count
    UPDATE contests 
    SET current_participants = current_participants - 1
    WHERE id = OLD.contest_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$;

-- Create triggers to automatically update participant count
CREATE TRIGGER update_participants_on_registration
  AFTER INSERT ON public.registrations
  FOR EACH ROW EXECUTE FUNCTION update_contest_participants();

CREATE TRIGGER update_participants_on_deregistration
  AFTER DELETE ON public.registrations
  FOR EACH ROW EXECUTE FUNCTION update_contest_participants();

-- Add trigger for updated_at
CREATE TRIGGER update_registrations_updated_at
  BEFORE UPDATE ON public.registrations
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();