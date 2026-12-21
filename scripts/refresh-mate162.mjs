import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { gzipSync, gunzipSync } from 'node:zlib';
import { titleKey } from './rules/songIntelSources159.mjs';

const root = path.resolve(import.meta.dirname, '..');
const input = path.resolve(root, process.argv[2] || '.work/v162');
const targetVersion = Number(process.argv[3] && !process.argv[3].startsWith('--') ? process.argv[3] : 25500);
const dryRun = process.argv.includes('--dry-run');
const sourceFile = async name => {
  const bytes = await fs.readFile(path.join(input, name));
  return { data: JSON.parse(bytes), sha256: createHash('sha256').update(bytes).digest('hex') };
};
const read = async name => JSON.parse(await fs.readFile(path.join(root, name), 'utf8'));
const official = await sourceFile('official-music.json');
const otoge = await sourceFile('otoge-music.json');
const provider = await sourceFile('songs11.json');
const history = await read('src/history-snapshots.json');
const archive = history[targetVersion];
assert.ok(archive?.gzip, `Missing target archive ${targetVersion} in src/history-snapshots.json`);
const catalog = JSON.parse(gunzipSync(Buffer.from(archive.gzip, 'base64')));
const chartIndex = await read('src/sdvxin-charts151.json');
const intel = await read('src/song-intel158.json');
const provenance = await read('docs/constant-archives/sources.json');
const cn = await read('src/catalog-24000.json');
const jackets = (await read('src/jacket-thumbs90.json')).files;

const allById = rows => new Map(rows.map(row => [Number(row.id), row]));
const officialRegular = allById(official.data.filter(row => !row.we_kanji));
const officialWE = official.data.filter(row => row.we_kanji);
const otogeById = allById(otoge.data);
const allSongs = allById(catalog.songs);
const allTitles = new Map(catalog.songs.map(song => [titleKey(song.title), song]));
const chartParts = ['bas', 'adv', 'exp', 'mas', 'ult'];
const date = value => typeof value === 'string' && /^\d{8}$/.test(value)
  ? value.replace(/^(\d{4})(\d{2})(\d{2})$/, '$1-$2-$3') : undefined;

// Verified against the complete public November 26 catalogue. Only the early-access ULT is supplemental.
assert.deepEqual(new Set(allSongs.keys()), new Set(officialRegular.keys()));
for (const song of catalog.songs) {
  const officialSong = officialRegular.get(song.id);
  assert.equal(titleKey(song.title), titleKey(officialSong.title), song.title);
  for (const [difficulty, part] of chartParts.entries()) {
    const level = officialSong['lev_' + part];
    if (song.id === 3078 && difficulty === 4) continue;
    assert.equal(song.difficulties.find(chart => chart.difficulty === difficulty)?.level || '', level, song.title + ' ' + part);
  }
}

const latestBatch = catalog.songs.filter(song => otogeById.get(song.id)?.date_added === '20261126');
const updatedChartFields = [];
for (const song of latestBatch) {
  song.release_date = '2026-11-26';
  const mapping = chartIndex.bySong[song.id];
  if (!mapping) continue;
  const source = provider.data.find(row => row.id === mapping[0] && titleKey(row.title) === titleKey(song.title));
  if (!source) continue;
  if (!song.bpm && /^\d+(?:\.\d+)?$/.test(source.bpm)) song.bpm = Number(source.bpm);
  for (const [difficulty, part] of [[2, 'exp'], [3, 'mst']]) {
    const chart = song.difficulties.find(chart => chart.difficulty === difficulty);
    if (!chart || chart.level !== source.levels[part]) continue;
    const notes = Object.fromEntries(Object.entries(source[part] || {})
      .filter(([, value]) => /^\d+$/.test(value)).map(([key, value]) => [key, Number(value)]));
    if (!['tap', 'hold', 'slide', 'air'].every(key => key in notes)) continue;
    const total = Object.values(notes).reduce((sum, n) => sum + n, 0);
    if (!total) continue;
    if (JSON.stringify(chart.notes) !== JSON.stringify({ total, ...notes }) || chart.note_designer !== source.designer?.[part]) {
      updatedChartFields.push(`${song.id}:${difficulty}`);
    }
    chart.notes = { total, ...notes };
    if (source.designer?.[part]) chart.note_designer = source.designer[part];
  }
}

if (targetVersion === 25000) {
  const pleiades = allSongs.get(3078);
  assert.equal(pleiades.difficulties.find(chart => chart.difficulty === 3).level_value, 13);
  for (const chart of pleiades.difficulties.filter(chart => chart.difficulty < 3)) {
    const source = otogeById.get(3078)['lev_' + chartParts[chart.difficulty] + '_i'];
    chart.level_value = source ? Number(source) : null;
  }
  // The MATE public list omits the early-access black chart. Its notes are verified against the public full-combo result.
  pleiades.difficulties = pleiades.difficulties.filter(chart => chart.difficulty !== 4);
  pleiades.difficulties.push({
    difficulty: 4, level: '15+', level_value: 15.6, note_designer: '譜面ボーイズからの挑戦状',
    notes: { total: 2500 }, version: 25000, release_date: '2026-11-26', constantEvidenceType: 'early-access-community'
  });
}

const oldWE = allById(cn.songs.filter(song => song.difficulties.some(chart => chart.difficulty === 5)));
const versionByName = new Map(catalog.versions.map(v => [v.title.replace(/^CHUNITHM\s*/i, '').toUpperCase(), v.version]));
const jpVersion = (value, fallback) => versionByName.get(String(value || '').toUpperCase()) || fallback;
const toWE = row => {
  const id = Number(row.id);
  const base = allTitles.get(titleKey(row.title));
  const known = oldWE.get(id)?.difficulties.find(chart => chart.difficulty === 5 && chart.kanji === row.we_kanji);
  const source = otogeById.get(id);
  const star = (Number(row.we_star) + 1) / 2;
  assert.ok(Number.isInteger(star) && star >= 1 && star <= 5, row.title);
  const releaseDate = date(source?.date_added);
  const version = jpVersion(source?.version, known?.version || base?.version || targetVersion);
  const providerMatch = chartIndex.weList.find(entry => !entry[8] && entry[3] === row.we_kanji + '☆' + star && titleKey(entry[1]) === titleKey(row.title));
  const chart = {
    difficulty: 5, level: row.we_kanji + '☆' + star, level_value: null, version, kanji: row.we_kanji, star,
    note_designer: providerMatch?.[5] || known?.note_designer || '',
    ...(known?.notes ? { notes: known.notes } : {}),
    ...(base ? { origin_id: base.id } : {})
  };
  if (providerMatch) {
    providerMatch[6] = id;
    chartIndex.weBySong[id] = providerMatch[0];
  }
  return { id, title: row.title, artist: row.artist, genre: base?.genre || row.catname, bpm: Number(providerMatch?.[4]) || base?.bpm || null,
    version, ...(jackets[id] ? { jacket: id } : {}), ...(releaseDate ? { release_date: releaseDate } : {}), difficulties: [chart] };
};
catalog.worldsEndSongs = officialWE.map(toWE).sort((a,b) => a.id - b.id);
chartIndex.stats.weMappedToCatalog = Object.keys(chartIndex.weBySong).length;

const intelFor = id => intel.chunks[id % 20]?.[id];
const pleiadesIntel = intelFor(3078);
assert.ok(pleiadesIntel?.u?.w);
Object.assign(pleiadesIntel.meta, { added:'2026/11/26', region:'日服', map:'Mate ep. SHADE · 区域 3' });
pleiadesIntel.zh = [
  'Snail’s House 创作的原创曲，BPM 164。2026 年 11 月 26 日作为 Mate ep. SHADE 区域 3 的课题曲登场，通关可获得角色「アカネ様」。',
  'ULTIMA 通过第 7 回 UNLOCK CHALLENGE 先行解禁。SEGA 已公布 2026 年 12 月 10 日更新时开放普通解禁。',
  '谱师署名为 EXP「ミストルティン」、MAS「エンディング」、ULT「譜面ボーイズからの挑戦状」。MAS 定数 13.0、物量 2,500。ULT 暂按公开考据定数 15.6 收录，实机物量为 2,500。',
  '曲风与 Snail’s House 为 beatmania IIDX 创作的《惑星鉄道》相近，Wiki 提出两曲可能有关。'
];
pleiadesIntel.s = ['w', 'sega', 'v'];
pleiadesIntel.u.sega = 'https://info-chunithm.sega.jp/13218/';
pleiadesIntel.u.v = 'https://www.youtube.com/watch?v=M09U3Zt79sQ';
const pleiadesSearch = intel.index.items.find(row => row.id === 3078);
pleiadesSearch.s = pleiadesIntel.s;
pleiadesSearch.p = pleiadesIntel.zh[0].slice(0, 68);
pleiadesSearch.q = [...pleiadesIntel.zh, 'Pleiades', 'UNLOCK CHALLENGE'].join(' ').slice(0, 250);
pleiadesSearch.l = [...pleiadesIntel.zh, ...(pleiadesIntel.ja || [])].join('').length;
for (const song of latestBatch) {
  const item = intel.index.items.find(row => row.id === song.id);
  if (item) item.d = song.release_date;
}
for (const song of catalog.worldsEndSongs) {
  if (intelFor(song.id)) continue;
  const chart = song.difficulties[0];
  const base = intelFor(chart.origin_id);
  const text = `日服 WORLD'S END ${chart.level}${song.release_date ? '，于 ' + song.release_date + ' 加入' : ''}。`;
  intel.chunks[song.id % 20][song.id] = {
    s: [...new Set(['sega', ...(base?.s || [])])],
    u: { ...(base?.u || {}), sega: 'https://chunithm.sega.jp/music/' },
    ...(song.release_date ? { meta: { added: song.release_date, region:'日服' } } : {}),
    zh: [text, ...(base?.zh || [])],
    ...(base?.ja ? { ja: base.ja } : {}), trophies: base?.trophies || []
  };
}
intel.index.v = 162;

const chartRows = catalog.songs.flatMap(song => song.difficulties.map(chart => ({...chart, id: song.id, title: song.title})));
const unknown = chartRows.filter(chart => chart.level_value === null).map(({id,title,difficulty,level}) => ({id,title,difficulty,level}));
const retrievedAt = new Date().toISOString();
const supplement = [
  { source: 'https://chunithm.sega.jp/storage/json/music.json', sha256: official.sha256 },
  { source: 'https://sdvx.in/chunithm/_/json/songs11.json', sha256: provider.sha256 },
  { source: pleiadesIntel.u.w },
  { source: 'https://wikiwiki.jp/chunithmwiki/' + encodeURIComponent('理論値未達成') },
  { source: pleiadesIntel.u.v }
];
const addSources = (existing = []) => [...new Map([...existing, ...supplement].map(record => [record.source, record])).values()];
Object.assign(archive, {
  retrievedAt, sha256: otoge.sha256, gzip: gzipSync(JSON.stringify(catalog), {level:9}).toString('base64'),
  knownConstants:chartRows.length - unknown.length, unknownConstants:unknown.length,
  supplementarySources: addSources(archive.supplementarySources)
});
const edition = provenance.find(row => row.version === targetVersion);
assert.ok(edition, `Missing provenance row for ${targetVersion}`);
Object.assign(edition, {
  retrievedAt, sha256:otoge.sha256, charts:chartRows.length, songs:catalog.songs.length, worldsEnd:officialWE.length,
  knownConstants:archive.knownConstants, unknownConstants:archive.unknownConstants,
  supplementarySources:addSources(edition.supplementarySources)
});
chartIndex.generatedAt = retrievedAt;

if (dryRun) {
  console.log('Dry run. Re-run with --write to apply.', { targetVersion, regularSongs:catalog.songs.length, regularCharts:chartRows.length, worldsEnd:officialWE.length, unknownCount:unknown.length, updatedChartFields });
} else {
  const write = (name, value, pretty = 0) => fs.writeFile(path.join(root, name), JSON.stringify(value, null, pretty) + '\n');
  await write('src/history-snapshots.json', history);
  await write('src/sdvxin-charts151.json', chartIndex);
  await write('src/song-intel158.json', intel);
  await write('docs/constant-archives/sources.json', provenance, 2);
  if (targetVersion === 25000 || unknown.length) await write(`docs/constant-archives/unknown-${targetVersion}.json`, unknown, 2);
  console.log({ targetVersion, regularSongs:catalog.songs.length, regularCharts:chartRows.length, worldsEnd:officialWE.length, unknown, updatedChartFields });
}
