CREATE TABLE users (
 id TEXT PRIMARY KEY NOT NULL,
 username TEXT NOT NULL UNIQUE,
 display_name TEXT NOT NULL,
 password_hash TEXT NOT NULL,
 password_salt TEXT NOT NULL,
 qq TEXT,
 created_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE sessions (
 token_hash TEXT PRIMARY KEY NOT NULL,
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 expires_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX sessions_owner ON sessions(user_id);
--> statement-breakpoint
CREATE TABLE sources (
 id TEXT PRIMARY KEY NOT NULL,
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 provider TEXT NOT NULL,
 mode TEXT NOT NULL,
 friend_code TEXT NOT NULL,
 credentials TEXT NOT NULL,
 payload TEXT NOT NULL,
 synced_at INTEGER NOT NULL,
 refreshing_until INTEGER,
 UNIQUE(user_id,provider,friend_code)
);
--> statement-breakpoint
CREATE TABLE oauth_states (
 state_hash TEXT PRIMARY KEY NOT NULL,
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 verifier TEXT NOT NULL,
 expires_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE auth_attempts (
 attempt_key TEXT PRIMARY KEY NOT NULL,
 count INTEGER NOT NULL,
 expires_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE samples (
 sample_key TEXT PRIMARY KEY NOT NULL,
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 source_id TEXT NOT NULL REFERENCES sources(id) ON DELETE CASCADE,
 version INTEGER NOT NULL,
 rating_band REAL NOT NULL,
 submitted_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX samples_cohort ON samples(version,rating_band);
--> statement-breakpoint
CREATE TABLE sample_charts (
 sample_key TEXT NOT NULL REFERENCES samples(sample_key) ON DELETE CASCADE,
 song_id INTEGER NOT NULL,
 difficulty INTEGER NOT NULL,
 score INTEGER NOT NULL,
 rank TEXT NOT NULL,
 lamp TEXT NOT NULL,
 in_best INTEGER NOT NULL,
 PRIMARY KEY(sample_key,song_id,difficulty)
);
