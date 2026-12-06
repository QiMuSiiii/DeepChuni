# X-VERSE historical constants bounded research

No project source was edited. Scratch evidence only in `.work/research71/agents/`.

## Dated public archival dataset

- Primary publisher: zetaraku arcade-songs-fetch / arcade-songs CDN.
- CDX listing: https://web.archive.org/cdx/search/cdx?url=dp4p6x0xfi5o9.cloudfront.net/chunithm/data.json&output=json&filter=statuscode:200&from=20250716&to=20251210&collapse=digest
- 2025-09-03 capture: https://web.archive.org/web/20250903051654id_/https://dp4p6x0xfi5o9.cloudfront.net/chunithm/data.json . Payload updateTime 2025-08-29T01:24:45.881Z, SHA256 594da07ff8480d090a93b267e5b5fe6d3a258ecbcfc57e92ba7b01ee22788529.
- 2025-10-08 capture: https://web.archive.org/web/20251008092901id_/https://dp4p6x0xfi5o9.cloudfront.net/chunithm/data.json . Payload updateTime 2025-10-03T01:23:55.716Z, SHA256 214dbaf2886f78d0ed254182cd9f4c16220198d86a86db33222088418461d066.
- Both payloads declare latest version X-VERSE (2025-07-16).
- Original 290 missing title+difficulty targets all match. 287 have non-null internalLevel; 3 null are Override, Here the Our MIRAI!, and 群青シグナル.
- Parent already applied exact author data for Override, Halcyon, Eva. On the remaining 287 targets, archival files provide 285 non-null internalLevel entries; all 285 values and chart metadata agree between the two archives. Examples: BlackFlagBreaker!! EXP 10.6, story EXP 10.3, Tokyo Shandy Rendezvous EXP 10.0.
- The full original290 match list is arcade-20251008092901-original290-matches.json. Non-null internalLevel is distinct from fallback internalLevelValue; never import the fallback alone.

### Important source limitation

Pinned source implementation: https://github.com/zetaraku/arcade-songs-fetch/blob/738e883f62d28c53260540fc94d3981cb8477d1c/src/chunithm/fetch-internal-levels.ts . It takes only records for which !is_const_unknown and const != 0, then upserts. It does not clear prior values for new unknowns. Therefore the dated archival 285 entries are publisher-confirmed retained values published during XV, **not proof of 285 fresh XV measurements**. The generator https://github.com/zetaraku/arcade-songs-fetch/blob/738e883f62d28c53260540fc94d3981cb8477d1c/src/chunithm/gen-json.ts only automatically confirms displayed levels below10. For >=10 it retains database internalLevel; null has a separate numeric display fallback. Source snapshots are saved beside this report.

## Independent dated XV table

Qman automatic table commit da9efcab9f2c1df29c503a4de2b234b5aec1e8c8, 2025-12-10T03:52:41Z: https://github.com/Qman11010101/constant-table/blob/da9efcab9f2c1df29c503a4de2b234b5aec1e8c8/docs/chunithm.html . HTML hash 26a422cc1803d1e469207ad8383ca078db04df2b6f2662d3ef4306f70f2ade5a. Generator explicitly emits unknown-marker for source unknown=true. Of 290 targets, only Override EXP10.4 is unmarked; 289 are marked unknown. This shows a different source's conservative confirmation coverage; do not erase these flags or call its defaults confirmed.

## Here the Our MIRAI! EXP10.2

https://wikiwiki.jp/chunithmwiki/Here%20the%20Our%20MIRAI%21 explicitly states `10.2(LUMINOUS+～)`, a version range covering XV. The page has1601 notes and displayed10. HTML captured to here-mirai-wiki.html, SHA256 3d9015e83c082d285a988eebd5ee255a8bd9bd7da79e62f73d544962f5ca3aa0; plain text also saved.

LMNP author's book: https://docs.google.com/spreadsheets/d/1ySnda8wjXIhWzCTJ4tqDi-XnZCABpQdWik9lUOqzHuM/edit?gid=1971412612 . Saved luminousplus-author.xlsx, SHA256 54255dd9e5b5577179013873163aacefdd77933d3d6d7245fb671047e6eb04b2. 新曲のみ row6 AK6 title, AL6 EXP, AN6 displayed10.0, AO6 constant10.2.

## Last target: 群青シグナル EXP10.1 candidate

- LMNP author book 新曲のみ row14: AK14 title, AL14 EXP, AN14 displayed10.0, AO14 constant10.1. This confirms its original LMNP value, not independently its XV value.
- VERSE author's book https://docs.google.com/spreadsheets/d/1NTGkrOoLdzOoaYyz7d4vDT3cW2Q6lZfoc1nvd7nlNLE/edit . Saved verse-author.xlsx SHA256 b43e623fe543e048a1e3b01e78b32f20fb58f26ce8b42839ee2cb2aee8c146c4. It only lists 群青/Here MAS; neither EXP appears in changes. Its changes list has no BAS/ADV nor EXP<11 rows, so absence cannot be asserted as an explicit exhaustive verification of old low EXP.
- https://chunirec.net/users/Ln22 page profile last updated Sep12,2025. 群青 EXP row has score991840, OP contrib53.86, noFC/AJ, score-update date25-07-20. Const column is currently unknown-const estimated10.0, not confirmed10.1; current rating10.76. Its OP contribution corresponds uniquely to tenth-step constant10.1 under the applicable formula (constant10.0 would give53.36). This is useful XV-period consistency evidence, but the OP contrib may be cached site calculation; it has not been established that this field is an independent official per-chart observation. Do not describe it as guaranteed official remeasurement. Saved ln22.html SHA2566468ce3d8f299a2d59400b3eafbfc64695355008263baf8f8c833e31efdcbbb3, plus text.
- Current natua primary tool data exposes EXP10.1 but explicitly const_status=stale; it is not a current verified XV range. Saved natua-current.json. Source https://ntools.st1027.org/json/songdata_chunithm.json . Mainframe current API itself returns null constant and null confirmation date: https://chuni.kichi2004.jp/api/charts?title=%E7%BE%A4%E9%9D%92%E3%82%B7%E3%82%B0%E3%83%8A%E3%83%AB&difficulty=EXPERT . Saved mainframe-gunjou-current.json.
- No XV Wayback captures were found for natua or reiwa JSON; only the two arcade captures listed above.

Conclusion: 285 additional dated publisher entries plus the clear Here10.2 range are available. The final 群青10.1 has strong historical retention consistency, but no explicit source range or fresh XV confirmation was located in this bounded research. Preserve that distinction if parent elects to retain10.1.
