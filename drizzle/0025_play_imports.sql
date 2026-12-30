CREATE TABLE IF NOT EXISTS play_imports (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  server TEXT NOT NULL,
  kind TEXT NOT NULL,
  provider TEXT NOT NULL,
  source_id TEXT,
  account TEXT NOT NULL DEFAULT '',
  label TEXT NOT NULL DEFAULT '',
  revision TEXT,
  shift INTEGER NOT NULL DEFAULT 0,
  first_ms INTEGER,
  last_ms INTEGER,
  plays INTEGER NOT NULL,
  marks INTEGER NOT NULL,
  days TEXT NOT NULL,
  bests TEXT,
  data BLOB NOT NULL,
  created_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS idx_play_imports_user ON play_imports(user_id,server);
