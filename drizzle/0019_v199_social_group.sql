CREATE TABLE IF NOT EXISTS qq_group_members199 (
 group_id TEXT NOT NULL,
 qq_id TEXT NOT NULL,
 user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
 display_name TEXT NOT NULL DEFAULT '',
 opted_out INTEGER NOT NULL DEFAULT 0,
 guess_week TEXT NOT NULL DEFAULT '',
 guess_wins INTEGER NOT NULL DEFAULT 0,
 guess_points INTEGER NOT NULL DEFAULT 0,
 last_seen_at INTEGER NOT NULL,
 PRIMARY KEY (group_id, qq_id)
);
CREATE INDEX IF NOT EXISTS idx_qq_group_members199_group ON qq_group_members199(group_id, opted_out, last_seen_at);
CREATE INDEX IF NOT EXISTS idx_qq_group_members199_user ON qq_group_members199(user_id);
CREATE TABLE IF NOT EXISTS user_rivals199 (
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 rival_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 alias TEXT NOT NULL DEFAULT '',
 created_at INTEGER NOT NULL,
 PRIMARY KEY (user_id, rival_user_id)
);
CREATE INDEX IF NOT EXISTS idx_user_rivals199_user ON user_rivals199(user_id, created_at);
CREATE TABLE IF NOT EXISTS user_showcase199 (
 user_id TEXT PRIMARY KEY NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 handle TEXT UNIQUE,
 showcase_enabled INTEGER NOT NULL DEFAULT 0,
 rival_enabled INTEGER NOT NULL DEFAULT 0,
 bio TEXT NOT NULL DEFAULT '',
 pinned_json TEXT NOT NULL DEFAULT '[]',
 updated_at INTEGER NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_user_showcase199_handle ON user_showcase199(handle);
