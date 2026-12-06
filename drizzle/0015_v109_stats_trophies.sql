CREATE INDEX IF NOT EXISTS samples_version_rating109 ON samples(version,rating);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS source_trophies109 (
 source_id TEXT NOT NULL REFERENCES sources(id) ON DELETE CASCADE,
 trophy_id INTEGER NOT NULL,
 trophy TEXT NOT NULL,
 PRIMARY KEY (source_id,trophy_id)
);
--> statement-breakpoint
UPDATE sources
 SET source_tag='cn_arcade',
 sample_eligible=CASE WHEN mode IN ('developer','csv') OR COALESCE(json_extract(summary_meta,'$.partial'),json_extract(payload,'$.partial'),0) THEN 0 ELSE 1 END
 WHERE provider IN ('lxns','fish') AND source_tag<>'cn_arcade';
