DROP INDEX IF EXISTS idx_lb_charts107;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS idx_sample_charts_low_score142 ON sample_charts(score) WHERE score < 950000;
--> statement-breakpoint
DROP TRIGGER IF EXISTS source_rating_cache99;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS source_rating_cache99 AFTER UPDATE OF payload ON sources
 WHEN EXISTS(SELECT 1 FROM samples WHERE source_id=NEW.id AND rating IS NULL)
  AND (CASE WHEN json_valid(OLD.payload) THEN json_extract(OLD.payload,'$.player.rating') END)
      IS NOT (CASE WHEN json_valid(NEW.payload) THEN json_extract(NEW.payload,'$.player.rating') END)
 BEGIN DELETE FROM read_cache99; END;
--> statement-breakpoint
UPDATE source_snapshots SET records='[]'
 WHERE records<>'[]'
   AND id NOT IN (SELECT MAX(id) FROM source_snapshots GROUP BY source_id);
