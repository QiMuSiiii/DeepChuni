import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { createHash } from 'node:crypto';
import { localDB } from '../scripts/local-db.mjs';
import app, { socialAdminAPI100 } from '../worker/index.js';
import { adminConsole } from '../deploy/cloudflare/admin-console.mjs';

// Load client/shared domain modules into a clean VM to test math + merge + sandbox + course logic directly
const appSrc = fs.readFileSync('src/app.js', 'utf8');
const mathSlice = appSrc.slice(appSrc.indexOf('function sumOP('), appSrc.indexOf('const RATING_TIERS='));
const domCtx = {
  DIFF: ['BASIC', 'ADVANCED', 'EXPERT', 'MASTER', 'ULTIMA', "WORLD'S END"],
  console,
  Math,
  Number,
  String,
  Boolean,
  Array,
  Object,
  Map,
  Set,
  JSON,
  Date
};
vm.createContext(domCtx);
vm.runInContext(
  mathSlice + '\n' +
  fs.readFileSync('src/domain.js', 'utf8') + '\n' +
  fs.readFileSync('src/insights-domain.js', 'utf8') + '\n' +
  fs.readFileSync('src/csv-import.js', 'utf8') + '\n' +
  fs.readFileSync('src/json-import.js', 'utf8') + '\n' +
  fs.readFileSync('src/merge-domain.js', 'utf8'),
  domCtx
);

// 1. Official CHUNITHM floored 0.01 Rating math + IEEE-754 float-trap immunity
assert.equal(domCtx.ratingUnits(16.829), 1682);
assert.equal(domCtx.ratingFloor(16.829), 16.82);
// 1.1299999999999999 IEEE-754 float trap must floor to 1.13 (113 units), NOT 1.12
assert.equal(domCtx.ratingUnits(1.13 - 1e-16), 113);
assert.equal(domCtx.ratingFloor(14.9 + 1.0 - 1e-15), 15.90);

// Exact reproduction of Orchids case: B30 + N20 unfloored sum = 841.59324 (avg 16.83186), floored sum = 841.38 (avg 16.8276 -> 16.82)
const sampleRows = [];
for (let i = 0; i < 30; i++) {
  // Base 14.8 + score 1007550 -> rating ~ 16.809..., floored 16.80; delta per chart ~ 0.009 -> 30 * 0.009 = 0.27 excess without per-chart floor!
  sampleRows.push({
    id: 100 + i, level_index: 3, played: true, score: 1007549, constant: 14.83,
    version: 22000, rating: domCtx.rating(14.83, 1007549), title: 'Old' + i
  });
}
for (let i = 0; i < 20; i++) {
  sampleRows.push({
    id: 200 + i, level_index: 3, played: true, score: 1007549, constant: 14.83,
    version: 24500, rating: domCtx.rating(14.83, 1007549), title: 'New' + i
  });
}
const prof = domCtx.profileRating(sampleRows, 24500, [24000, 24500]);
assert.equal(prof.totalUnits, 50 * domCtx.ratingUnits(sampleRows[0].rating));
assert.equal(domCtx.fixed(prof.value), (Math.floor(prof.totalUnits / 50) / 100).toFixed(2));

// 2. matchesLevelRange via recommendOP (14-14+ excludes 15)
const opLevelRows = [
  { id: 1, level_index: 3, level: '14', constant: 14.3, score: 1005000, played: true, full_combo: null, op: 75, maxOp: 86.5, rating: 15.8, version: 22000, title: 'L14' },
  { id: 2, level_index: 3, level: '14+', constant: 14.7, score: 1005000, played: true, full_combo: null, op: 77, maxOp: 88.5, rating: 16.2, version: 22000, title: 'L14p' },
  { id: 3, level_index: 3, level: '15', constant: 15.1, score: 1005000, played: true, full_combo: null, op: 79, maxOp: 90.5, rating: 16.6, version: 22000, title: 'L15' }
];
const recs14 = domCtx.recommendOP(opLevelRows, { levelRange: '14-14+', limit: 10 });
assert.equal(recs14.some(r => r.level === '14'), true);
assert.equal(recs14.some(r => r.level === '14+'), true);
assert.equal(recs14.some(r => r.level === '15'), false, 'levelRange 14-14+ must exclude level 15');

// 3. BOM JSON zero-score stub skip + fullChain mapping (1 -> fullchain, 2 -> fullchain2)
const bomJson = '\uFEFF' + JSON.stringify({
  ver: '1.0',
  userMusicDetailList: [
    { musicId: 10, level: 3, scoreMax: 0, fullChain: 0, isFullCombo: false, isAllJustice: false },
    { musicId: 11, level: 3, scoreMax: 1008500, fullChain: 1, isFullCombo: true, isAllJustice: false },
    { musicId: 12, level: 3, scoreMax: 1008500, fullChain: 2, isFullCombo: true, isAllJustice: false }
  ]
});
const parsedJson = domCtx.normalizeScoreJSON(domCtx.readScoreJSON(bomJson));
assert.equal(parsedJson.scores.some(s => s.id === 10 && s.score === 0), false, 'SEGA scoreMax=0 unplayed stub must be skipped');
assert.equal(parsedJson.scores.find(s => s.id === 11).full_chain, 'fullchain');
assert.equal(parsedJson.scores.find(s => s.id === 12).full_chain, 'fullchain2');

const orderedSources=[{sourceId:'earlier',scores:[{id:3,level_index:3,score:1001000}]},{sourceId:'later',scores:[{id:3,level_index:3,score:1009000,full_combo:'alljustice'}]}];
const ordered=domCtx.mergeMultiSourceScores([],orderedSources,'ordered_fill');
assert.equal(ordered[0].score,1001000);
assert.equal(ordered[0].full_combo,undefined);
assert.equal(domCtx.mergeMultiSourceScores([],orderedSources.reverse(),'ordered_fill')[0].score,1009000);

// 4. Multi-source score merge (independent best score + lamp + primary_fill; Platinum fullchain beats Gold fullchain2)
const mergedBest = domCtx.mergeMultiSourceScores(
  { sourceId: 's1', sourceName: '落雪', sourceTag: 'cn_arcade', scores: [{ id: 1, level_index: 3, score: 1008500, full_combo: 'fullcombo', full_chain: 'fullchain2' }] },
  [{ sourceId: 's2', sourceName: '水鱼', sourceTag: 'cn_arcade', scores: [{ id: 1, level_index: 3, score: 1007900, full_combo: 'alljustice', full_chain: 'fullchain' }, { id: 2, level_index: 3, score: 1009100, full_combo: 'alljustice', full_chain: null }] }],
  'best'
);
assert.equal(mergedBest.length, 2);
const m1 = mergedBest.find(r => r.id === 1);
assert.equal(m1.score, 1008500);
assert.equal(m1.full_combo, 'alljustice');
assert.equal(m1.full_chain, 'fullchain');
const mergedFill = domCtx.mergeMultiSourceScores(
  { sourceId: 's1', sourceName: '落雪', sourceTag: 'cn_arcade', scores: [{ id: 1, level_index: 3, score: 1006000, full_combo: null, full_chain: null }] },
  [{ sourceId: 's2', sourceName: '水鱼', sourceTag: 'hand', scores: [{ id: 1, level_index: 3, score: 1009999, full_combo: 'alljustice', full_chain: null }, { id: 2, level_index: 3, score: 1008000, full_combo: null, full_chain: null }] }],
  'primary_fill'
);
assert.equal(mergedFill.find(r => r.id === 1).score, 1006000, 'primary_fill must keep primary score even when secondary is higher');
assert.equal(mergedFill.find(r => r.id === 2).score, 1008000, 'primary_fill fills missing chart from secondary');

// 5. B50 Sandbox simulation & Course Evaluator
const sbRows = [
  ...Array.from({ length: 30 }, (_, i) => ({ id: 300 + i, level_index: 3, played: true, score: 1007500, constant: 14.0, version: 22000, rating: 16.00, title: 'B' + i })),
  ...Array.from({ length: 20 }, (_, i) => ({ id: 400 + i, level_index: 3, played: true, score: 1007500, constant: 14.0, version: 24500, rating: 16.00, title: 'N' + i })),
  { id: 999, level_index: 3, played: false, score: null, constant: 15.0, version: 22000, rating: null, title: 'BigGain' }
];
const sim = domCtx.simulateB50WhatIf(sbRows, [{ id: 999, level_index: 3, score: 1009000 }], 'cn', 24500);
assert.equal(sim.beforeRating, 16.00);
assert.equal(domCtx.fixed(sim.afterRating), '16.02'); // (+1.15 units -> 801.15 / 50 = 16.023 -> 16.02)
assert.equal(sim.entered.some(x => x.id === 999), true);
assert.equal(sim.displaced.length, 1);

const ev = domCtx.courseResults(
  { id: 'c1', name: 'Ten', ruleInfo: { life: 50, condition: 'MISS' }, tracks: [{ id: 300, difficulty: 3, title: 'B0' }, { id: 301, difficulty: 3, title: 'B1' }, { id: 302, difficulty: 3, title: 'B2' }] },
  new Map(sbRows.map(r => [r.id + ':' + r.level_index, { ...r, full_combo: 'alljustice' }]))
);
assert.equal(ev.allAJ, true);
assert.equal(ev.allPlayed, true);

// 5b. Random course pool resolution & 3-track roll + WE matching + local strong radar
const poolMockRows = [
  { id: 1001, level_index: 3, level: '14', title: 'S14-A', artist: 't+pazolite', genre: '原创', played: true, score: 1008500, constant: 14.2 },
  { id: 1002, level_index: 3, level: '14', title: 'S14-B', artist: 'sasakure.UK', genre: '原创', played: true, score: 1007900, constant: 14.3 },
  { id: 1003, level_index: 3, level: '14', title: 'S14-C', artist: 'Other', genre: '彩绿', played: false, score: null, constant: 14.1 },
  { id: 1004, level_index: 3, level: '14', title: 'S14-D', artist: 'Other', genre: '原创', played: true, score: 1009200, constant: 14.4 },
  { id: 8281, level_index: 5, level: '0', kanji: '狂', star: 5, title: "Parad'ox", artist: 'Potwi', genre: '原创', played: true, score: 1008000, constant: null }
];
const rndCourse = { id: 'rnd14', name: 'クラス認定 - Ⅴ - Random', ruleInfo: { life: 300, condition: 'J以下' }, tracks: [{ title: '(該当Lvからランダム)', level: '14', difficulty: null, random: true }] };
const pool14 = domCtx.resolveCourseTrackPool(rndCourse, rndCourse.tracks[0], poolMockRows);
assert.equal(pool14.length, 4, 'Lv 14 pool resolves 4 charts');
const rolled3 = domCtx.drawCoursePoolTracks(rndCourse, poolMockRows);
assert.equal(Object.keys(rolled3).length, 3, 'Single-slot Random course rolls 3 distinct tracks');
assert.equal(new Set(Object.values(rolled3).map(x => x.id)).size, 3);

const weCourse = { id: 'hor', name: 'HORIZON Set', hasWE: true, ruleInfo: { life: 30, condition: 'A以下' }, tracks: [{ title: "Parad'ox", level: '狂☆5', difficulty: 5, id: 8281 }] };
const weEval = domCtx.courseResults(weCourse, new Map(poolMockRows.map(r => [r.id + ':' + r.level_index, r])), null, poolMockRows);
assert.equal(weEval.resolved[0].row?.id, 8281);
assert.equal(weEval.resolved[0].score, 1008000);

const strongLocal = domCtx.findGapRadarCharts(poolMockRows, { sampleCount: 10, charts: [{ song_id: 1004, difficulty: 3, best_count: 2, average: 1006000, played: 10, sssp: 1, sss: 2 }] }, 30, 'strong');
assert.equal(strongLocal.length, 1);
assert.equal(strongLocal[0].id, 1004);
assert.match(strongLocal[0].advantageReason, /高于均分|同分段/);
const weakCommunitySample = {
  sampleCount: 10,
  charts: [
    { song_id: 1001, difficulty: 3, best_count: 1, average: 1008800, played: 10, sssp: 2, sss: 3 },
    { song_id: 1002, difficulty: 3, best_count: 8, average: 1008500, played: 10, sssp: 4, sss: 4 },
    { song_id: 1003, difficulty: 3, best_count: 3, average: 1007000, played: 10, sssp: 1, sss: 3 }
  ]
};
const weakDesc = domCtx.findGapRadarCharts(poolMockRows, weakCommunitySample, 50, 'weak', { sortBy: 'constant_desc' });
const weakAsc = domCtx.findGapRadarCharts(poolMockRows, weakCommunitySample, 50, 'weak', { sortBy: 'constant_asc' });
const weakGap = domCtx.findGapRadarCharts(poolMockRows, weakCommunitySample, 50, 'weak', { sortBy: 'gap_desc' });
const weakLv14 = domCtx.findGapRadarCharts(poolMockRows, weakCommunitySample, 50, 'weak', { levelFilter: '14' });
const weakLv14p = domCtx.findGapRadarCharts(poolMockRows, weakCommunitySample, 50, 'weak', { levelFilter: '14+' });
assert.equal(weakDesc.map(x => x.id).join(','), '1002,1001', 'constant_desc sorts descending (played charts only)');
assert.equal(weakAsc.map(x => x.id).join(','), '1001,1002', 'constant_asc sorts ascending (played charts only)');
assert.equal(weakGap[0].id, 1002, 'gap_desc ranks highest priority lagging chart first');
assert.equal(weakLv14.length, 2, 'Unplayed chart 1003 must be excluded from Gap Radar');
assert.equal(weakDesc.some(x => x.id === 1003), false, 'Unplayed chart must never appear in Gap Radar');
assert.equal(weakLv14p.length, 0, 'levelFilter excludes non-matching LV');
const overlapGuardSample = {
  sampleCount: 10,
  charts: [
    { song_id: 1001, difficulty: 3, best_count: 4, average: 1009200, played: 10, sssp: 3, sss: 3 },
    { song_id: 1002, difficulty: 3, best_count: 5, average: 1007000, played: 10, sssp: 1, sss: 3 },
    { song_id: 1003, difficulty: 3, best_count: 4, average: 1009000, played: 10, sssp: 2, sss: 2 }
  ]
};
const ovWeak = domCtx.findGapRadarCharts(poolMockRows, overlapGuardSample, 50, 'weak');
const ovStrong = domCtx.findGapRadarCharts(poolMockRows, overlapGuardSample, 50, 'strong');
assert.equal(ovWeak.some(x => ovStrong.some(y => y.id === x.id && y.level_index === x.level_index)), false, 'weak and strong Gap Radar sets must never overlap');
assert.ok(ovWeak.some(x => x.id === 1001) && !ovStrong.some(x => x.id === 1001), 'Below peerAvg score stays strictly in weak');
assert.ok(ovStrong.some(x => x.id === 1002) && !ovWeak.some(x => x.id === 1002), 'Above peerAvg + 400 score stays strictly in strong');

// 6. Backend API + Security + R2 / Standalone / D1 migration parity tests
const DB = localDB();
// Apply D1 0008_v105 schema additions cleanly over fresh localDB if needed
for (const sql of fs.readFileSync('drizzle/d1-applied/0008_v105.sql', 'utf8').split(/;\s*(?:\r?\n|$)/)) {
  const q = sql.trim();
  if (!q || q.startsWith('--')) continue;
  try { await DB.prepare(q).run(); } catch (e) { if (!/duplicate column/i.test(e.message)) throw e; }
}
const objects = new Map();
const bucket = {
  async put(k, v) { objects.set(k, v instanceof Uint8Array ? v : new Uint8Array(v)); },
  async get(k) { return objects.has(k) ? { body: objects.get(k) } : null; },
  async delete(keys) { for (const k of [keys].flat()) objects.delete(k); }
};
const env = { DB, DATA_KEY: '22'.repeat(32), SOCIAL_IMAGES: bucket, ADMIN_TOKEN: 'secret-token-v105' };
const base = 'https://v105.test';
let seq = 0;
async function call(path, method = 'GET', body = undefined, cookie = '') {
  const req = new Request(base + path, {
    method,
    headers: { Origin: base, Cookie: cookie, 'Content-Type': 'application/json', 'CF-Connecting-IP': 'v105-' + (++seq) },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {})
  });
  const res = await app.fetch(req, env);
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch {}
  return { status: res.status, text, data: json, cookie: res.headers.get('Set-Cookie')?.split(';')[0] || '', headers: res.headers };
}

// 6a. /app.css, /favicon-192.png, /favicon-512.png, /api/courses, ETag 304
const buildInfo = JSON.parse(fs.readFileSync('build-info.json', 'utf8'));
assert.ok(buildInfo.cssRevision, 'build-info must contain cssRevision');
const cssRes = await call('/app.css?v=' + buildInfo.cssRevision);
assert.equal(cssRes.status, 200);
assert.match(cssRes.headers.get('Content-Type') || '', /text\/css/);
assert.match(cssRes.headers.get('Cache-Control') || '', /immutable/);
assert.equal((await call('/favicon-192.png')).status, 200);
assert.equal((await call('/favicon-512.png')).status, 200);

const coursesRes = await call('/api/courses');
assert.equal(coursesRes.status, 200);
assert.equal(coursesRes.data.versions.xverse.courses.length, 30);
assert.equal(coursesRes.data.versions.verse.courses.length, 60);
assert.equal(coursesRes.data.versions.luminous.courses.length, 50);
const courses304 = await app.fetch(new Request(base + '/api/courses', { headers: { 'If-None-Match': coursesRes.headers.get('ETag') } }), env);
assert.equal(courses304.status, 304);

// 6b. Preferences roaming, To-Do CRUD & Auto-Checkoff, SourceTag & Sample Guard, RealUser admin-only isolation
const regA = await call('/api/auth/register', 'POST', { username: 'alice105', password: 'strong-password-105' });
const regB = await call('/api/auth/register', 'POST', { username: 'bob105', password: 'strong-password-105' });
const regAdm = await call('/api/auth/register', 'POST', { username: 'adm105', password: 'strong-password-105' });
assert.equal(regA.status, 201);
env.ADMIN_USER_ID = regAdm.data.user.id;
env.ADMIN_USERNAME = regAdm.data.user.username;

// Save preferences
const pPut = await call('/api/account/preferences', 'PUT', { mergeStrategy: 'best', pureCnOnly: true, artTheme: 'mate', hideFriendCode: true }, regA.cookie);
assert.equal(pPut.status, 200);
const sessA = await call('/api/session', 'GET', undefined, regA.cookie);
assert.equal(sessA.data.user.preferences.artTheme, 'mate');
assert.equal(sessA.data.user.preferences.pureCnOnly, true);

// Import JSON source -> defaults to cn_arcade & sampleEligible=true (uses CN mixed B50); hand/csv remain excluded
const imp = await call('/api/import/file', 'POST', {
  format: 'json',
  region: 'cn',
  name: 'HandTest',
  player: { name: 'HandPlayer', rating: 16.5 },
  scores: [{ id: 3, level_index: 3, score: 1005000, full_combo: null, full_chain: null }]
}, regA.cookie);
assert.equal(imp.status, 200);
const srcId = imp.data.id || imp.data.sourceId;
const listA = await call('/api/sources', 'GET', undefined, regA.cookie);
assert.ok(listA.data.sources.some(s => s.id === srcId && s.sampleEligible === true));
const tagHand = await call('/api/sources/' + srcId + '/tag', 'PATCH', { sourceTag: 'hand' }, regA.cookie);
assert.equal(tagHand.status, 200);
assert.equal(tagHand.data.sampleEligible, true, 'v258: all JSON sources remain sampleEligible=true regardless of sourceTag');
const tagCn = await call('/api/sources/' + srcId + '/tag', 'PATCH', { sourceTag: 'cn_arcade' }, regA.cookie);
assert.equal(tagCn.status, 200);
assert.equal(tagCn.data.sampleEligible, true, 'Tagging back to cn_arcade restores JSON sample eligibility');
const csvImp = await call('/api/import/file', 'POST', {
  format: 'csv',
  region: 'cn',
  name: 'CsvOnlyTest',
  scores: [{ id: 3, level_index: 3, score: 1005000 }]
}, regB.cookie);
assert.equal(csvImp.status, 200);
const csvTag = await call('/api/sources/' + csvImp.data.sourceId + '/tag', 'PATCH', { sourceTag: 'cn_arcade' }, regB.cookie);
assert.equal(csvTag.data.sampleEligible, false, 'CSV sources remain sampleEligible=false even if tagged cn_arcade');

// To-Do CRUD + auto check-off upon file import / update reaching target
const addTodo = await call('/api/todos', 'POST', { songId: 3, difficulty: 3, targetType: 'score', targetValue: 1007500, baselineScore: 1005000 }, regA.cookie);
assert.equal(addTodo.status, 201);
const impUpd = await call('/api/import/file', 'POST', {
  format: 'json',
  region: 'cn',
  sourceId: srcId,
  expectedRevision: imp.data.meta.importRevision,
  name: 'HandTest',
  player: { name: 'HandPlayer', rating: 16.6 },
  scores: [{ id: 3, level_index: 3, score: 1008000, full_combo: 'alljustice', full_chain: null }]
}, regA.cookie);
assert.equal(impUpd.status, 200);
assert.equal(impUpd.data.completedTodos?.length, 1);
const todosAfter = await call('/api/todos', 'GET', undefined, regA.cookie);
assert.equal(todosAfter.data.todos[0].status, 'done');

// Public feedback leaks NO realUser/likers; Admin GET /api/admin/feedbacks & socialAdminAPI100 DOES expose realUser + likers; announcements excluded from wish overview counts; sample eligibility split into unjoinable vs withdrawn
const fbRes = await call('/api/feedback', 'POST', { content: '匿名反馈测试105', is_public: true, is_anonymous: true }, regA.cookie);
assert.equal(fbRes.status, 200);
const fbId = fbRes.data.id;
await call(`/api/feedbacks/${fbId}/like`, 'PUT', { liked: true }, regB.cookie);
const annPostRes = await socialAdminAPI100(new Request(base + '/api/admin/console/social/announcements', {
  method: 'POST', headers: { Origin: base, Cookie: regAdm.cookie, 'Content-Type': 'application/json' },
  body: JSON.stringify({ title: '测试公告106', content: '公告不应计入心愿留言', published: true })
}), env);
assert.equal(annPostRes.status, 201);
const annId = (await annPostRes.json()).id;
await call(`/api/feedbacks/${annId}/comments`, 'POST', { content: '公告下评论', is_anonymous: true }, regB.cookie);
await call(`/api/feedbacks/${annId}/like`, 'PUT', { liked: true }, regA.cookie);

const pubList = await call('/api/feedbacks');
assert.ok(!JSON.stringify(pubList.data).includes('alice105'), 'Public feedbacks must NEVER leak real username');
assert.ok(!JSON.stringify(pubList.data).includes('bob105'), 'Public feedbacks must NEVER leak liker username');
const admReq = new Request(base + '/api/admin/console/social/posts', { headers: { Origin: base, Cookie: regAdm.cookie } });
const admPosts = await (await socialAdminAPI100(admReq, env)).json();
const foundPost = admPosts.feedbacks.find(p => p.id === fbId);
assert.equal(foundPost.realUser?.username, 'alice105', 'Admin social view sees realUser attribution');
assert.equal(foundPost.likers?.[0]?.username, 'bob105', 'Admin social view sees concrete likers');
const admAnns = await (await socialAdminAPI100(new Request(base + '/api/admin/console/social/posts?kind=announcement', { headers: { Origin: base, Cookie: regAdm.cookie } }), env)).json();
assert.equal(admAnns.feedbacks.find(p => p.id === annId)?.likers?.[0]?.username, 'alice105', 'Admin announcement view sees concrete likers');

const ovRes = await adminConsole(new Request(base + '/api/admin/console/overview', { headers: { Origin: base, Cookie: regAdm.cookie } }), env);
const ovData = await ovRes.json();
assert.equal(ovData.stats.feedbacks, 1, 'Overview feedbacks count must exclude announcements');
assert.equal(ovData.stats.feedback_comments, 0, 'Overview wish comments count must exclude announcement comments');
assert.equal(ovData.stats.announcements, 1);
assert.equal(typeof ovData.stats.unjoinable_samples, 'number');
assert.equal(typeof ovData.stats.withdrawn_samples, 'number');

const admSamplesRes = await adminConsole(new Request(base + '/api/admin/samples', { headers: { Origin: base, Cookie: regAdm.cookie } }), env);
const admSamplesData = await admSamplesRes.json();
assert.ok(admSamplesData.summary && typeof admSamplesData.summary.unjoinable === 'number' && typeof admSamplesData.summary.withdrawn === 'number');

// GET /admin?token=... wrong token brute-force gets rate-limited (429 after repeated failures) + health-audit works
const adminStatuses = [];
for (let i = 0; i < 12; i++) {
  const r = await adminConsole(new Request(base + '/admin?token=wrong', { headers: { 'CF-Connecting-IP': 'brute-ip-105' } }), env);
  adminStatuses.push(r.status);
}
assert.ok([303, 401, 403].includes(adminStatuses[0]), 'Initial wrong token rejected/redirected');
assert.equal(adminStatuses.at(-1), 429, 'Repeated bad ?token= attempts must trigger 429 rate limit');

const auditRes = await adminConsole(new Request(base + '/api/admin/console/health-audit', { headers: { Origin: base, Cookie: regAdm.cookie } }), env);
assert.equal(auditRes.status, 200);
const auditData = await auditRes.json();
for (const k of ['pendingR2Cleanup', 'pendingR2Bytes', 'ineligibleSamples', 'missingSummaryMeta', 'stuckRefreshes']) {
  assert.equal(typeof auditData[k], 'number', 'health-audit includes numeric ' + k);
}
const repairRes = await adminConsole(new Request(base + '/api/admin/console/health-repair', { method: 'POST', headers: { Origin: base, Cookie: regAdm.cookie } }), env);
assert.equal(repairRes.status, 200);

DB.close();
console.log('PASS v105_features: Rating 0.01 floor, BOM/SEGA import, multi-source merge, sandbox, course evaluator, /app.css, courses API, todos auto-checkoff, admin realUser isolation & rate limit.');
