CREATE TABLE IF NOT EXISTS read_cache99 (
 cache_key TEXT PRIMARY KEY NOT NULL,
 generation TEXT NOT NULL,
 payload TEXT,
 expires_at INTEGER NOT NULL,
 created_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS samples_source99 ON samples(source_id);
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS samples_insert_cache99 AFTER INSERT ON samples BEGIN DELETE FROM read_cache99; END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS samples_update_cache99 AFTER UPDATE ON samples BEGIN DELETE FROM read_cache99; END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS samples_delete_cache99 AFTER DELETE ON samples BEGIN DELETE FROM read_cache99; END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS charts_insert_cache99 AFTER INSERT ON sample_charts BEGIN DELETE FROM read_cache99; END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS charts_update_cache99 AFTER UPDATE ON sample_charts BEGIN DELETE FROM read_cache99; END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS charts_delete_cache99 AFTER DELETE ON sample_charts BEGIN DELETE FROM read_cache99; END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS source_rating_cache99 AFTER UPDATE OF payload ON sources
 WHEN EXISTS(SELECT 1 FROM samples WHERE source_id=NEW.id)
 BEGIN DELETE FROM read_cache99; END;
