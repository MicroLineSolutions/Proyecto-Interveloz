-- V6: Assign SUPER_ADMIN role to admin user (master data)
-- S1: Assign SUPER_ADMIN role to admin@interveloz.local if role_id is NULL
-- This ensures fresh deployments have the admin user with a role from the start

UPDATE users
SET role_id = (SELECT id FROM roles WHERE name = 'SUPER_ADMIN')
WHERE email = 'admin@interveloz.local'
  AND role_id IS NULL;
