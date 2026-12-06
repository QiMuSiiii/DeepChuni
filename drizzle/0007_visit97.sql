-- Historical visits were not recorded; do not infer them from sync or login time.
ALTER TABLE users ADD COLUMN last_visit_at INTEGER;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS users_last_visit97 ON users(last_visit_at DESC);
