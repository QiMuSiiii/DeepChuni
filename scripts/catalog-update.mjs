#!/usr/bin/env node
// One entry point for catalog updates in every region. See docs/CATALOG_UPDATE.md.
//
//   node scripts/catalog-update.mjs --check
//       Validate src/releases.json against the bundled catalogs.
//   node scripts/catalog-update.mjs --region cn --from <LXNS song list .json | URL> [--date YYYY-MM-DD] [--write]
//       Diff the LXNS CN song list against src/catalog-24000.json. --write replaces the catalog
//       with the upstream list and appends a draft release for --date to src/releases.json.
//   node scripts/catalog-update.mjs --region intl --from <SEGA music.json | URL> [--version N --date YYYY-MM-DD] [--write]
//       Verify the current International song, ULTIMA and WORLD'S END lists against the archive.
//   node scripts/catalog-update.mjs --region jp --from <dir with official-music.json, otoge-music.json, songs11.json>
//       Runs the Japan MATE refresh (scripts/refresh-mate162.mjs) on that directory.
//   node scripts/catalog-update.mjs --region jp --from <dir with official-music.json, support.json> --date YYYY-MM-DD [--write]
//       Append a verified MATE PLUS release without rebuilding previous charts.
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
  const jp = (await archiveCatalog(25500)) || (await archiveCatalog(25000));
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
  const source = opt('from');
  const rows = await loadSource(source);
  if (!Array.isArray(rows) || !rows.length) throw new Error('SEGA International music.json must be a nonempty array');
  const avail = await readJson('src/region-availability164.json');
  const version = Number(opt('version') || avail.intlVersion.version);
  if (version !== avail.intlVersion.version && !opt('date')) throw new Error('A new version requires its official release --date');
  const latestAddition = opt('date') || avail.intlVersion.latestAddition;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(latestAddition) || !Number.isFinite(Date.parse(latestAddition))) {
    throw new Error('Supply the official addition date as --date YYYY-MM-DD');
  }
  const jp = await archiveCatalog(version);
  const title = jp?.versions.find(entry => entry.version === version)?.title;
  if (!title) throw new Error(`Missing the ${version} constant archive`);
  const deleted = await readJson('src/deleted-songs-jp.json');
  const byId = new Map([...deleted.songs, ...jp.songs, ...(jp.worldsEndSongs || [])].map(song => [song.id, song]));
  const after = new Set(), ultima = new Set(), worldsEnd = new Set();
  for (const row of rows) {
    const id = Number(row.id);
    const song = byId.get(id);
    if (!song || song.title !== row.title || song.disabled || after.has(id) || worldsEnd.has(id)) {
      throw new Error(`Unmatched or duplicate International entry ${id}: ${row.title}`);
    }
    if (row.we_kanji) {
      const chart = song.difficulties.find(d => d.difficulty === 5);
      if (chart?.kanji !== row.we_kanji || chart.star !== (Number(row.we_star) + 1) / 2) {
        throw new Error(`WORLD'S END label mismatch for ${id}: ${row.title}`);
      }
      worldsEnd.add(id);
      continue;
    }
    for (const [difficulty, key] of ['lev_bas', 'lev_adv', 'lev_exp', 'lev_mas', 'lev_ult'].entries()) {
      const level = row[key];
      if (difficulty === 4 && level === '') continue;
      const chart = song.difficulties.find(d => d.difficulty === difficulty);
      if (!level || chart?.level !== level || chart.disabled) {
        throw new Error(`Unmatched International chart ${id}:${difficulty}: ${row.title} Lv. ${level}`);
      }
    }
    after.add(id);
    if (row.lev_ult) ultima.add(id);
  }
  if (!after.size || !worldsEnd.size) throw new Error('Expected both ordinary and WORLD\'S END entries in the full catalog');
  const before = new Set(avail.intlActiveIds.map(Number));
  const added = [...after].filter(id => !before.has(id)), removed = [...before].filter(id => !after.has(id));
  console.log(`International ${title}: ${before.size} -> ${after.size} active songs, ${ultima.size} ULTIMA, ${worldsEnd.size} WORLD'S END; latest addition ${latestAddition}`);
  console.log(`  added (${added.length}): ${added.join(', ') || '-'}`);
  console.log(`  removed (${removed.length}): ${removed.join(', ') || '-'}`);
  if (!flag('write')) { console.log('Dry run. Re-run with --write to apply.'); return; }
  const sorted = set => [...set].sort((a, b) => a - b);
  const verifiedAt = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Shanghai' }).format(new Date());
  avail.intlVersion = { version, title, latestAddition, verifiedAt };
  avail.intlActiveIds = sorted(after);
  avail.intlUltimaIds = sorted(ultima);
  avail.intlWorldsEndIds = sorted(worldsEnd);
  avail.intlDeletedIds = sorted(new Set([...avail.intlDeletedIds.map(Number), ...removed].filter(id => !after.has(id))));
  const url = /^https?:\/\//.test(source) ? source : 'https://chunithm.sega.com/assets/data/music.json';
  avail.sources = [
    { url, fetchedAt: verifiedAt, purpose: 'SEGA International active songs, ULTIMA and WORLD\'S END' },
    ...avail.sources.filter(entry => entry.url !== url),
  ];
  await writeJson('src/region-availability164.json', avail);
  console.log('Updated src/region-availability164.json.');
}

async function updateJp() {
  const dir = opt('from');
  if (!dir) throw new Error('--from <dir> is required for jp');
  const ver = String(Number(opt('version') || 25500));
  if (flag('date')) {
    const { appendJapanRelease } = await import('./jp-catalog-additions.mjs');
    return appendJapanRelease(root, path.resolve(dir), Number(ver), opt('date'), flag('write'));
  }
  const childArgs = [path.join(root, 'scripts/refresh-mate162.mjs'), dir, ver, ...(flag('write') ? ['--write'] : ['--dry-run'])];
  const r = spawnSync(process.execPath, childArgs, { stdio: 'inherit' });
  if (r.status !== 0) throw new Error('refresh-mate162 failed');
}

const region = opt('region');
if (region === 'cn') await updateCn();
else if (region === 'intl') await updateIntl();
else if (region === 'jp') await updateJp();
else if (!flag('check')) { console.error('Usage: --check | --region cn|intl|jp --from <source> [--date YYYY-MM-DD] [--write]'); process.exit(2); }
await checkReleases();
if (fail.length) { console.error('releases.json problems:\n  ' + fail.join('\n  ')); process.exit(1); }
console.log('src/releases.json OK.');
