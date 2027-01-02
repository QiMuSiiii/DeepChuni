import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';
import { localDB } from '../scripts/local-db.mjs';
import worker from '../worker/index.js';

// 1. Client-side CHUNILIB / chuni-tools CSV & JSON parser tests
const csvSrc = await fs.readFile(new URL('../src/domain.js', import.meta.url), 'utf8') + '\n' + await fs.readFile(new URL('../src/csv-import.js', import.meta.url), 'utf8');
const jsonSrc = await fs.readFile(new URL('../src/json-import.js', import.meta.url), 'utf8') + '\n' + await fs.readFile(new URL('../src/play-files.js', import.meta.url), 'utf8');

const cnCatalog = {
  songs: [
    { id: 2339, title: 'Daphnis', difficulties: [{ difficulty: 2, level_value: 13.8 }, { difficulty: 3, level_value: 15.6 }] },
    { id: 618, title: '業 -善なる神とこの世の悪について-', difficulties: [{ difficulty: 3, level_value: 15.3 }] },
    { id: 1091, title: 'Rock & Roll', difficulties: [{ difficulty: 3, level_value: 14.2 }] },
  ],
  deletedSongs: [],
};
const jpCatalog = {
  songs: [
    ...cnCatalog.songs,
    { id: 2802, title: 'Crossmythos Rhapsodia', difficulties: [{ difficulty: 3, level_value: 15.4 }, { difficulty: 4, level_value: 15.6 }] },
  ],
  deletedSongs: [
    { id: 999, title: 'Deleted Classic', difficulties: [{ difficulty: 3, level_value: 13.5 }] },
  ],
};

const ctx = vm.createContext({
  TextDecoder,
  TextEncoder,
  console,
  document: { querySelector: () => ({ close() {} }) },
  siteUser: { id: 'owner-1' },
  libraryRegion: 'cn',
  baseCatalog: cnCatalog,
  catalog: cnCatalog,
  fetchQueryCatalog: async (region) => (region === 'jp' ? jpCatalog : cnCatalog),
  eligible: () => true,
  key: (r) => r.id + ':' + r.level_index,
  reviewed: [],
  reviewFileImport: (p) => ctx.reviewed.push(p),
});
vm.runInContext(csvSrc + '\n' + jsonSrc, ctx);

// A. Official chuni-tools export-csv.js 6-column CSV (title,difficulty,const,score,rating,op)
// Check exact OP -> AJ / FC / none lamp deduction:
// Daphnis MAS const=15.6, score=1008500 -> n=156000, o=156000+20000+3000=179000 -> baseNone=895000, FC=900000, AJ=905000
// Crossmythos MAS const=15.4, score=1007600 -> n=154000, o=154000+20000+300=174300 -> baseNone=871500, FC=876500
// Rock & Roll (HTML entity &amp;) MAS const=14.2, score=1010000 -> AJC
const officialCsv = [
  'title,difficulty,const,score,rating,op',
  '"Daphnis",MAS,15.6,1008500,17.65,905000',
  '"Crossmythos Rhapsodia",MAS,15.4,1007600,17.40,876500',
  '"Rock &amp; Roll",MAS,14.2,1010000,16.35,860000',
  '"Daphnis",EXP,13.8,-1,0,0',
  '"Unknown Unreleased Song",MAS,15.0,1005000,16.50,825000',
].join('\n');

ctx.file = { name: 'chunithm_record_TsaibeePlayer_2026-11-26T12_00_00.000Z.csv', size: officialCsv.length, arrayBuffer: async () => new TextEncoder().encode(officialCsv).buffer };
await vm.runInContext('importScoreFile(file)', ctx);
assert.equal(ctx.reviewed.length, 1);
const resCsv = ctx.reviewed[0];
assert.equal(resCsv.format, 'chunilib-csv');
assert.equal(resCsv.name, 'TsaibeePlayer');
assert.equal(resCsv.region, 'jp', 'JP-only song Crossmythos Rhapsodia must switch region to jp');
assert.equal(resCsv.scores.length, 3);
assert.equal(resCsv.skipped, 1, 'score=-1 must be skipped');
assert.equal(resCsv.unmatched.length, 1);
const byKey = new Map(resCsv.scores.map((s) => [`${s.id}:${s.level_index}`, s]));
assert.equal(byKey.get('2339:3').full_combo, 'alljustice', 'AJ must be deduced from chuni-tools OP column');
assert.equal(byKey.get('2802:3').full_combo, 'fullcombo', 'FC must be deduced from chuni-tools OP column');
assert.equal(byKey.get('1091:3').full_combo, 'alljusticecritical', '1,010,000 must map to AJC with HTML entity unescaped');

// B. CHUNILIB JSON format ({ records: [...] } with string difficulty, clear, idx or title-only lookup)
const chunilibJson = JSON.stringify({
  playerStats: { name: 'ChunilibTester' },
  records: [
    { title: 'Daphnis', difficulty: 'MAS', score: 1009200, clear: 'AJ', idx: '2339' },
    { title: 'Crossmythos Rhapsodia', difficulty: 'ULT', score: 1007500, clear: 'FC' },
    { title: 'Deleted Classic', difficulty: 'MAS', score: 1008000, clear: '' },
    { title: 'Unplayed Song', difficulty: 'MAS', score: -1, clear: '' },
  ],
});
ctx.file = { name: 'chunilib_export.json', size: chunilibJson.length, arrayBuffer: async () => new TextEncoder().encode(chunilibJson).buffer };
await vm.runInContext('importScoreFile(file)', ctx);
assert.equal(ctx.reviewed.length, 2);
const resJson = ctx.reviewed[1];
assert.equal(resJson.format, 'chunilib-json');
assert.equal(resJson.name, 'ChunilibTester');
assert.equal(resJson.region, 'jp_all', 'Deleted JP song must switch region to jp_all');
assert.equal(resJson.scores.length, 3);
const jMap = new Map(resJson.scores.map((s) => [`${s.id}:${s.level_index}`, s]));
assert.equal(jMap.get('2339:3').full_combo, 'alljustice');
assert.equal(jMap.get('2802:4').full_combo, 'fullcombo');
assert.equal(jMap.get('999:3').score, 1008000);

// 2. Server-side /api/import/file format acceptance for chunilib-csv & chunilib-json
const DB = localDB();
const env = { DB, DATA_KEY: 'cd'.repeat(32) };
async function call(path, method, data, cookie = '') {
  const res = await worker.fetch(new Request('https://chunilib.test' + path, {
    method,
    headers: { Origin: 'https://chunilib.test', ...(cookie ? { Cookie: cookie } : {}) },
    ...(data ? { body: JSON.stringify(data) } : {}),
  }), env);
  return { status: res.status, data: await res.json(), cookie: res.headers.get('Set-Cookie')?.split(';')[0] };
}
try {
  const reg = await call('/api/auth/register', 'POST', { username: 'chunilib_u1', password: 'a very strong password' });
  const r1 = await call('/api/import/file', 'POST', {
    format: 'chunilib-csv',
    region: 'jp',
    name: 'TsaibeePlayer',
    scores: [{ id: 2339, level_index: 3, score: 1008500, full_combo: 'alljustice', full_chain: null }],
  }, reg.cookie);
  assert.equal(r1.status, 200, JSON.stringify(r1.data));
  assert.equal(r1.data.meta.importFormat, 'chunilib-csv');
  assert.equal(r1.data.jsonCatalog, 'jp');

  const r2 = await call('/api/import/file', 'POST', {
    format: 'chunilib-json',
    region: 'jp',
    name: 'ChunilibTester',
    scores: [{ id: 2339, level_index: 3, score: 1009200, full_combo: 'alljustice', full_chain: null }],
  }, reg.cookie);
  assert.equal(r2.status, 200, JSON.stringify(r2.data));
  assert.equal(r2.data.meta.importFormat, 'chunilib-json');
} finally {
  DB.close();
}

console.log('PASS v152-chunilib-import: CHUNILIB / chuni-tools CSV (OP->AJ/FC lamp deduction, HTML entities, JP/CN routing) & JSON import verified.');
