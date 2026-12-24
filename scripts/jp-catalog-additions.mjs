// Only append a single dated release. Deletions, WE changes and re-ratings need separate review.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { gzipSync, gunzipSync } from 'node:zlib';

const hash = data => createHash('sha256').update(data).digest('hex');
const difficulties = ['BASIC', 'ADVANCED', 'EXPERT', 'MASTER', 'ULTIMA'];

export function appendCharts(catalog, official, support, version, date) {
  assert.equal(version, 25500, 'Only append to MATE PLUS');
  assert.match(date, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(new Date(date).toISOString().slice(0, 10), date);
  const rows = new Map(official.map(row => [Number(row.id), row]));
  assert.equal(rows.size, official.length, 'Duplicate SEGA ID');
  const songs = new Map(catalog.songs.map(song => [song.id, song]));
  const details = new Map(support.songs.map(song => [Number(song.official_idx), song]));
  assert.equal(details.size, support.songs.length, 'Duplicate ChuniSupport ID');
  for (const song of catalog.songs) {
    const row = rows.get(song.id);
    assert.ok(row && !row.we_kanji && row.title === song.title, 'Removed or changed song ' + song.id);
  }
  const we = official.filter(row => row.we_kanji);
  assert.equal(we.length, catalog.worldsEndSongs.length, "WORLD'S END count changed");
  for (const song of catalog.worldsEndSongs) {
    const row = rows.get(song.id), chart = song.difficulties[0];
    assert.ok(row && row.title === song.title && row.we_kanji === chart.kanji &&
      (Number(row.we_star) + 1) / 2 === chart.star, 'Changed WE ' + song.id);
  }
  const additions = [];
  for (const [id, row] of rows) {
    if (row.we_kanji) continue;
    const old = songs.get(id), info = details.get(id);
    if (!old) {
      assert.ok(Number.isSafeInteger(id) && id > 0 && info?.release === date &&
        Number.isFinite(info.bpm) && info.bpm > 0, 'Check new song ' + id);
      assert.ok(row.lev_bas && row.lev_adv && row.lev_exp && row.lev_mas, 'Incomplete song ' + id);
    }
    const song = old || { id, title: row.title, artist: row.artist, genre: row.catname, bpm: info.bpm,
      version, jacket: id, difficulties: [], release_date: date, jp_release_date: date };
    for (const [difficulty, name] of difficulties.entries()) {
      const key = id + ':' + difficulty;
      const level = row['lev_' + name.slice(0, 3).toLowerCase()];
      const previous = song.difficulties.find(chart => chart.difficulty === difficulty);
      if (previous) {
        assert.equal(level, previous.level, 'Changed or removed chart ' + key);
        continue;
      }
      if (!level) continue;
      assert.ok(!old || (difficulty === 4 && date >= old.release_date), 'Unexpected new difficulty or date ' + key);
      assert.ok(info?.title === row.title && info.jacket + '.jpg' === row.image, 'Mismatched song ' + key);
      const chart = info.charts[name];
      assert.ok(chart && typeof chart.is_const_unknown === 'boolean', 'Missing chart ' + key);
      const value = chart.is_const_unknown ? null : chart.const;
      if (!chart.is_const_unknown) {
        assert.ok(Number.isFinite(value) && value > 0, 'Missing constant ' + key);
        assert.equal(Math.floor(value) + (value % 1 >= 0.5 ? '+' : ''), level, 'Level mismatch ' + key);
      }
      assert.ok(chart.notes == null || (Number.isSafeInteger(chart.notes) && chart.notes > 0), 'Invalid note count ' + key);
      song.difficulties.push({ difficulty, level, level_value: value, note_designer: chart.notes_designer || '',
        ...(chart.notes > 0 ? { notes: { total: chart.notes } } : {}), version, ...(old ? { release_date: date } : {}) });
      additions.push({ key, title: song.title, level, value });
    }
    if (!old) catalog.songs.push(song);
  }
  catalog.songs.sort((a, b) => a.id - b.id);
  return additions;
}

export async function appendJapanRelease(root, dir, version, date, write) {
  const historyFile = path.join(root, 'src/history-snapshots.json');
  const sourcesFile = path.join(root, 'docs/constant-archives/sources.json');
  const history = JSON.parse(await readFile(historyFile));
  const sources = JSON.parse(await readFile(sourcesFile));
  const archive = history[version], edition = sources.find(row => row.version === version);
  assert.ok(archive && edition, 'Missing JP archive or source record');
  const catalog = JSON.parse(gunzipSync(Buffer.from(archive.gzip, 'base64')));
  const official = await readFile(path.join(dir, 'official-music.json'));
  const support = await readFile(path.join(dir, 'support.json'));
  const additions = appendCharts(catalog, JSON.parse(official), JSON.parse(support), version, date);
  const charts = catalog.songs.flatMap(song => song.difficulties);
  console.table(additions);
  console.log({ version, date, songs: catalog.songs.length, charts: charts.length, added: additions.length });
  if (!write || !additions.length) return;

  const raw = JSON.stringify(catalog);
  const supplementary = new Map(archive.supplementarySources.map(row => [row.source, row]));
  for (const [source, bytes] of [['https://chunithm.sega.jp/storage/json/music.json', official],
    ['https://static.chunisupport.net/v1/songs.json', support]]) {
    supplementary.set(source, { source, sha256: hash(bytes) });
  }
  const unknownConstants = charts.filter(chart => chart.level_value == null).length;
  const metadata = { retrievedAt: new Date().toISOString(), sha256: hash(raw),
    knownConstants: charts.length - unknownConstants, unknownConstants, supplementarySources: [...supplementary.values()] };
  Object.assign(archive, metadata, { gzip: gzipSync(raw, { level: 9 }).toString('base64') });
  Object.assign(edition, metadata, { songs: catalog.songs.length, charts: charts.length });
  await writeFile(historyFile, JSON.stringify(history));
  await writeFile(sourcesFile, JSON.stringify(sources, null, 2) + '\n');
}
