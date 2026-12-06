CREATE TABLE IF NOT EXISTS feedbacks (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 user_id TEXT,
 username TEXT,
 content TEXT NOT NULL,
 is_public INTEGER NOT NULL DEFAULT 0,
 is_anonymous INTEGER NOT NULL DEFAULT 0,
 anon_avatar_id TEXT,
 anon_avatar_name TEXT,
 created_at TEXT NOT NULL,
 client_ip TEXT
);
