-- V9: Add token_lookup column for fast refresh token lookup
-- S1: token_lookup stores SHA-256 of raw token for O(1) lookup, token_hash remains BCrypt for verification

ALTER TABLE refresh_tokens ADD COLUMN token_lookup VARCHAR(64) NOT NULL DEFAULT '';

-- Populate existing tokens with SHA-256 lookup (using first 16 chars of token_hash as fallback identifier)
-- This is a best-effort for existing data; new tokens will have proper lookup
UPDATE refresh_tokens SET token_lookup = encode(sha256(token_hash::bytea), 'hex') WHERE token_lookup = '';

CREATE INDEX idx_refresh_tokens_token_lookup ON refresh_tokens(token_lookup);

ALTER TABLE refresh_tokens ALTER COLUMN token_lookup SET NOT NULL;