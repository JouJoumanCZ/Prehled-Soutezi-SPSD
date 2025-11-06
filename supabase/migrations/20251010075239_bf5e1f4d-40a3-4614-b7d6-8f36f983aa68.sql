-- Create function to delete contest files from storage
CREATE OR REPLACE FUNCTION public.delete_contest_files()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, storage
AS $$
DECLARE
  attachment JSONB;
  file_path TEXT;
BEGIN
  -- Loop through all attachments and delete files from storage
  IF OLD.attachments IS NOT NULL THEN
    FOR attachment IN SELECT * FROM jsonb_array_elements(OLD.attachments)
    LOOP
      -- Extract file path from URL
      file_path := attachment->>'url';
      
      -- Remove the base URL to get just the path
      file_path := regexp_replace(file_path, '^.*/contest-files/', '');
      
      -- Delete the file from storage
      DELETE FROM storage.objects 
      WHERE bucket_id = 'contest-files' 
      AND name = file_path;
    END LOOP;
  END IF;
  
  RETURN OLD;
END;
$$;

-- Create trigger to automatically delete files when contest is deleted
DROP TRIGGER IF EXISTS delete_contest_files_trigger ON public.contests;
CREATE TRIGGER delete_contest_files_trigger
BEFORE DELETE ON public.contests
FOR EACH ROW
EXECUTE FUNCTION public.delete_contest_files();