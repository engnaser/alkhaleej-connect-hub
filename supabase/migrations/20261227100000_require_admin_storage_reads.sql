BEGIN;
SET LOCAL lock_timeout='3s';
DROP POLICY IF EXISTS "Read only published design images" ON storage.objects;
COMMIT;
