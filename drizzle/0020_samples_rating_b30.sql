ALTER TABLE samples ADD COLUMN rating_b30 REAL;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS samples_version_rating_b30 ON samples(version, rating_b30);
