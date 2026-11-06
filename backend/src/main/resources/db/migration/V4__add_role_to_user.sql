-- V4: Add role_id column to users table with FK to roles
-- S1: ALTER TABLE users ADD COLUMN role_id UUID REFERENCES roles(id)
-- S2: Create unique index to enforce one role per user (optional, but useful for clarity)

ALTER TABLE users ADD COLUMN role_id UUID REFERENCES roles(id);

-- Optional: unique index on role_id per user is implicit since it's a single column
-- But we can add an index for query performance
CREATE INDEX idx_users_role_id ON users(role_id);

-- Note: Existing users will have role_id = NULL (Sin rol)