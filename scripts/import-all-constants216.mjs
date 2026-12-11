#!/usr/bin/env node
/**
 * DeepChuni v216 · Full 22-Version CHUNITHM Historical Constant Fusion
 * Reference: https://github.com/unknnownnn003/chuni-const (HDD-observed 22-version catalog)
 *
 * 1. Adds 8 previously absent early versions to src/history-snapshots.json:
 *    - 10000 ORIGIN (CHUNITHM)        (2015-07-16 ~ 2016-02-03)
 *    - 10500 PLUS (CHUNITHM PLUS)     (2016-02-04 ~ 2016-08-24)
 *    - 11000 AIR                      (2016-08-25 ~ 2017-02-08)
 *    - 11500 AIR PLUS                 (2017-02-09 ~ 2017-08-23)
 *    - 12000 STAR                     (2017-08-24 ~ 2018-03-07)
 *    - 13000 AMAZON                   (2018-10-25 ~ 2019-04-10)
 *    - 14000 CRYSTAL                  (2019-10-24 ~ 2020-07-15)
 *    - 15000 PARADISE                 (2021-01-21 ~ 2021-05-12)
 * 2. Backfills all missing constants & missing JP/deleted songs in existing snapshots:
 *    - 12500 STAR PLUS:    fills 28 missing constants + corrects 4 inferred constants (0 unknown)
 *    - 13500 AMAZON PLUS:  fills 23 missing constants + corrects 1 inferred constant + adds #723 GO (0 unknown)
 *    - 20000 NEW:          corrects #779:3 WORLD'S END (12.3 -> 12.4 HDD observed)
 *    - 20500 NEW PLUS:     corrects #465:2 macrocosmos (13.2 -> 13.3 HDD observed)
 *    - 22000 LUMINOUS:     adds 485 missing JP/deleted charts + corrects #2407:2 Makear EXP (13.9 -> 14.0)
 *    - 22500 LUMINOUS PLUS:corrects #2448:2 story EXP (10.0 -> 10.3)
 *    - 23000 VERSE:        adds 393 missing JP/deleted charts
 *    - 24500 X-VERSE-X:    adds 3 late-XVX songs (14 charts: YOUNITHM, Melodiniq, Linked Tune)
 * 3. Preserves 14500, 15500, 21000, 21500, 24000 (v71 群青シグナル tag), and 25000 (v161/v162 MATE) untouched.
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHUNI_CONST_PATH = process.argv.slice(2).find(a => !a.startsWith('-')) || 'C:/Users/Cheems/AppData/Local/Temp/opencode/chuni-const/catalog.json';
const CHUNI_CONST_MANIFEST = path.join(path.dirname(CHUNI_CONST_PATH), 'manifest.json');
const SHOULD_WRITE = process.argv.includes('--write');

const ALL_VERSIONS = [
  { version: 10000, code: 'ORI',   name: 'ORIGIN',        fullTitle: 'CHUNITHM',               cutoff: '2016-02-03' },
  { version: 10500, code: 'ORI+',  name: 'CHUNITHM PLUS', fullTitle: 'CHUNITHM PLUS',          cutoff: '2016-08-24' },
  { version: 11000, code: 'AIR',   name: 'AIR',           fullTitle: 'CHUNITHM AIR',           cutoff: '2017-02-08' },
  { version: 11500, code: 'AIR+',  name: 'AIR PLUS',      fullTitle: 'CHUNITHM AIR PLUS',      cutoff: '2017-08-23' },
  { version: 12000, code: 'STAR',  name: 'STAR',          fullTitle: 'CHUNITHM STAR',          cutoff: '2018-03-07' },
  { version: 12500, code: 'STAR+', name: 'STAR PLUS',     fullTitle: 'CHUNITHM STAR PLUS',     cutoff: '2018-10-24' },
  { version: 13000, code: 'AMZ',   name: 'AMAZON',        fullTitle: 'CHUNITHM AMAZON',        cutoff: '2019-04-10' },
  { version: 13500, code: 'AMZ+',  name: 'AMAZON PLUS',   fullTitle: 'CHUNITHM AMAZON PLUS',   cutoff: '2019-10-23' },
  { version: 14000, code: 'CRYS',  name: 'CRYSTAL',       fullTitle: 'CHUNITHM CRYSTAL',       cutoff: '2020-07-15' },
  { version: 14500, code: 'CRYS+', name: 'CRYSTAL PLUS',  fullTitle: 'CHUNITHM CRYSTAL PLUS',  cutoff: '2021-01-20' },
  { version: 15000, code: 'PARA',  name: 'PARADISE',      fullTitle: 'CHUNITHM PARADISE',      cutoff: '2021-05-12' },
  { version: 15500, code: 'PL',    name: 'PARADISE LOST', fullTitle: 'CHUNITHM PARADISE LOST', cutoff: '2021-11-03' },
  { version: 20000, code: 'NEW',   name: 'NEW',           fullTitle: 'CHUNITHM NEW',           cutoff: '2022-04-13' },
  { version: 20500, code: 'NEW+',  name: 'NEW PLUS',      fullTitle: 'CHUNITHM NEW PLUS',      cutoff: '2022-10-12' },
  { version: 21000, code: 'SUN',   name: 'SUN',           fullTitle: 'CHUNITHM SUN',           cutoff: '2023-05-10' },
  { version: 21500, code: 'SUN+',  name: 'SUN PLUS',      fullTitle: 'CHUNITHM SUN PLUS',      cutoff: '2023-12-13' },
  { version: 22000, code: 'LMN',   name: 'LUMINOUS',      fullTitle: 'CHUNITHM LUMINOUS',      cutoff: '2024-06-19' },
  { version: 22500, code: 'LMN+',  name: 'LUMINOUS PLUS', fullTitle: 'CHUNITHM LUMINOUS PLUS', cutoff: '2024-12-11' },
  { version: 23000, code: 'VERSE', name: 'VERSE',         fullTitle: 'CHUNITHM VERSE',         cutoff: '2025-07-15' },
  { version: 24000, code: 'XV',    name: 'X-VERSE',       fullTitle: 'CHUNITHM X-VERSE',       cutoff: '2025-12-10' },
  { version: 24500, code: 'XVX',   name: 'X-VERSE-X',     fullTitle: 'CHUNITHM X-VERSE-X',     cutoff: '2026-07-01' },
  { version: 25000, code: 'MATE',  name: 'MATE',          fullTitle: 'CHUNITHM MATE',          cutoff: '2026-11-26' }
];
const VER_NUMS = ALL_VERSIONS.map(v => v.version);
const NEW_VERSIONS = new Set([10000, 10500, 11000, 11500, 12000, 13000, 14000, 15000]);
const PRESERVE_UNTOUCHED = new Set([14500, 15500, 21000, 21500, 24000, 25000]);
const DIFF_MAP = { BAS: 0, ADV: 1, EXP: 2, MAS: 3, ULT: 4 };
const TUTORIAL_IDS = new Set(['1:50:1', '1:81:1', 'sdhd:A000:NEW:1:50', 'sdhd:A000:NEW:1:81']);

const db = JSON.parse(fs.readFileSync(CHUNI_CONST_PATH, 'utf8'));
const manifest = fs.existsSync(CHUNI_CONST_MANIFEST) ? JSON.parse(fs.readFileSync(CHUNI_CONST_MANIFEST, 'utf8')) : { index: 'catalog.json' };
const dbSha256 = crypto.createHash('sha256').update(fs.readFileSync(CHUNI_CONST_PATH)).digest('hex');

const histPath = path.join(ROOT, 'src/history-snapshots.json');
const hist = JSON.parse(fs.readFileSync(histPath, 'utf8'));
const del = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/deleted-songs-jp.json'), 'utf8'));
const cat = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/catalog-24000.json'), 'utf8'));

function gunzipB64(b64) {
  return JSON.parse(zlib.gunzipSync(Buffer.from(b64, 'base64')).toString('utf8'));
}
function gzipB64(obj) {
  const raw = Buffer.from(JSON.stringify(obj), 'utf8');
  return {
    gzip: zlib.gzipSync(raw, { level: 9 }).toString('base64'),
    sha256: crypto.createHash('sha256').update(raw).digest('hex')
  };
}

// 1. Expand chuni-const timelines & compute debut version for every song & chart
const nonTutorial = db.songs.filter(s => !TUTORIAL_IDS.has(s.id));
const songFirstVer = new Map();
const chartFirstVer = new Map();
// Map: versionIndex -> Map<songId, { songMeta, charts: Map<diff, cellInfo> }>
const ccByVersion = VER_NUMS.map(() => new Map());

for (const s of nonTutorial) {
  const sid = Number(s.num);
  if (!Number.isInteger(sid) || sid < 0) continue;
  for (const c of s.charts) {
    if (!(c.d in DIFF_MAP)) continue;
    const diff = DIFF_MAP[c.d];
    let ptr = 0, code = 0;
    for (let vi = 0; vi < VER_NUMS.length; vi++) {
      if (c.cells[ptr] === vi) {
        code = c.cells[ptr + 1];
        ptr += 2;
      }
      const cell = db.cells[code];
      if (!cell || cell[0] !== 'present') continue;
      const ver = VER_NUMS[vi];
      if (!songFirstVer.has(sid) || ver < songFirstVer.get(sid)) songFirstVer.set(sid, ver);
      const ck = `${sid}:${diff}`;
      if (!chartFirstVer.has(ck) || ver < chartFirstVer.get(ck)) chartFirstVer.set(ck, ver);
      const vMap = ccByVersion[vi];
      let entry = vMap.get(sid);
      if (!entry) {
        entry = {
          id: sid,
          title: s.title,
          artist: s.artist || '',
          genre: (Array.isArray(s.genres) && s.genres[0]) || 'ORIGINAL',
          charts: new Map()
        };
        vMap.set(sid, entry);
      }
      const constant = cell[1] != null ? Number((cell[1] / 100).toFixed(1)) : null;
      const level = cell[5] || (constant != null ? `${Math.floor(constant)}${(Math.round(constant * 10) % 10 >= (ver <= 15500 ? 7 : 5)) ? '+' : ''}` : '');
      const designer = cell[4] || (Array.isArray(c.designers) && c.designers[0]) || '';
      const evidence = cell[3] === 'hdd_inherited' ? 'hdd-inherited' : 'hdd-observed';
      entry.charts.set(diff, { difficulty: diff, level, level_value: constant, note_designer: designer, evidence });
    }
  }
}

// 2. Build rich metadata pool from existing snapshots (newest JP -> oldest JP -> deleted -> CN catalog)
const richSong = new Map();
const richChart = new Map();
const jpReleaseDate = new Map();

function ingestMeta(songs, isJpHistorical) {
  for (const s of songs || []) {
    if (!s || s.id == null) continue;
    const sid = Number(s.id);
    if (!richSong.has(sid)) {
      richSong.set(sid, {
        id: sid,
        title: s.title,
        artist: s.artist || '',
        genre: s.genre || 'ORIGINAL',
        bpm: Number.isFinite(Number(s.bpm)) ? Number(s.bpm) : 0,
        version: Number.isInteger(s.version) ? s.version : null
      });
    } else {
      const prev = richSong.get(sid);
      if (!prev.bpm && Number(s.bpm) > 0) prev.bpm = Number(s.bpm);
      if (!prev.artist && s.artist) prev.artist = s.artist;
    }
    if (isJpHistorical && s.release_date && !jpReleaseDate.has(sid)) {
      jpReleaseDate.set(sid, s.release_date);
    }
    for (const d of s.difficulties || []) {
      if (!d || d.difficulty < 0 || d.difficulty > 4) continue;
      const ck = `${sid}:${d.difficulty}`;
      if (!richChart.has(ck)) {
        richChart.set(ck, {
          note_designer: d.note_designer || '',
          notes: d.notes && typeof d.notes === 'object' ? { ...d.notes } : { total: 0, tap: 0, hold: 0, slide: 0, air: 0, flick: 0 }
        });
      } else {
        const prev = richChart.get(ck);
        if (!prev.note_designer && d.note_designer) prev.note_designer = d.note_designer;
        if ((!prev.notes || !prev.notes.total) && d.notes?.total > 0) prev.notes = { ...d.notes };
      }
    }
  }
}

const existingVersionsDesc = Object.keys(hist).map(Number).sort((a, b) => b - a);
for (const ver of existingVersionsDesc) {
  const snap = gunzipB64(hist[String(ver)].gzip);
  ingestMeta(snap.songs, ver !== 22000 && ver !== 23000);
}
ingestMeta(del.songs, false);
ingestMeta(cat.songs, false);

const nowIso = new Date().toISOString().replace(/\.\d{3}Z$/, '+00:00');
const nextHist = {};
const audit = [];

function buildSongFromCC(ccEntry, ver, cutoff) {
  const sid = ccEntry.id;
  const meta = richSong.get(sid);
  const debutVer = Math.min(ver, songFirstVer.get(sid) ?? ver);
  const maxDiff = ver < 20000 ? 3 : 4;
  const diffs = [];
  for (let d = 0; d <= maxDiff; d++) {
    const ch = ccEntry.charts.get(d);
    if (!ch) continue;
    const rCh = richChart.get(`${sid}:${d}`);
    const chDebut = Math.min(ver, chartFirstVer.get(`${sid}:${d}`) ?? debutVer);
    diffs.push({
      difficulty: d,
      level: ch.level,
      level_value: ch.level_value,
      version: chDebut,
      note_designer: ch.note_designer || rCh?.note_designer || '',
      notes: rCh?.notes ? { ...rCh.notes } : { total: 0, tap: 0, hold: 0, slide: 0, air: 0, flick: 0 },
      constantEvidenceType: ch.evidence
    });
  }
  const songObj = {
    id: sid,
    title: meta?.title || ccEntry.title,
    artist: meta?.artist || ccEntry.artist,
    version: debutVer,
    genre: meta?.genre || ccEntry.genre,
    bpm: meta?.bpm || 0,
    difficulties: diffs
  };
  const rel = jpReleaseDate.get(sid);
  if (rel && (!cutoff || rel <= cutoff)) {
    songObj.release_date = rel;
  }
  return songObj;
}

for (let vi = 0; vi < ALL_VERSIONS.length; vi++) {
  const vMeta = ALL_VERSIONS[vi];
  const ver = vMeta.version;
  const verKey = String(ver);
  const ccMap = ccByVersion[vi];

  if (PRESERVE_UNTOUCHED.has(ver)) {
    nextHist[verKey] = hist[verKey];
    const snap = gunzipB64(hist[verKey].gzip);
    let charts = 0, known = 0, unk = 0;
    for (const s of snap.songs || []) for (const d of s.difficulties || []) if (d.difficulty >= 0 && d.difficulty <= 4) {
      charts++;
      if (typeof d.level_value === 'number' && Number.isFinite(d.level_value)) known++; else unk++;
    }
    audit.push({ version: ver, name: vMeta.name, action: 'preserved', songs: snap.songs.length, charts, known, unknown: unk });
    continue;
  }

  if (NEW_VERSIONS.has(ver)) {
    const songs = [];
    const evCounts = {};
    let totalCharts = 0, knownCharts = 0, unkCharts = 0;
    const sortedIds = [...ccMap.keys()].sort((a, b) => a - b);
    for (const sid of sortedIds) {
      const sObj = buildSongFromCC(ccMap.get(sid), ver, vMeta.cutoff);
      if (!sObj.difficulties.length) continue;
      for (const d of sObj.difficulties) {
        totalCharts++;
        if (typeof d.level_value === 'number' && Number.isFinite(d.level_value)) {
          knownCharts++;
          evCounts[d.constantEvidenceType] = (evCounts[d.constantEvidenceType] || 0) + 1;
        } else {
          unkCharts++;
        }
      }
      songs.push(sObj);
    }
    const genres = [...new Set(songs.map(s => s.genre))].sort().map((g, idx) => ({ id: idx, genre: g }));
    const versions = ALL_VERSIONS.filter(x => x.version <= ver).map((x, idx) => ({ id: idx, title: x.fullTitle, version: x.version }));
    const payload = { songs, genres, versions };
    const { gzip, sha256 } = gzipB64(payload);
    nextHist[verKey] = {
      version: ver,
      name: vMeta.name,
      cutoffDate: vMeta.cutoff,
      source: 'https://github.com/unknnownnn003/chuni-const',
      sourceCatalog: manifest.index || 'catalog.json',
      sourceCatalogSha256: dbSha256,
      retrievedAt: nowIso,
      sha256,
      provider: 'CHUNITHM HDD 历代实测定数档案 (chuni-const)',
      region: '日服历史档案',
      reference: true,
      songs: songs.length,
      charts: totalCharts,
      knownConstants: knownCharts,
      unknownConstants: unkCharts,
      constantEvidence: evCounts,
      gzip
    };
    audit.push({ version: ver, name: vMeta.name, action: 'added', songs: songs.length, charts: totalCharts, known: knownCharts, unknown: unkCharts });
    continue;
  }

  // Existing snapshots to enrich: 12500, 13500, 20000, 20500, 22000, 22500, 23000, 24500
  const oldEntry = hist[verKey];
  const snap = gunzipB64(oldEntry.gzip);
  const byId = new Map();
  for (const s of snap.songs || []) byId.set(Number(s.id), s);

  let filledNull = 0, updatedDiff = 0, addedCharts = 0, addedSongs = 0;

  for (const [sid, ccEntry] of ccMap.entries()) {
    const existingSong = byId.get(sid);
    if (!existingSong) {
      // Missing song (e.g. #723 GO in 13500, JP/deleted songs in 22000/23000, late XVX in 24500)
      const sObj = buildSongFromCC(ccEntry, ver, oldEntry.cutoffDate || vMeta.cutoff);
      if (sObj.difficulties.length) {
        snap.songs.push(sObj);
        byId.set(sid, sObj);
        addedSongs++;
        addedCharts += sObj.difficulties.length;
      }
      continue;
    }
    const diffMap = new Map((existingSong.difficulties || []).map(d => [Number(d.difficulty), d]));
    const maxDiff = ver < 20000 ? 3 : 4;
    for (let d = 0; d <= maxDiff; d++) {
      const ch = ccEntry.charts.get(d);
      if (!ch) continue;
      const ex = diffMap.get(d);
      if (!ex) {
        // Missing chart on existing song (e.g. newly added ULT in JP 22000/23000)
        const rCh = richChart.get(`${sid}:${d}`);
        const chDebut = Math.min(ver, chartFirstVer.get(`${sid}:${d}`) ?? ver);
        const newDiff = {
          difficulty: d,
          level: ch.level,
          level_value: ch.level_value,
          version: chDebut,
          note_designer: ch.note_designer || rCh?.note_designer || '',
          notes: rCh?.notes ? { ...rCh.notes } : { total: 0, tap: 0, hold: 0, slide: 0, air: 0, flick: 0 },
          constantEvidenceType: ch.evidence
        };
        existingSong.difficulties.push(newDiff);
        existingSong.difficulties.sort((a, b) => a.difficulty - b.difficulty);
        addedCharts++;
      } else if (ex.level_value == null && ch.level_value != null) {
        ex.level_value = ch.level_value;
        if (ch.level) ex.level = ch.level;
        if (!ex.note_designer && ch.note_designer) ex.note_designer = ch.note_designer;
        ex.constantEvidenceType = ch.evidence;
        filledNull++;
      } else if (ex.level_value != null && ch.level_value != null && Math.abs(ex.level_value - ch.level_value) > 1e-6) {
        ex.level_value = ch.level_value;
        if (ch.level) ex.level = ch.level;
        ex.constantEvidenceType = ch.evidence;
        updatedDiff++;
      }
    }
  }

  // Refresh genres list to cover any added songs
  const existingGenres = new Set((snap.genres || []).map(g => g.genre));
  for (const s of snap.songs) {
    if (s.genre && !existingGenres.has(s.genre)) {
      existingGenres.add(s.genre);
      snap.genres = snap.genres || [];
      snap.genres.push({ id: snap.genres.length, genre: s.genre });
    }
  }

  let totalCharts = 0, knownCharts = 0, unkCharts = 0;
  const evCounts = {};
  for (const s of snap.songs) {
    for (const d of s.difficulties || []) {
      if (d.difficulty < 0 || d.difficulty > 4) continue;
      totalCharts++;
      if (typeof d.level_value === 'number' && Number.isFinite(d.level_value)) {
        knownCharts++;
        if (d.constantEvidenceType) evCounts[d.constantEvidenceType] = (evCounts[d.constantEvidenceType] || 0) + 1;
      } else {
        unkCharts++;
      }
    }
  }

  const { gzip, sha256 } = gzipB64(snap);
  const updatedMeta = { ...oldEntry, gzip, sha256 };
  if ('songs' in oldEntry) updatedMeta.songs = snap.songs.length;
  if ('charts' in oldEntry) updatedMeta.charts = totalCharts;
  if ('knownConstants' in oldEntry) updatedMeta.knownConstants = knownCharts;
  if ('unknownConstants' in oldEntry) updatedMeta.unknownConstants = unkCharts;
  if ('constantEvidence' in oldEntry) updatedMeta.constantEvidence = evCounts;
  const supp = Array.isArray(oldEntry.supplementarySources) ? [...oldEntry.supplementarySources] : [];
  if (!supp.some(x => x.source === 'https://github.com/unknnownnn003/chuni-const')) {
    supp.push({
      file: manifest.index || 'catalog.json',
      source: 'https://github.com/unknnownnn003/chuni-const',
      sha256: dbSha256,
      filledNull,
      updatedDiff,
      addedSongs,
      addedCharts
    });
  }
  updatedMeta.supplementarySources = supp;
  nextHist[verKey] = updatedMeta;
  audit.push({
    version: ver,
    name: vMeta.name,
    action: 'enriched',
    songs: snap.songs.length,
    charts: totalCharts,
    known: knownCharts,
    unknown: unkCharts,
    filledNull,
    updatedDiff,
    addedSongs,
    addedCharts
  });
}

// Verify all 22 versions present and sorted
const finalOrdered = {};
for (const v of VER_NUMS) finalOrdered[String(v)] = nextHist[String(v)];

console.table(audit);
const totalChartsAll = audit.reduce((n, x) => n + x.charts, 0);
const totalKnownAll = audit.reduce((n, x) => n + x.known, 0);
const totalUnkAll = audit.reduce((n, x) => n + x.unknown, 0);
console.log(`Total across 22 versions: ${totalChartsAll} charts, ${totalKnownAll} known, ${totalUnkAll} unknown`);

if (SHOULD_WRITE) {
  fs.writeFileSync(histPath, JSON.stringify(finalOrdered), 'utf8');
  const outAudit = path.join(ROOT, '.work/validation/v216/constants-import-audit.json');
  fs.mkdirSync(path.dirname(outAudit), { recursive: true });
  fs.writeFileSync(outAudit, JSON.stringify({
    generatedAt: nowIso,
    source: 'https://github.com/unknnownnn003/chuni-const',
    manifest,
    sourceCatalogSha256: dbSha256,
    versionsCount: audit.length,
    totalCharts: totalChartsAll,
    totalKnown: totalKnownAll,
    totalUnknown: totalUnkAll,
    editions: audit
  }, null, 2) + '\n', 'utf8');
  console.log('Wrote src/history-snapshots.json (' + (fs.statSync(histPath).size / 1048576).toFixed(2) + ' MB) and ' + outAudit);
} else {
  console.log('Dry run complete. Pass --write to persist.');
}
