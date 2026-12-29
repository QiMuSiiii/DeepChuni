CREATE TABLE IF NOT EXISTS user_trophies (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  trophy_id INTEGER NOT NULL,
  trophy TEXT NOT NULL,
  updated_at INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, trophy_id)
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS idx_user_trophies_user ON user_trophies(user_id);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS user_characters (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  char_id INTEGER NOT NULL,
  name TEXT NOT NULL DEFAULT '',
  level INTEGER NOT NULL DEFAULT 1,
  fav INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, char_id)
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS idx_user_characters_user ON user_characters(user_id);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS user_collection_meta (
  user_id TEXT PRIMARY KEY NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  trophies_backfilled_at INTEGER NOT NULL DEFAULT 0,
  characters_backfilled_at INTEGER NOT NULL DEFAULT 0,
  collections_json TEXT NOT NULL DEFAULT '{}',
  max_earned_board TEXT NOT NULL DEFAULT 'none',
  max_class_base INTEGER NOT NULL DEFAULT 0,
  max_class_medal INTEGER NOT NULL DEFAULT 0,
  equipped_json TEXT NOT NULL DEFAULT '{}',
  updated_at INTEGER NOT NULL DEFAULT 0
);
