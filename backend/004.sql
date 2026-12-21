ALTER TABLE profiles ADD COLUMN math smallint CHECK (math BETWEEN 0 AND 500);
GRANT UPDATE (math) ON profiles TO probesh_api;
