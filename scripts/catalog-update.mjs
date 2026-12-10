#!/usr/bin/env node
// One entry point for catalog updates in every region. See docs/CATALOG_UPDATE.md.
//
//   node scripts/catalog-update.mjs --check
//       Validate src/releases.json against the bundled catalogs.
//   node scripts/catalog-update.mjs --region cn --from <LXNS song list .json | URL> [--date YYYY-MM-DD] [--write]
//       Diff the LXNS CN song list against src/catalog-24000.json. --write replaces the catalog
//       with the upstream list and appends a draft release for --date to src/releases.json.
//   node scripts/catalog-update.mjs --region intl --from <otoge-db music-ex-intl.json | URL> [--write]
//       Diff the International active list against src/region-availability164.json.
//   node scripts/catalog-update.mjs --region jp --from <dir with official-music.json, otoge-music.json, songs11.json>
//       Runs the Japan MATE refresh (scripts/refresh-mate162.mjs) on that directory.
//
// Nothing is written without --write. Unknown constants stay empty: never copy another version's value.
import fs from 'node:fs/promises';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { gunzipSync } from 'node:zlib';

const root = path.resolve(import.meta.dirname, '..');
const args = process.argv.slice(2);
const flag = name => args.includes('--' + name);
const opt = name => { const i = args.indexOf('--' + name); return i >= 0 ? args[i + 1] : null; };
const readJson = async rel => JSON.parse(await fs.readFile(path.join(root, rel), 'utf8'));
const writeJson = (rel, value, pretty = 0) => fs.writeFile(path.join(root, rel), JSON.stringify(value, null, pretty) + '\n');
const loadSource = async from => {
  if (!from) throw new Error('--from is required');
  if (/^https?:\/\//.test(from)) {
    const res = await fetch(from, { headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error(`${from} -> HTTP ${res.status}`);
    return res.json();
  }
  return JSON.parse(await fs.readFile(path.resolve(from), 'utf8'));
};
const archiveCatalog = async version => {
  const history = await readJson('src/history-snapshots.json');
  const entry = history[version];
  return entry?.gzip ? JSON.parse(gunzipSync(Buffer.from(entry.gzip, 'base64'))) : null;
};
const charts = songs => new Map(songs.flatMap(s => (s.difficulties || []).map(d => [`${s.id}:${d.difficulty}`, { song: s, d }])));
const fail = [];
const check = (ok, message) => { if (!ok) fail.push(message); };

async function checkReleases() {
  const data = await readJson('src/releases.json');
  const cn = await readJson('src/catalog-24000.json');
  const jp = await archiveCatalog(25000);
  const known = new Set([...cn.songs, ...(jp?.songs || [])].map(s => Number(s.id)));
  const ids = new Set();
  for (const r of data.releases || []) {
    check(['cn', 'intl', 'jp'].includes(r.region), `${r.id}: region must be cn, intl or jp`);
    check(/^\d{4}-\d{2}-\d{2}$/.test(r.date || ''), `${r.id}: date must be YYYY-MM-DD`);
    check(r.id && !ids.has(r.id), `${r.id}: id missing or duplicated`); ids.add(r.id);
    if (r.visibleFrom) check(Number.isFinite(Date.parse(r.visibleFrom)), `${r.id}: visibleFrom is not a date`);
    for (const s of r.addSongs || []) {
      check(known.has(Number(s.id)), `${r.id}: added song ${s.id} is in no catalog`);
      if (s.defaultLocked) check(Boolean(s.lockReason), `${r.id}: locked song ${s.id} needs lockReason`);
    }
    for (const c of r.addCharts || []) check(Number.isInteger(c.difficulty) && c.difficulty >= 0 && c.difficulty <= 4, `${r.id}: chart ${c.id} difficulty`);
    for (const id of r.removeSongs || []) check(!(r.addSongs || []).some(s => Number(s.id) === Number(id)), `${r.id}: song ${id} both added and removed`);
  }
  return data;
}

async function updateCn() {
  const upstream = await loadSource(opt('from'));
  const songs = Array.isArray(upstream) ? upstream : upstream.songs;
  if (!Array.isArray(songs)) throw new Error('LXNS song list must be an array or {songs:[...]}');
  const local = await readJson('src/catalog-24000.json');
  const before = new Map(local.songs.map(s => [Number(s.id), s]));
  const after = new Map(songs.map(s => [Number(s.id), s]));
  const addedSongs = [...after.keys()].filter(id => !before.has(id));
  const removedSongs = [...before.keys()].filter(id => !after.has(id));
  const oldCharts = charts(local.songs), newCharts = charts(songs);
  const addedCharts = [...newCharts.keys()].filter(k => !oldCharts.has(k) && !addedSongs.includes(Number(k.split(':')[0])));
  const constantChanges = [...newCharts].filter(([k, v]) => oldCharts.has(k) && oldCharts.get(k).d.level_value !== v.d.level_value)
    .map(([k, v]) => `${k} ${v.song.title}: ${oldCharts.get(k).d.level_value} -> ${v.d.level_value}`);
  const missingConstants = [...newCharts].filter(([, v]) => v.d.difficulty < 5 && !Number.isFinite(v.d.level_value)).map(([k]) => k);
  console.log(`CN: ${before.size} -> ${after.size} songs`);
  console.log(`  added songs (${addedSongs.length}): ${addedSongs.map(id => `${id} ${after.get(id).title}`).join(' | ') || '-'}`);
  console.log(`  added charts (${addedCharts.length}): ${addedCharts.join(', ') || '-'}`);
  console.log(`  removed songs (${removedSongs.length}): ${removedSongs.map(id => `${id} ${before.get(id).title}`).join(' | ') || '-'}`);
  console.log(`  constant changes (${constantChanges.length}):${constantChanges.length ? '\n    ' + constantChanges.join('\n    ') : ' -'}`);
  if (missingConstants.length) console.log(`  charts without constants (left empty): ${missingConstants.join(', ')}`);
  if (!flag('write')) { console.log('Dry run. Re-run with --write to apply.'); return; }
  await writeJson('src/catalog-24000.json', { ...local, songs });
  const date = opt('date');
  if (date && (addedSongs.length || addedCharts.length || removedSongs.length)) {
    const data = await readJson('src/releases.json');
    const id = `cn-${date}`;
    if ((data.releases || []).some(r => r.id === id)) throw new Error(`${id} already exists in src/releases.json`);
    data.releases.push({
      region: 'cn', id, title: '', date,
      addSongs: addedSongs.map(songId => ({ id: songId })),
      addCharts: addedCharts.map(k => ({ id: Number(k.split(':')[0]), difficulty: Number(k.split(':')[1]) })),
      removeSongs: removedSongs
    });
    await writeJson('src/releases.json', data, 2);
    console.log(`Draft release ${id} appended. Fill in title and any defaultLocked + lockReason (map/course unlocks).`);
  }
  console.log('Updated src/catalog-24000.json. Run --check, npm run build and npm test, then sync R2 (scripts/sync-r2-catalog223.mjs).');
}

async function updateIntl() {
  const upstream = await loadSource(opt('from'));
  const rows = (Array.isArray(upstream) ? upstream : upstream.songs || []).filter(r => !r.we_kanji);
  const avail = await readJson('src/region-availability164.json');
  const before = new Set(avail.intlActiveIds.map(Number));
  const after = new Set(rows.map(r => Number(r.id)).filter(Number.isSafeInteger));
  const added = [...after].filter(id => !before.has(id)), removed = [...before].filter(id => !after.has(id));
  const isoDate = v => { const m = /^(\d{4})-?(\d{2})-?(\d{2})/.exec(String(v || '')); return m ? `${m[1]}-${m[2]}-${m[3]}` : ''; };
  const latest = rows.map(r => isoDate(r.date_intl_added || r.date_added)).filter(Boolean).sort().at(-1) || null;
  const mateRows = rows.filter(r => /MATE/i.test(String(r.version || '')));
  if (!mateRows.length) console.log('  note: upstream lists no MATE-version songs yet');
  console.log(`International: ${before.size} -> ${after.size} active songs; latest addition ${latest || 'unknown'}`);
  console.log(`  added (${added.length}): ${added.join(', ') || '-'}`);
  console.log(`  removed (${removed.length}): ${removed.join(', ') || '-'}`);
  if (!flag('write')) { console.log('Dry run. Re-run with --write to apply.'); return; }
  avail.intlActiveIds = [...after].sort((a, b) => a - b);
  avail.intlDeletedIds = [...new Set([...avail.intlDeletedIds.map(Number), ...removed])].sort((a, b) => a - b);
  if (latest) avail.intlVersion = { ...avail.intlVersion, latestAddition: latest };
  avail.verifiedAt = new Date().toISOString().slice(0, 10);
  await writeJson('src/region-availability164.json', avail);
  console.log('Updated src/region-availability164.json.');
}

function updateJp() {
  const dir = opt('from');
  if (!dir) throw new Error('--from <dir> is required for jp');
  const r = spawnSync(process.execPath, [path.join(root, 'scripts/refresh-mate162.mjs'), dir], { stdio: 'inherit' });
  if (r.status !== 0) throw new Error('refresh-mate162 failed');
}

const region = opt('region');
if (region === 'cn') await updateCn();
else if (region === 'intl') await updateIntl();
else if (region === 'jp') updateJp();
else if (!flag('check')) { console.error('Usage: --check | --region cn|intl|jp --from <source> [--date YYYY-MM-DD] [--write]'); process.exit(2); }
await checkReleases();
if (fail.length) { console.error('releases.json problems:\n  ' + fail.join('\n  ')); process.exit(1); }
console.log('src/releases.json OK.');
