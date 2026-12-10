CREATE TABLE IF NOT EXISTS feedback_likes (
 feedback_id INTEGER NOT NULL REFERENCES feedbacks(id) ON DELETE CASCADE,
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 created_at TEXT NOT NULL,
 PRIMARY KEY (feedback_id, user_id)
);
CREATE TABLE IF NOT EXISTS feedback_comments (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 feedback_id INTEGER NOT NULL REFERENCES feedbacks(id) ON DELETE CASCADE,
 user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 username TEXT NOT NULL,
 avatar_id TEXT NOT NULL,
 content TEXT NOT NULL CHECK (length(content) BETWEEN 1 AND 500),
 created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS feedback_comments_thread ON feedback_comments(feedback_id, id);
CREATE INDEX IF NOT EXISTS feedback_comments_user ON feedback_comments(user_id);
CREATE INDEX IF NOT EXISTS feedback_public_recent ON feedbacks(is_public, id DESC);
