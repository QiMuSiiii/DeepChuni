CREATE TABLE IF NOT EXISTS qq_bot_contexts149(
 qq_id TEXT PRIMARY KEY,
 spec TEXT NOT NULL,
 page INTEGER NOT NULL,
 total_pages INTEGER NOT NULL,
 expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_qq_bot_contexts149_exp ON qq_bot_contexts149(expires_at);
