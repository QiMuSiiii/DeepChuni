-- Old bindings have no trustworthy creation time: leave them NULL.
ALTER TABLE sources ADD COLUMN bound_at INTEGER;
--> statement-breakpoint
CREATE TRIGGER sources_bound87 AFTER INSERT ON sources
WHEN NEW.provider != 'manual' AND NEW.bound_at IS NULL
BEGIN
 UPDATE sources SET bound_at=CAST(strftime('%s','now') AS INTEGER)*1000 WHERE id=NEW.id;
END;

--> statement-breakpoint
CREATE TABLE IF NOT EXISTS admin_audit (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 action TEXT NOT NULL,
 subject TEXT NOT NULL,
 created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS admin_audit_time ON admin_audit(created_at);
