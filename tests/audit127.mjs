import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';
import {localDB} from '../scripts/local-db.mjs';
import worker, {updateSample} from '../worker/index.js';

// =========================================================================
// PART A: Pure Math, Cross-Region Boards, ULTIMA N20, 1J30, Stars & Filters
// =========================================================================
const fields = {
 '#rankFilter': {value: '0'},
 '#comboFilter': {value: ''},
 '#fullChainOnly127': {checked: false},
 '#searchInput': {value: ''},
 '#minScore': {value: ''},
 '#maxScore': {value: ''},
 '#minOp': {value: ''},
 '#maxOp': {value: ''}
};
const ctx = vm.createContext({
 console,
 setTimeout,
 clearTimeout,
 localStorage: {getItem: () => null, setItem: () => {}},
 document: {querySelector: s => fields[s] || null, querySelectorAll: () => [], addEventListener: () => {}}
});
const appSrc = await fs.readFile('src/app.js', 'utf8');
const domainSrc = await fs.readFile('src/domain.js', 'utf8');
const feat107Src = await fs.readFile('src/features107.js', 'utf8');
const oneJFnMatch = feat107Src.match(/function isOneJusticeAJ108[\s\S]*?\n\}/);
assert.ok(oneJFnMatch, 'isOneJusticeAJ108 must exist in src/features107.js');
vm.runInContext(domainSrc + '\n' + appSrc.slice(0, appSrc.indexOf("$('#bindBtn').onclick=")) + '\n' + oneJFnMatch[0], ctx);
const run = s => vm.runInContext(s, ctx);

// 1. Single-chart OP Calculator free lamp selection (no AJC option, no UI interlock) + exact 1,010,000 AJC bonus
const pageHtml = await fs.readFile('src/page.html', 'utf8');
const calcComboHtml = pageHtml.match(/<select id="calcCombo"[\s\S]*?<\/select>/)?.[0] || '';
assert.ok(calcComboHtml && !calcComboHtml.includes('alljusticecritical'), '#calcCombo must NOT contain AJC option');
assert.equal(run('power(15, 990000, "fullcombo")'), 78.5, 'FC at 990,000 grants +0.50');
assert.equal(run('power(15, 1000000, "alljustice")'), 81, 'AJ at 1,000,000 grants +1.00');
assert.equal(run('power(15, 1010000, "")'), 90, '1,010,000 automatically grants +1.25 theoretical OP');
assert.equal(run('power(15, 1010000, "alljustice")'), 90, '1,010,000 AJ exact theoretical OP');

// 1b. External merged stats additive players & grades + ChuniSupport-only average
const communitySrc = await fs.readFile('src/community.js', 'utf8');
const metricsCtx = vm.createContext({
 LOCAL_SAMPLE_GRADES: [['max','MAX'],['sssp','SSS+'],['sss','SSS'],['ssp','SS+'],['ss','SS'],['sp','S+'],['s','S']],
 externalSource108: 'merged',
 externalBand108: 'all'
});
const metricsMatch = communitySrc.match(/const EXTERNAL_MERGED_GRADES127=[\s\S]*?function computeExternalRowMetrics127[\s\S]*?\n\}/);
assert.ok(metricsMatch, 'computeExternalRowMetrics127 must exist in src/community.js');
vm.runInContext(metricsMatch[0], metricsCtx);
const mergedFT = vm.runInContext(`computeExternalRowMetrics127({
 sup: {players:3747, avg:998777.12, median:1001837, max:0, sssp:137, sss:522, ssp:554, ss:977, sp:884, s:516, aj:42, ajc:0},
 rec: {players:9355, avgScore:991111, counts:{max:0, sssp:290, sss:1392, ssp:2653, ss:5078, s:8940, aj:74}}
}, 'merged', true)`, metricsCtx);
assert.equal(mergedFT.players, 13102, 'Merged players must sum ChuniSupport + chunirec');
assert.equal(Math.round(mergedFT.avg), 998777, 'Merged avg must use ChuniSupport avg');
assert.equal(mergedFT.aj, 116, 'Merged AJ must sum ChuniSupport (aj+ajc) + chunirec aj');
const mergedMap = new Map(mergedFT.dist);
assert.equal(mergedMap.get('SSS+'), 427, 'Merged SSS+ must sum 137 + 290');
assert.equal(mergedMap.get('SSS'), 2051, 'Merged SSS must sum 659 + 1392');
assert.equal(mergedMap.get('SS+'), 3866, 'Merged SS+ must sum 1213 + 2653');
assert.equal(mergedMap.get('SS'), 7268, 'Merged SS must sum 2190 + 5078');
assert.equal(mergedMap.get('S'), 12530, 'Merged S must sum 3590 + 8940');
assert.equal(mergedMap.has('S+'), false, 'Merged both-source row must omit S+ since chunirec lacks S+');
const mergedRecOnly = vm.runInContext(`computeExternalRowMetrics127({
 sup: null,
 rec: {players:2000, avgScore:1005500, counts:{max:10, sssp:100, sss:500, ssp:900, ss:1500, s:1900, aj:40}}
}, 'merged', true)`, metricsCtx);
assert.equal(mergedRecOnly.players, 2000);
assert.equal(mergedRecOnly.avg, null, 'Merged mode must NOT fall back to chunirec avgScore when ChuniSupport avg is absent');

// 1c. Rating advice B50-eligible-only filter + multi-difficulty perChart retention
const insightsSrc = await fs.readFile('src/insights-domain.js', 'utf8');
const tools67Src = await fs.readFile('src/tools67.js', 'utf8');
const adviceCtx = vm.createContext({console, localStorage:{getItem:()=>null}, document:{querySelector:()=>null, querySelectorAll:()=>[], addEventListener:()=>{}}});
vm.runInContext(domainSrc + '\n' + appSrc.slice(0, appSrc.indexOf("$('#bindBtn').onclick=")) + '\n' + insightsSrc + '\n' + tools67Src, adviceCtx);
adviceCtx.b50Pool = [
 ...Array.from({length: 30}, (_, i) => ({id: 100 + i, title: 'Old ' + i, level_index: 3, level: '14+', songVersion: 20000, chartVersion: 20000, version: 20000, constant: 14.9, score: 1009000, rating: 17.05, played: true})),
 {id: 500, title: 'Too Low Const', level_index: 3, level: '14', songVersion: 20000, chartVersion: 20000, version: 20000, constant: 14.4, score: 990000, rating: 15.00, played: true},
 {id: 501, title: 'Dual Eligible', level_index: 2, level: '15', songVersion: 20000, chartVersion: 20000, version: 20000, constant: 15.0, score: 1005000, rating: 16.50, played: true},
 {id: 501, title: 'Dual Eligible', level_index: 3, level: '15+', songVersion: 20000, chartVersion: 20000, version: 20000, constant: 15.5, score: 1005000, rating: 17.00, played: true}
];
const eligibleAdvice = JSON.parse(vm.runInContext(`JSON.stringify(ratingSongAdvice(b50Pool, {region:'cn', version:24500, onlyB50Eligible:true, perChart:true}).map(r => r.id + ':' + r.level_index))`, adviceCtx));
assert.ok(!eligibleAdvice.includes('500:3'), 'Chart with max rating <= B30 floor (14.4+2.15=16.55 < 17.05) must be excluded');
assert.ok(!eligibleAdvice.includes('100:3'), 'Already-capped 1,009,000 B30 chart must be excluded');
assert.ok(eligibleAdvice.includes('501:2') && eligibleAdvice.includes('501:3'), 'Both EXP and MAS charts eligible for B50 must be retained when perChart=true');

// 2. Cross-region possession board divergence (CN XVX 24500 vs JP/INTL MATE 25000)
ctx.boardPool = [
 {level_index: 3, constant: 14.5, played: true, score: 1001200},
 {level_index: 4, constant: 15.0, played: true, score: 1001200}
];
assert.equal(run('computeEarnedPossessionBoard108(boardPool, 99.55, 16.80, 24500)'), 'platina', 'CN XVX requires SSS for rainbow');
assert.equal(run('computeEarnedPossessionBoard108(boardPool, 99.55, 16.80, 25000)'), 'rainbow', 'MATE 25000 relaxes rainbow to SS');
ctx.boardPoolSp = [{level_index: 3, constant: 14.5, played: true, score: 992000}];
assert.equal(run('computeEarnedPossessionBoard108(boardPoolSp, 99.10, 16.60, 24500)'), 'gold', 'CN XVX S+ -> gold');
assert.equal(run('computeEarnedPossessionBoard108(boardPoolSp, 99.10, 16.60, 25000)'), 'platina', 'MATE 25000 S+ -> platina');
ctx.boardPoolS = [{level_index: 3, constant: 14.5, played: true, score: 980000}];
assert.equal(run('computeEarnedPossessionBoard108(boardPoolS, 97.80, 16.30, 24500)'), 'silver', 'CN XVX S -> silver');
assert.equal(run('computeEarnedPossessionBoard108(boardPoolS, 97.80, 16.30, 25000)'), 'gold', 'MATE 25000 S -> gold');
assert.equal(run('computeEarnedPossessionBoard108(boardPool, 99.60, 15.99, 25000)'), 'none', 'Rating <16.00 blocks all boards');

// 3. CN VERSE N20 VERSE-only + Old-song new ULTIMA stays in B30 + Selection 10 excludes capped charts
assert.deepEqual(JSON.parse(run('JSON.stringify(ratingScope("cn", 23000).newVersions)')), [23000], 'CN VERSE N20 must not include LMNP 22500');
assert.equal(run('ratingScope("cn", 23000).newLabel'), 'VERSE');
ctx.ultFixture = [
 {id: 10, title: 'Old Song New ULT', level_index: 4, songVersion: 10000, chartVersion: 24500, version: 24500, constant: 15.5, score: 1009000, rating: 17.65, played: true},
 {id: 11, title: 'True New Song MAS', level_index: 3, songVersion: 24500, chartVersion: 24500, version: 24500, constant: 15.0, score: 1009000, rating: 17.15, played: true}
];
assert.deepEqual(JSON.parse(run('JSON.stringify(bestSelection(ultFixture, null, 24500, [24000, 24500]).new_bests.map(r => r.id))')), [11], 'Old-song newly added ULTIMA must NOT pollute N20');
assert.deepEqual(JSON.parse(run('JSON.stringify(bestSelection(ultFixture, null, 24500, [24000, 24500]).bests.map(r => r.id))')), [10], 'Old-song newly added ULTIMA belongs in B30');
ctx.selFixture = Array.from({length: 32}, (_, i) => ({
 id: 100 + i, level_index: 3, songVersion: 20000, chartVersion: 20000, version: 20000,
 constant: i === 30 ? 14.0 : 15.0,
 score: i === 30 ? 1009000 : (i === 31 ? 1005000 : 1007500),
 rating: i === 30 ? 16.15 : (i === 31 ? 16.50 : 17.00),
 played: true
}));
// Make chart #30 capped (1009000) even though constant+2.15 > floor if constant were higher; make #30 constant 15.5 & capped at 1009000 with lower floor
ctx.selFixture[30] = {id: 900, level_index: 3, songVersion: 20000, chartVersion: 20000, version: 20000, constant: 15.2, score: 1009000, rating: 16.00, played: true};
ctx.selFixture[31] = {id: 901, level_index: 3, songVersion: 20000, chartVersion: 20000, version: 20000, constant: 15.5, score: 1000000, rating: 16.50, played: true};
assert.ok(!JSON.parse(run('JSON.stringify(bestSelection(selFixture, null, 24500, [24000, 24500]).selections.map(r => r.id))')).includes(900), 'Selection 10 must exclude already-capped SSS+ charts');
assert.ok(JSON.parse(run('JSON.stringify(bestSelection(selFixture, null, 24500, [24000, 24500]).selections.map(r => r.id))')).includes(901), 'Selection 10 includes uncapped candidate able to beat B30 floor');

// 4. 1JUSTICE30 exact pure-integer N=5000 (《創》) & N>=20000 guard
assert.equal(run('isOneJusticeAJ108({played:true, full_combo:"alljustice", score:1009998, notes:5000})'), true, 'N=5000 exact 1J is 1,009,998');
assert.equal(run('isOneJusticeAJ108({played:true, full_combo:"alljustice", score:1009997, notes:5000})'), false, 'Float64-bugged 1,009,997 must not match N=5000');
assert.equal(run('isOneJusticeAJ108({played:true, full_combo:"alljustice", score:1009999, notes:20000})'), false, 'N>=20000 1J/2J collision must be rejected');

// 5. 17.00+ star tiers preserving ratingTier.id === extreme and 【虹极】
assert.equal(run('ratingTier(17.10).id'), 'extreme');
assert.equal(run('ratingTier(17.10).stars'), 1);
assert.equal(run('ratingTier(17.35).stars'), 2);
assert.equal(run('ratingTier(17.55).stars'), 3);
assert.match(run('ratingMarkup(17.55, true)'), /【虹极】.*★3/);

// 6. Records multi-filter: fc_only, aj_only, no_aj, independent fullChainOnly127
const rowsFilter = [
 {id: 1, score: 1008000, full_combo: 'fullcombo', full_chain: 'fullchain', op: 80, maxOp: 85},
 {id: 2, score: 1009000, full_combo: 'alljustice', full_chain: null, op: 82, maxOp: 85},
 {id: 3, score: 1010000, full_combo: 'alljusticecritical', full_chain: 'fullchain2', op: 85, maxOp: 85},
 {id: 4, score: 990000, full_combo: null, full_chain: null, op: 70, maxOp: 85}
];
ctx.rowsFilter = rowsFilter;
fields['#comboFilter'].value = 'fc_only';
assert.deepEqual(JSON.parse(run('JSON.stringify(rowsFilter.filter(listFilter).map(r => r.id))')), [1]);
fields['#comboFilter'].value = 'aj_only';
assert.deepEqual(JSON.parse(run('JSON.stringify(rowsFilter.filter(listFilter).map(r => r.id))')), [2]);
fields['#comboFilter'].value = 'no_aj';
assert.deepEqual(JSON.parse(run('JSON.stringify(rowsFilter.filter(listFilter).map(r => r.id))')), [1, 4]);
fields['#comboFilter'].value = 'aj';
fields['#fullChainOnly127'].checked = true;
assert.deepEqual(JSON.parse(run('JSON.stringify(rowsFilter.filter(listFilter).map(r => r.id))')), [3]);
fields['#comboFilter'].value = '';
fields['#fullChainOnly127'].checked = false;

// =========================================================================
// PART B: Backend Security, Anti-Cheat, D1 Diff Writes, R2 EXIF & PIPL
// =========================================================================
const DB = localDB();
const objects = new Map();
const bucket = {
 async put(k, v) { objects.set(k, new Uint8Array(v)); },
 async get(k) { return objects.has(k) ? {body: objects.get(k)} : null; },
 async delete(ks) { for (const k of [ks].flat()) objects.delete(k); }
};
const base = 'https://audit127.test';
const env = {DB, DATA_KEY: '27'.repeat(32), SOCIAL_IMAGES: bucket, ADMIN_TOKEN: 'audit127-admin-secret'};
let seq = 0;

async function call(url, method = 'GET', data, cookie = '', extraEnv = {}, extraHeaders = {}) {
 const req = new Request(base + url, {
  method,
  headers: {
   Origin: base,
   Cookie: cookie,
   'CF-Connecting-IP': '127.0.0.' + (++seq),
   ...(data !== undefined ? {'Content-Type': 'application/json'} : {}),
   ...extraHeaders
  },
  ...(data !== undefined ? {body: JSON.stringify(data)} : {})
 });
 const r = await worker.fetch(req, {...env, ...extraEnv}, {waitUntil: p => p.catch(() => {})});
 const buf = new Uint8Array(await r.arrayBuffer());
 const ct = r.headers.get('Content-Type') || '';
 return {
  status: r.status,
  headers: r.headers,
  cookie: r.headers.get('Set-Cookie')?.split(';')[0] || '',
  data: ct.includes('json') ? JSON.parse(new TextDecoder().decode(buf)) : buf
 };
}

try {
 // 7. Bounded streaming body reader rejects chunked oversized payload without Content-Length
 const oversizeStream = new ReadableStream({
  start(controller) {
   const chunk = new Uint8Array(4096).fill(65);
   for (let i = 0; i < 6; i++) controller.enqueue(chunk); // 24 KB > 16 KB default limit
   controller.close();
  }
 });
 const streamReq = new Request(base + '/api/auth/login', {
  method: 'POST',
  headers: {Origin: base, 'Content-Type': 'application/json', 'CF-Connecting-IP': 'stream-127'},
  body: oversizeStream,
  duplex: 'half'
 });
 const streamRes = await worker.fetch(streamReq, env, {waitUntil: () => {}});
 assert.equal(streamRes.status, 413, 'Chunked stream exceeding limit without Content-Length must return 413');

 // 8. PASSWORD_PEPPER HMAC-SHA256 + transparent legacy hash upgrade
 const regLegacy = await call('/api/auth/register', 'POST', {username: 'audit127_legacy', password: 'legacy-password-127'});
 assert.equal(regLegacy.status, 201);
 const legacyRowBefore = await DB.prepare('SELECT password_hash FROM users WHERE id=?').bind(regLegacy.data.user.id).first();
 assert.ok(!legacyRowBefore.password_hash.startsWith('p2$'), 'Without pepper, hash stays legacy hex');
 const loginWithPepper = await call('/api/auth/login', 'POST', {username: 'audit127_legacy', password: 'legacy-password-127'}, '', {PASSWORD_PEPPER: 'secret-pepper-127'});
 assert.equal(loginWithPepper.status, 200, 'Legacy hash must verify and upgrade when PASSWORD_PEPPER is enabled');
 const legacyRowAfter = await DB.prepare('SELECT password_hash FROM users WHERE id=?').bind(regLegacy.data.user.id).first();
 assert.ok(legacyRowAfter.password_hash.startsWith('p2$'), 'Login must transparently upgrade legacy hash to p2$ peppered HMAC');
 const loginNoPepper = await call('/api/auth/login', 'POST', {username: 'audit127_legacy', password: 'legacy-password-127'});
 assert.equal(loginNoPepper.status, 401, 'Peppered p2$ hash cannot be verified without PASSWORD_PEPPER');

 // 9. Void-score rejection & FC < 500,000 rejection across correction, CSV & manual scores
 const catalogJson = JSON.parse(await fs.readFile('src/catalog-24000.json', 'utf8'));
 let sampleChart = null;
 for (const s of catalogJson.songs) {
  for (const d of s.difficulties || []) {
   const n = typeof d.notes === 'number' ? d.notes : d.notes?.total;
   if (Number.isSafeInteger(n) && n >= 500 && n <= 2000 && d.difficulty === 3) {
    sampleChart = {id: s.id, diff: d.difficulty, notes: n};
    break;
   }
  }
  if (sampleChart) break;
 }
 assert.ok(sampleChart, 'Catalog must contain a chart with 500..2000 notes');
 const oneJScore = 1010000 - Math.floor((10000 + sampleChart.notes - 1) / sampleChart.notes);
 const voidScore = oneJScore + 1;
 assert.ok(voidScore < 1010000, 'Void score strictly between 1J and 1,010,000');

 const regMain = await call('/api/auth/register', 'POST', {username: 'audit127_main', password: 'audit127-main-password'});
 assert.equal(regMain.status, 201);
 const mainCookie = regMain.cookie;
 const mainUser = regMain.data.user;
 const now = Date.now();
 const lxnsId = 'audit127-lxns-src';
 const lxnsPayload = {
  player: {name: 'AUDIT_LXNS', rating: 16.85, rating_possession: 'rainbow', friend_code: '123456789012'},
  scores: [{id: sampleChart.id, level_index: sampleChart.diff, score: 1009000, full_combo: 'alljustice'}, {id: 2652, level_index: 3, score: 1009500, full_combo: 'alljustice'}],
  meta: {version: 24500}
 };
 const lxnsSummary = {player: lxnsPayload.player, cnOp: 117000, cnOpMax: 117483, cnOpPct: 99.58, cnRating: 16.85, partial: false, scoreCount: 2};
 await DB.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,preferences,summary_meta,synced_at,sample_eligible,source_tag) VALUES(?,?,'lxns','oauth','123456789012','',?,?,?,?,1,'cn_arcade')")
  .bind(lxnsId, mainUser.id, JSON.stringify(lxnsPayload), JSON.stringify({board: 'gold'}), JSON.stringify(lxnsSummary), now).run();
 await DB.prepare('UPDATE users SET active_source_id=? WHERE id=?').bind(lxnsId, mainUser.id).run();
 await DB.prepare("INSERT INTO leaderboard_charts107(source_id,song_id,difficulty,score,lamp) VALUES(?,2652,3,1009500,'alljustice')").bind(lxnsId).run();
 await DB.prepare('INSERT INTO leaderboard_indexed107(source_id,synced_at) VALUES(?,?)').bind(lxnsId, now).run();

 // Check Vary: Cookie on GET /api/sources/:id
 const srcGet = await call('/api/sources/' + lxnsId, 'GET', undefined, mainCookie);
 assert.equal(srcGet.status, 200);
 assert.equal(srcGet.headers.get('Vary'), 'Cookie', '/api/sources/:id must include Vary: Cookie');

 // Score correction rejects voidScore and FC < 500,000
 const badVoidCorr = await call(`/api/sources/${lxnsId}/scores/${sampleChart.id}/${sampleChart.diff}`, 'PATCH', {score: voidScore, full_combo: 'alljustice', expectedRevision: 0}, mainCookie);
 assert.equal(badVoidCorr.status, 400, 'Void score must be rejected on score correction');
 const badFcCorr = await call(`/api/sources/${lxnsId}/scores/${sampleChart.id}/${sampleChart.diff}`, 'PATCH', {score: 450000, full_combo: 'fullcombo', expectedRevision: 0}, mainCookie);
 assert.equal(badFcCorr.status, 400, 'FC < 500,000 must be rejected on score correction');

 // CSV import rejects voidScore
 const badCsv = await call('/api/import/csv', 'POST', {name: 'bad', scores: [{id: sampleChart.id, level_index: sampleChart.diff, score: voidScore, full_combo: 'alljustice'}]}, mainCookie);
 assert.equal(badCsv.status, 400, 'Void score must be rejected on CSV import');

 // Manual score rejects FC < 500,000
 const badManual = await call('/api/manual-scores', 'POST', {id: sampleChart.id, level_index: sampleChart.diff, score: 400000, full_combo: 'fullcombo'}, mainCookie);
 assert.equal(badManual.status, 400, 'FC < 500,000 must be rejected on manual scores');

 // 10. Song leaderboard includes imported scores while preserving presentation and privacy settings.
 const regCsv = await call('/api/auth/register', 'POST', {username: 'audit127_csv', password: 'audit127-csv-password'});
 assert.equal(regCsv.status, 201);
 const csvId = 'audit127-csv-src';
 await DB.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,preferences,summary_meta,synced_at,sample_eligible,source_tag) VALUES(?,?,'csv','csv',?,'',?,?,?,?,'0','other')")
  .bind(csvId, regCsv.data.user.id, csvId, JSON.stringify({player: {name: 'CSV_PLAYER'}, scores: [{id: 2652, level_index: 3, score: 1010000, full_combo: 'alljusticecritical'}]}), '{}', JSON.stringify({player: {name: 'CSV_PLAYER'}, partial: true, cnOp: 116000, cnRating: 17.2}), now).run();
 await DB.prepare('UPDATE users SET active_source_id=? WHERE id=?').bind(csvId, regCsv.data.user.id).run();
 await DB.prepare("INSERT INTO leaderboard_charts107(source_id,song_id,difficulty,score,lamp) VALUES(?,2652,3,1010000,'alljusticecritical')").bind(csvId).run();
 await DB.prepare('INSERT INTO leaderboard_indexed107(source_id,synced_at) VALUES(?,?)').bind(csvId, now).run();

 const songLb = await call('/api/leaderboard?type=song&songId=2652&difficulty=3', 'GET', undefined, regCsv.cookie);
 assert.equal(songLb.status, 200);
 assert.deepEqual(songLb.data.rows.map(row => row.name), ['CSV_PLAYER', 'AUDIT_LXNS']);
 assert.equal(songLb.data.rows[0].sourceLabel, undefined, 'Leaderboard rows must not expose source badges');
 assert.equal(songLb.data.rows[1].board, 'rainbow', 'song leaderboard uses the upstream board despite a lower display preference');
 assert.equal(songLb.data.rows[1].sourceLabel, undefined, 'Verified source badges are hidden on all leaderboards (v164)');
 assert.ok(songLb.data.rows.every(row => !('provider' in row)), 'Raw provider key must never leak on leaderboard row');
 assert.equal(songLb.data.myStatus.status, 'ranked');
 for (const type of ['op','rating','character']) {
  const mainBoard = await call('/api/leaderboard?type='+type, 'GET', undefined, regCsv.cookie);
  assert.ok(mainBoard.data.rows.every(row => row.name !== 'CSV_PLAYER'));
 }
 const songPath = '/api/leaderboard?type=song&songId=2652&difficulty=3';
 assert.equal((await call('/api/account/leaderboard', 'PATCH', {mode:'anonymous',avatarId:'avatar-blue-whale-reference'}, regCsv.cookie)).status, 200);
 assert.equal((await call(songPath)).data.rows[0].name, '大肥鹅【匿名】');
 assert.equal((await call('/api/account/leaderboard', 'PATCH', {mode:'off'}, regCsv.cookie)).status, 200);
 assert.deepEqual((await call(songPath)).data.rows.map(row => row.name), ['AUDIT_LXNS']);

 // 11. D1 Write Reduction: updateSample writes 0 sample_charts rows when unchanged
 const origPrepare = DB.prepare.bind(DB);
 let sampleChartWrites = 0;
 const countingDB = {
  prepare(sql) {
   if (/^(?:INSERT|DELETE|UPDATE)\b[\s\S]*\bsample_charts\b/i.test(sql.trim())) sampleChartWrites++;
   return origPrepare(sql);
  },
  batch(stmts) { return DB.batch(stmts); }
 };
 const srcRow = await DB.prepare('SELECT * FROM sources WHERE id=?').bind(lxnsId).first();
 // v258 backfills samples during earlier leaderboard requests; clear this source's sample so s1 is a true first submission.
 await DB.prepare('DELETE FROM sample_charts WHERE sample_key IN (SELECT sample_key FROM samples WHERE source_id=?)').bind(lxnsId).run();
 await DB.prepare('DELETE FROM samples WHERE source_id=?').bind(lxnsId).run();
 sampleChartWrites = 0;
 const s1 = await updateSample(srcRow, mainUser, {...env, DB: countingDB}, {explicit: true});
 assert.equal(s1.ok, true);
 assert.ok(sampleChartWrites >= 1, 'First sample submission inserts charts');
 sampleChartWrites = 0;
 const s2 = await updateSample(srcRow, mainUser, {...env, DB: countingDB}, {explicit: false});
 assert.equal(s2.ok, true);
 assert.equal(sampleChartWrites, 0, 'Unchanged re-sync must execute 0 sample_charts write statements');

 // 12. R2 JPEG EXIF/COM metadata stripping + Content-Security-Policy sandbox header
 const makeJpegWithExif = () => {
  const exifText = new TextEncoder().encode('Exif\0\0GPS_SECRET_COORDS_127');
  const app1Len = exifText.length + 2;
  const comText = new TextEncoder().encode('PRIVATE_COMMENT_127');
  const comLen = comText.length + 2;
  // SOI + APP1(EXIF) + COM + SOF0(1x1) + SOS + 1-byte scan + EOI
  const parts = [
   Uint8Array.of(0xFF, 0xD8),
   Uint8Array.of(0xFF, 0xE1, (app1Len >> 8) & 255, app1Len & 255), exifText,
   Uint8Array.of(0xFF, 0xFE, (comLen >> 8) & 255, comLen & 255), comText,
   Uint8Array.of(0xFF, 0xC0, 0x00, 0x0B, 0x08, 0x00, 0x01, 0x00, 0x01, 0x01, 0x01, 0x11, 0x00),
   Uint8Array.of(0xFF, 0xDA, 0x00, 0x08, 0x01, 0x01, 0x00, 0x00, 0x3F, 0x00, 0x00),
   Uint8Array.of(0xFF, 0xD9)
  ];
  const total = parts.reduce((n, p) => n + p.length, 0), out = new Uint8Array(total);
  let off = 0; for (const p of parts) { out.set(p, off); off += p.length; }
  return Buffer.from(out).toString('base64');
 };
 const jpegB64 = makeJpegWithExif();
 const imgUp = await call('/api/social/images', 'POST', {data: jpegB64, thumbnail: jpegB64, mime: 'image/jpeg', thumbMime: 'image/jpeg', sourceSize: 120}, mainCookie);
 assert.equal(imgUp.status, 201, JSON.stringify(imgUp.data));
 const storedFull = objects.get('social100/' + imgUp.data.id + '/full');
 assert.ok(storedFull && storedFull[0] === 0xFF && storedFull[1] === 0xD8, 'Stripped JPEG retains valid SOI');
 const storedAscii = new TextDecoder('latin1').decode(storedFull);
 assert.ok(!storedAscii.includes('GPS_SECRET_COORDS_127'), 'EXIF APP1 metadata must be stripped');
 assert.ok(!storedAscii.includes('PRIVATE_COMMENT_127'), 'COM comment metadata must be stripped');
 const imgGet = await call('/api/social/images/' + imgUp.data.id, 'GET', undefined, mainCookie);
 assert.equal(imgGet.status, 200);
 assert.equal(imgGet.headers.get('Content-Security-Policy'), "default-src 'none'; sandbox");

 // 13. PIPL Self-Service DELETE /api/account cascading erasure
 const delWrongPwd = await call('/api/account', 'DELETE', {confirmUsername: 'audit127_main', password: 'wrong-password-127'}, mainCookie);
 assert.equal(delWrongPwd.status, 403);
 const delWrongUser = await call('/api/account', 'DELETE', {confirmUsername: 'someone_else', password: 'audit127-main-password'}, mainCookie);
 assert.equal(delWrongUser.status, 400);
 const delAdminBlocked = await call('/api/account', 'DELETE', {confirmUsername: 'audit127_main', password: 'audit127-main-password'}, mainCookie, {ADMIN_USER_ID: mainUser.id, ADMIN_USERNAME: 'audit127_main'}); // v222: admin binding needs id + username
 assert.equal(delAdminBlocked.status, 403, 'Bound admin account protected from self-delete');
 const delOk = await call('/api/account', 'DELETE', {confirmUsername: 'audit127_main', password: 'audit127-main-password'}, mainCookie);
 assert.equal(delOk.status, 200);
 assert.equal(delOk.data.deleted, true);
 assert.equal(await DB.prepare('SELECT id FROM users WHERE id=?').bind(mainUser.id).first(), null);
 assert.equal((await DB.prepare('SELECT COUNT(*) n FROM sources WHERE user_id=?').bind(mainUser.id).first()).n, 0);
 assert.equal((await DB.prepare('SELECT COUNT(*) n FROM samples WHERE user_id=?').bind(mainUser.id).first()).n, 0);
 assert.equal((await DB.prepare('SELECT COUNT(*) n FROM sessions WHERE user_id=?').bind(mainUser.id).first()).n, 0);
 assert.equal(objects.has('social100/' + imgUp.data.id + '/full'), false, 'User R2 images erased on account deletion');
 const postDelSess = await call('/api/session', 'GET', undefined, mainCookie);
 assert.equal(postDelSess.data.user, null);

 console.log('PASS audit127: OP AJC/interlock, cross-region boards, CN VERSE N20 + ULTIMA isolation, 1J30 N=5000 & N>=20000, 17.00+ stars, multi-filter, bounded stream 413, PASSWORD_PEPPER upgrade, anti-cheat void scores, song board Trust Tier, 0-write D1 diff, JPEG EXIF strip + R2 CSP sandbox, and PIPL DELETE /api/account.');
} finally {
 DB.close();
}
