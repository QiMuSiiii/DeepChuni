-- DeepChuni v107 admin visit count & leaderboard index migration (deduplicated from 0009_v106_samples.sql)
ALTER TABLE users ADD COLUMN visit_count INTEGER NOT NULL DEFAULT 0;
UPDATE users SET visit_count = MAX(COALESCE(login_count, 0), CASE WHEN last_visit_at IS NOT NULL THEN 1 ELSE 0 END) WHERE COALESCE(visit_count, 0) = 0;
CREATE INDEX IF NOT EXISTS users_visit_count107 ON users(visit_count DESC, last_visit_at DESC);
CREATE TABLE IF NOT EXISTS leaderboard_charts107(source_id TEXT NOT NULL REFERENCES sources(id) ON DELETE CASCADE,song_id INTEGER NOT NULL,difficulty INTEGER NOT NULL,score INTEGER NOT NULL,lamp TEXT NOT NULL DEFAULT '',PRIMARY KEY(source_id,song_id,difficulty));
CREATE INDEX IF NOT EXISTS idx_lb_charts107 ON leaderboard_charts107(song_id,difficulty,score DESC);
CREATE TABLE IF NOT EXISTS leaderboard_indexed107(source_id TEXT PRIMARY KEY REFERENCES sources(id) ON DELETE CASCADE,synced_at INTEGER NOT NULL);
