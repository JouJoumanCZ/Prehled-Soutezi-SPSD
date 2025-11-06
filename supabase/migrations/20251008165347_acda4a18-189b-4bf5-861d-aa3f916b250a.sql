-- Fix existing teacher profile without class_id
UPDATE profiles 
SET class_id = (SELECT id FROM classes WHERE name = 'učitel' LIMIT 1)
WHERE email = 'official.joujouman@gmail.com' AND class_id IS NULL;