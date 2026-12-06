import fs from 'node:fs';
import zlib from 'node:zlib';
import { computeFittedV188, chunisupportSnapshotToBands, sourceMaskForResult, resultToFittedEntry } from '../src/fitted-model221.js';
import { buildFittedTable221, assertFittedTable221 } from '../src/fitted-refresh221.js';

const root = 'C:/Users/Cheems/Documents/ChatGPT/CHUNITHM 2';
const audit = root + '/audit/fitted-constants-v221';
const read = p => JSON.parse(fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, ''));
const catalogs = read(audit + '/02-data/raw-stats-cache/catalogs.json');
const csExtra = read(audit + '/02-data/raw-stats-cache/cs-extra.json');
const recLive = read(audit + '/02-data/raw-stats-cache/chunirec-live.json');
const d1Rows = read(audit + '/02-data/d1-v221-compact.json');
const staticSnapshotRaw = read(root + '/src/chunisupport-snapshot.json');
const staticSnapshot = JSON.parse(zlib.gunzipSync(Buffer.from(staticSnapshotRaw.gzip, 'base64')));
const liveSnapshot = JSON.parse(zlib.gunzipSync(fs.readFileSync(audit + '/02-data/chunisupport-latest-live.json.gz')));
const merged = { ...staticSnapshot, ...liveSnapshot, charts: { ...(staticSnapshot.charts || {}), ...(liveSnapshot.charts || {}) } };
const csBands = chunisupportSnapshotToBands(merged);
const oldTable = read(root + '/src/fitted-constants188.json');
const frozen = read(root + '/src/fitted-deleted-frozen221.json');

const results = computeFittedV188({
  cnCat: catalogs.cnCat,
  jpCat: catalogs.jpCat,
  cnWeSongs: catalogs.cnWeSongs || [],
  siteRows: d1Rows,
  csBands,
  csExtra,
  recLive,
});
const table = buildFittedTable221({ activeResults: results, frozen, date: '2026-12-06', helpers: { sourceMaskForResult, resultToFittedEntry } });
const stats = assertFittedTable221(table, { frozen, baselineActiveCount: 2277 });

const cnKeys = new Set();
for (const s of catalogs.cnCat.songs || []) for (const d of s.difficulties || []) if (Number(d.difficulty) >= 2 && Number(d.difficulty) <= 4) cnKeys.add(`${s.id}:${d.difficulty}`);
for (const s of catalogs.cnWeSongs || []) cnKeys.add(`${s.id}:5`);
const jpKeys = new Map();
for (const s of catalogs.jpCat.songs || []) for (const d of s.difficulties || []) {
  const di = Number(d.difficulty);
  if (di >= 2 && di <= 4) jpKeys.set(`${s.id}:${di}`, { title: s.title, level: Number(d.level_value), diff: di });
}
for (const s of catalogs.jpCat.worldsEndSongs || []) jpKeys.set(`${s.id}:5`, { title: s.title, level: null, diff: 5 });
const val = v => Array.isArray(v) ? [Number(v[0]), Number(v[1]), Number(v[2])] : [Number(v), Number(v), Number(v)];
const rows = [];
let total = 0;
for (const [key, meta] of jpKeys) {
  if (cnKeys.has(key)) continue;
  if (!oldTable.m[key] || !table.m[key]) continue;
  total++;
  const o = val(oldTable.m[key]), n = val(table.m[key]);
  const ds = (n[0] - o[0]) / 100, de = (n[1] - o[1]) / 100, dh = (n[2] - o[2]) / 100;
  if (Math.abs(ds) < 0.005 && Math.abs(de) < 0.005 && Math.abs(dh) < 0.005) continue;
  rows.push({ key, ...meta, old: o, new: n, ds, de, dh, src: table.src[key] });
}
rows.sort((a, b) => Math.max(Math.abs(b.ds), Math.abs(b.de), Math.abs(b.dh)) - Math.max(Math.abs(a.ds), Math.abs(a.de), Math.abs(a.dh)) || a.key.localeCompare(b.key, 'en'));
const fmt = v => (v / 100).toFixed(2);
const dstr = v => (v > 0 ? '+' : '') + v.toFixed(2);
const names = { 2: 'EXP', 3: 'MAS', 4: 'ULT', 5: 'WE' };
const lines = ['| 谱面 | 标题 | 难度 | 等级 | 旧 site | 新 site | 旧 ext | 新 ext | 旧 hyb | 新 hyb | Δsite | Δext | Δhyb | src |', '| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |'];
for (const r of rows) lines.push(`| \`${r.key}\` | ${String(r.title).replaceAll('|', '\\|')} | ${names[r.diff]} | ${r.level == null ? '—' : r.level.toFixed(1)} | ${fmt(r.old[0])} | ${fmt(r.new[0])} | ${fmt(r.old[1])} | ${fmt(r.new[1])} | ${fmt(r.old[2])} | ${fmt(r.new[2])} | ${dstr(r.ds)} | ${dstr(r.de)} | ${dstr(r.dh)} | ${r.src} |`);
const md = `# 日服有而国服没有：chunisupport 即时刷新后的拟合变动\n\n- 基准：当前线上 v221 静态表 → 即时 D1 + R2 chunisupport(latest) + chunirec 重算\n- chunisupport 快照：${liveSnapshot.retrievedAt}，${Object.keys(liveSnapshot.charts || {}).length} 张\n- D1 行数：${d1Rows.length}\n- 日服独有表内谱面：${total} 张；有变动 ${rows.length} 张\n- 排序：按 max(|Δsite|,|Δext|,|Δhyb|) 降序\n\n${lines.join('\n')}\n`;
fs.writeFileSync(audit + '/03-validation/jp-only-live-diff.md', md, 'utf8');
fs.writeFileSync(audit + '/03-validation/v221-active-live.json', JSON.stringify(results, null, 2));
console.log(JSON.stringify({ csRetrievedAt: liveSnapshot.retrievedAt, csCharts: Object.keys(liveSnapshot.charts || {}).length, d1Rows: d1Rows.length, totalJpOnly: total, changed: rows.length, stats, top: rows.slice(0, 30) }, null, 2));
