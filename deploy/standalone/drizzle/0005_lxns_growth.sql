ALTER TABLE users ADD COLUMN password_login_enabled INTEGER NOT NULL DEFAULT 1;
--> statement-breakpoint
CREATE TABLE external_auth_states (
 state_hash TEXT PRIMARY KEY NOT NULL,
 user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
 verifier TEXT NOT NULL,
 expires_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX external_auth_expiry ON external_auth_states(expires_at);
--> statement-breakpoint
CREATE TABLE upstream_limiter (
 provider TEXT PRIMARY KEY NOT NULL,
 next_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE source_health (
 source_id TEXT PRIMARY KEY NOT NULL REFERENCES sources(id) ON DELETE CASCADE,
 status TEXT NOT NULL,
 attempted_at INTEGER NOT NULL,
 succeeded_at INTEGER,
 error_code TEXT,
 error_message TEXT
);
--> statement-breakpoint
CREATE TABLE source_snapshots (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 source_id TEXT NOT NULL REFERENCES sources(id) ON DELETE CASCADE,
 recorded_at INTEGER NOT NULL,
 fingerprint TEXT NOT NULL,
 summary TEXT NOT NULL,
 changes TEXT NOT NULL,
 records TEXT NOT NULL
);
--> statement-breakpoint
CREATE INDEX snapshots_source_time ON source_snapshots(source_id,id DESC);
--> statement-breakpoint
CREATE TABLE lookup_cache (
 cache_key TEXT PRIMARY KEY NOT NULL,
 payload TEXT NOT NULL,
 expires_at INTEGER NOT NULL
);
