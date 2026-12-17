-- v221 daily single read-only D1 aggregate.
-- Source verified against audit raw cache:
--   regular: sample_charts c JOIN samples s ON s.sample_key = c.sample_key
--   WE:      samples s JOIN sources src, json_each(src.payload,'$.scores')
-- Pre-bucket into the existing 19 B50 bands. BAS/ADV use half-point bands
-- above 16 to limit sparse rows; EXP keeps its original calibration inputs.
-- Only the 10 integers computeFittedV188 reads are returned.
WITH regular AS (
  SELECT
    c.song_id AS sid,
    c.difficulty AS d,
    CASE
      WHEN s.rating IS NULL OR s.rating < 15.0 THEN 145
      WHEN s.rating < 15.5 THEN 152
      WHEN s.rating < 16.0 THEN 157
      WHEN s.rating >= 17.5 THEN 175
      WHEN c.difficulty IN (0, 1) THEN 5 * CAST(FLOOR(s.rating * 2) AS INT)
      ELSE CAST(FLOOR(s.rating * 10) AS INT)
    END AS b,
    c.score AS score,
    c.lamp AS lamp
  FROM sample_charts c
  JOIN samples s ON s.sample_key = c.sample_key
  WHERE c.difficulty IN (0, 1, 2, 3, 4)
    AND c.score >= 950000
), we AS (
  SELECT
    CAST(json_extract(j.value, '$.id') AS INT) AS sid,
    5 AS d,
    CASE
      WHEN s.rating IS NULL OR s.rating < 15.0 THEN 145
      WHEN s.rating < 15.5 THEN 152
      WHEN s.rating < 16.0 THEN 157
      WHEN s.rating >= 17.5 THEN 175
      ELSE CAST(FLOOR(s.rating * 10) AS INT)
    END AS b,
    CAST(json_extract(j.value, '$.score') AS INT) AS score,
    json_extract(j.value, '$.full_combo') AS lamp
  FROM samples s
  JOIN sources src ON src.id = s.source_id,
       json_each(src.payload, '$.scores') j
  WHERE json_extract(j.value, '$.level_index') = 5
    AND CAST(json_extract(j.value, '$.score') AS INT) >= 950000
), allrows AS (
  SELECT * FROM regular
  UNION ALL
  SELECT * FROM we
)
SELECT
  sid,
  d,
  b,
  COUNT(*) AS n,
  SUM(CASE WHEN score >= 1009000 THEN 1 ELSE 0 END) AS sssp,
  SUM(CASE WHEN score >= 1007500 THEN 1 ELSE 0 END) AS sss,
  SUM(CASE WHEN score >= 1005000 THEN 1 ELSE 0 END) AS ssp,
  SUM(CASE WHEN score >= 1000000 THEN 1 ELSE 0 END) AS ss,
  SUM(CASE WHEN score >= 975000 THEN 1 ELSE 0 END) AS s_cnt,
  SUM(CASE WHEN (lamp IN ('alljustice','alljusticecritical') OR score = 1010000) THEN 1 ELSE 0 END) AS aj
FROM allrows
GROUP BY sid, d, b;
