-- Delete profiles that are not vojtech.garcic@gmail.com
DELETE FROM profiles 
WHERE email != 'vojtech.garcic@gmail.com';

-- Create a temporary function to delete auth users (excluding vojtech.garcic@gmail.com)
CREATE OR REPLACE FUNCTION cleanup_non_vojtech_users()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    user_record record;
BEGIN
    -- Get all auth users except vojtech.garcic@gmail.com
    FOR user_record IN 
        SELECT id, email 
        FROM auth.users 
        WHERE email != 'vojtech.garcic@gmail.com'
    LOOP
        -- Delete each user (this will cascade and clean up related data)
        DELETE FROM auth.users WHERE id = user_record.id;
        RAISE NOTICE 'Deleted user: % (%)', user_record.email, user_record.id;
    END LOOP;
END;
$$;

-- Execute the cleanup function
SELECT cleanup_non_vojtech_users();

-- Drop the temporary function
DROP FUNCTION cleanup_non_vojtech_users();