ALTER TABLE sources ADD COLUMN sample_opted_out INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE users ADD COLUMN active_source_id TEXT;
--> statement-breakpoint
ALTER TABLE samples ADD COLUMN rating REAL;
--> statement-breakpoint
UPDATE sources SET source_tag = 'cn_arcade', sample_eligible = 1 WHERE provider = 'json' AND source_tag = 'other';
--> statement-breakpoint
UPDATE users SET active_source_id = (
 SELECT s.id FROM sources s
 WHERE s.user_id = users.id AND s.provider != 'manual'
 ORDER BY COALESCE(json_extract(s.preferences,'$.quickSyncPriority'),0) DESC, s.synced_at DESC
 LIMIT 1
) WHERE active_source_id IS NULL;
--> statement-breakpoint
DELETE FROM sample_charts WHERE score < 950000;
