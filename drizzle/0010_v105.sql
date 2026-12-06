ALTER TABLE sources ADD COLUMN summary_meta TEXT;
--> statement-breakpoint
ALTER TABLE sources ADD COLUMN source_tag TEXT NOT NULL DEFAULT 'cn_arcade';
--> statement-breakpoint
ALTER TABLE sources ADD COLUMN sample_eligible INTEGER NOT NULL DEFAULT 1;
--> statement-breakpoint
UPDATE sources SET sample_eligible = 0 WHERE provider IN ('csv','json','manual') OR mode IN ('developer','csv','json','manual') OR json_extract(payload,'$.partial') = 1;
UPDATE sources SET source_tag = 'other' WHERE provider IN ('csv','json','manual') AND source_tag = 'cn_arcade';
--> statement-breakpoint
ALTER TABLE users ADD COLUMN preferences_json TEXT NOT NULL DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE feedbacks ADD COLUMN status TEXT NOT NULL DEFAULT 'pending';
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS user_todos (
 id TEXT PRIMARY KEY NOT NULL,
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 song_id INTEGER NOT NULL,
 difficulty INTEGER NOT NULL,
 target_type TEXT NOT NULL DEFAULT 'score',
 target_value INTEGER NOT NULL DEFAULT 1007500,
 note TEXT NOT NULL DEFAULT '',
 status TEXT NOT NULL DEFAULT 'pending',
 baseline_score INTEGER,
 baseline_combo TEXT,
 resolved_score INTEGER,
 resolved_at INTEGER,
 created_at INTEGER NOT NULL,
 updated_at INTEGER NOT NULL,
 UNIQUE(user_id, song_id, difficulty)
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS user_todos_owner ON user_todos(user_id, status, updated_at DESC);
