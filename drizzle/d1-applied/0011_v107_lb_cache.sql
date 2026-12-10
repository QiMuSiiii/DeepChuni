-- DeepChuni v107.10: Daily 00:00 (UTC+8) cached leaderboard snapshots
CREATE TABLE IF NOT EXISTS leaderboard_snapshots108(
  cache_key TEXT PRIMARY KEY,
  day_key TEXT NOT NULL,
  payload TEXT NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_lb_snapshots108_day ON leaderboard_snapshots108(day_key);
