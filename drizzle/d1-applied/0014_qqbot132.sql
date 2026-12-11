CREATE TABLE IF NOT EXISTS qq_bot_links132 (
 qq_id TEXT PRIMARY KEY NOT NULL,
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 linked_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS qq_bot_links132_user ON qq_bot_links132(user_id);
CREATE TABLE IF NOT EXISTS qq_bot_challenges132 (
 qq_id TEXT PRIMARY KEY NOT NULL,
 code_hash TEXT NOT NULL UNIQUE,
 user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
 confirm_hash TEXT,
 expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS qq_bot_challenges132_expiry ON qq_bot_challenges132(expires_at);
CREATE TABLE IF NOT EXISTS qq_bot_receipts132 (
 id TEXT PRIMARY KEY NOT NULL,
 expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS qq_bot_receipts132_expiry ON qq_bot_receipts132(expires_at);
