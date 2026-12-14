CREATE INDEX IF NOT EXISTS idx_lb_charts139 ON leaderboard_charts107(song_id, difficulty, score DESC, lamp, source_id);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS idx_sources_provider139 ON sources(provider, user_id);
