CREATE TABLE IF NOT EXISTS source_playlogs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  source_id TEXT NOT NULL REFERENCES sources(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  provider TEXT NOT NULL DEFAULT '',
  song_id INTEGER NOT NULL,
  level_index INTEGER NOT NULL,
  song_name TEXT NOT NULL DEFAULT '',
  level TEXT NOT NULL DEFAULT '',
  score INTEGER NOT NULL,
  rank TEXT NOT NULL DEFAULT '',
  full_combo TEXT,
  full_chain TEXT,
  clear TEXT,
  play_time TEXT,
  played_at_ms INTEGER NOT NULL DEFAULT 0,
  track INTEGER,
  is_new_record INTEGER NOT NULL DEFAULT 0,
  time_precision TEXT NOT NULL DEFAULT 'minute',
  seq_order INTEGER NOT NULL DEFAULT 0,
  dedup_key TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  UNIQUE(source_id, dedup_key)
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS idx_source_playlogs_source_time ON source_playlogs(source_id, played_at_ms DESC, seq_order DESC, id DESC);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS idx_source_playlogs_user_time ON source_playlogs(user_id, played_at_ms DESC, seq_order DESC, id DESC);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS idx_source_playlogs_user_song ON source_playlogs(user_id, song_id, level_index, played_at_ms DESC);
