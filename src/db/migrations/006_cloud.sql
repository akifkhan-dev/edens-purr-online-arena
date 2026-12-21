CREATE TABLE IF NOT EXISTS explore_vault (
 user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
 recovery_hash TEXT UNIQUE,
 slots JSONB NOT NULL DEFAULT '{}'::jsonb
);
