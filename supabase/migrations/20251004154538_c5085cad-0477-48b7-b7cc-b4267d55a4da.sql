-- Create classes table
CREATE TABLE public.classes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.classes ENABLE ROW LEVEL SECURITY;

-- Policies for classes
CREATE POLICY "Everyone can view classes"
ON public.classes
FOR SELECT
USING (true);

CREATE POLICY "Admins can manage classes"
ON public.classes
FOR ALL
USING (is_admin());

-- Add class_id to profiles
ALTER TABLE public.profiles
ADD COLUMN class_id UUID REFERENCES public.classes(id);

-- Add trigger for updated_at
CREATE TRIGGER update_classes_updated_at
BEFORE UPDATE ON public.classes
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();