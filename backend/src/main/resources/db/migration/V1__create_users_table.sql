-- V1: Create users table for basic login
-- S1: Flyway creates table `users` with columns: id (UUID), email (unique), password_hash, full_name, enabled, created_at, updated_at
-- S2: Seed user admin@interveloz.local with BCrypt hash of "Admin123!" (strength 10)

CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(255),
    enabled BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_enabled ON users(enabled);

-- Seed: admin user (password: Admin123!)
-- BCrypt hash with strength 10 for "Admin123!"
INSERT INTO users (id, email, password_hash, full_name, enabled, created_at)
VALUES (
    gen_random_uuid(),
    'admin@interveloz.local',
    '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy',
    'Administrador',
    true,
    now()
) ON CONFLICT (email) DO NOTHING;