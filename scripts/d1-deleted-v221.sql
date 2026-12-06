-- v221 offline-only chart aggregate for deleted songs / historical WE.
-- Uses leaderboard_charts107 (not the daily sample_charts query) and is run
-- once when freezing src/fitted-deleted-frozen221.json. Read-only.
WITH src_rb AS (
  SELECT source_id, MAX(rating) AS rb
  FROM samples
  WHERE rating IS NOT NULL
  GROUP BY source_id
)
SELECT
  c.song_id,
  c.difficulty,
  COUNT(*) AS n,
  ROUND(AVG(COALESCE(s.rb, 16.8)), 3) AS avg_rb,
  SUM(CASE WHEN s.rb IS NOT NULL THEN 1 ELSE 0 END) AS n_rb,
  SUM(CASE WHEN c.score >= 975000 THEN 1 ELSE 0 END) AS s_cnt,
  SUM(CASE WHEN c.score >= 1000000 THEN 1 ELSE 0 END) AS ss_cnt,
  SUM(CASE WHEN c.score >= 1005000 THEN 1 ELSE 0 END) AS ssp_cnt,
  SUM(CASE WHEN c.score >= 1007500 THEN 1 ELSE 0 END) AS sss_cnt,
  SUM(CASE WHEN c.score >= 1009000 THEN 1 ELSE 0 END) AS sssp_cnt,
  SUM(CASE WHEN c.lamp IN ('alljustice','alljusticecritical') THEN 1 ELSE 0 END) AS aj_cnt,
  ROUND(AVG(CASE WHEN c.score >= 950000 THEN c.score END), 1) AS avg_sc95
FROM leaderboard_charts107 c
LEFT JOIN src_rb s ON s.source_id = c.source_id
WHERE c.difficulty IN (2, 3, 4)
GROUP BY c.song_id, c.difficulty
HAVING n >= 3;
