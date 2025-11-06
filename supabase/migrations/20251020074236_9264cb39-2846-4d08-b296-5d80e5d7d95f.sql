-- Allow organizer_id to be NULL so contests can remain when user is deleted
ALTER TABLE public.contests 
ALTER COLUMN organizer_id DROP NOT NULL;

-- Drop existing foreign key constraint if it exists
ALTER TABLE public.contests 
DROP CONSTRAINT IF EXISTS contests_organizer_id_fkey;

-- Add new foreign key constraint with ON DELETE SET NULL
ALTER TABLE public.contests
ADD CONSTRAINT contests_organizer_id_fkey 
FOREIGN KEY (organizer_id) 
REFERENCES auth.users(id) 
ON DELETE SET NULL;