-- Insert default class 2.A
INSERT INTO public.classes (name) VALUES ('2.A');

-- Set all existing users to class 2.A
UPDATE public.profiles
SET class_id = (SELECT id FROM public.classes WHERE name = '2.A')
WHERE class_id IS NULL;