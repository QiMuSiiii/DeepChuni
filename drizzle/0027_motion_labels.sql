CREATE TABLE motion_label_sections (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  chart_key TEXT NOT NULL,
  geometry_sha256 TEXT NOT NULL,
  measure INTEGER NOT NULL CHECK(measure > 0),
  payload_json TEXT NOT NULL,
  payload_bytes INTEGER NOT NULL CHECK(payload_bytes > 0),
  anchor_ids TEXT NOT NULL,
  PRIMARY KEY(user_id, chart_key, geometry_sha256, measure)
);
--> statement-breakpoint
CREATE INDEX motion_sections_coverage ON motion_label_sections(chart_key, geometry_sha256, measure);
--> statement-breakpoint
CREATE TABLE motion_label_edits (
  id TEXT NOT NULL PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  chart_key TEXT NOT NULL,
  chart_title TEXT NOT NULL,
  geometry_sha256 TEXT NOT NULL,
  revision INTEGER NOT NULL CHECK(revision > 0),
  request_id TEXT NOT NULL,
  request_hash TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  measures_json TEXT NOT NULL,
  note_count INTEGER NOT NULL,
  anchor_count INTEGER NOT NULL,
  changes_json TEXT NOT NULL,
  UNIQUE(user_id, request_id),
  UNIQUE(user_id, chart_key, geometry_sha256, revision)
);
--> statement-breakpoint
CREATE INDEX motion_edits_recent ON motion_label_edits(created_at DESC, id DESC);
--> statement-breakpoint
CREATE INDEX motion_edits_user ON motion_label_edits(user_id, created_at DESC, id DESC);
--> statement-breakpoint
CREATE INDEX motion_edits_chart ON motion_label_edits(chart_key, created_at DESC, id DESC);
