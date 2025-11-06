-- Create storage bucket for contest files
INSERT INTO storage.buckets (id, name, public)
VALUES ('contest-files', 'contest-files', true);

-- Create RLS policies for contest files bucket
CREATE POLICY "Authenticated users can view contest files"
ON storage.objects FOR SELECT
USING (bucket_id = 'contest-files' AND auth.uid() IS NOT NULL);

CREATE POLICY "Admins and teachers can upload contest files"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'contest-files' AND 
  (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'teacher'::app_role))
);

CREATE POLICY "Admins and teachers can delete contest files"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'contest-files' AND 
  (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'teacher'::app_role))
);

-- Add attachments column to contests table
ALTER TABLE contests ADD COLUMN IF NOT EXISTS attachments jsonb DEFAULT '[]'::jsonb;