import assert from 'node:assert/strict';
import http from 'node:http';
import { chromium } from 'playwright';
import worker from '../worker/index.js';
import { localDB } from '../scripts/local-db.mjs';

const DB = localDB(':memory:');
const env = {
  DB,
  DATA_KEY: '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
  PASSWORD_PEPPER: 'test-pepper-v182',
  PUBLIC_ORIGIN: 'https://deepchuni.xyz',
  ADMIN_TOKEN: 'v197-test-admin-secret'
};

// 1. Host-isolated + v197 Admin-Gated 2026-12-10 preview:
//    - deepchuni.xyz stays baseline
//    - anonymous deepchuni.qimusi.workers.dev ALSO stays baseline (no leak!)
//    - admin-authenticated deepchuni.qimusi.workers.dev previews 12.10!
{
  const adminHdr = { headers: { 'x-admin-token': env.ADMIN_TOKEN } };
  const [prodRes, anonPrevRes, prevRes, prodQRes, anonPrevQRes, prevQRes, prodChRes, anonPrevChRes, prevChRes] = await Promise.all([
    worker.fetch(new Request('https://deepchuni.xyz/api/catalog?fast=1'), env),
    worker.fetch(new Request('https://deepchuni.qimusi.workers.dev/api/catalog?fast=1'), env),
    worker.fetch(new Request('https://deepchuni.qimusi.workers.dev/api/catalog?fast=1', adminHdr), env),
    worker.fetch(new Request('https://deepchuni.xyz/api/catalog/query?region=cn&constantVersion=24527'), env),
    worker.fetch(new Request('https://deepchuni.qimusi.workers.dev/api/catalog/query?region=cn&constantVersion=24527'), env),
    worker.fetch(new Request('https://deepchuni.qimusi.workers.dev/api/catalog/query?region=cn&constantVersion=24527', adminHdr), env),
    worker.fetch(new Request('https://deepchuni.xyz/api/chart/constant-history?songId=76&difficulty=4'), env),
    worker.fetch(new Request('https://deepchuni.qimusi.workers.dev/api/chart/constant-history?songId=76&difficulty=4'), env),
    worker.fetch(new Request('https://deepchuni.qimusi.workers.dev/api/chart/constant-history?songId=76&difficulty=4', adminHdr), env)
  ]);
  const prodCat = await prodRes.json(), anonPrevCat = await anonPrevRes.json(), prevCat = await prevRes.json();
  const prodQ = await prodQRes.json(), anonPrevQ = await anonPrevQRes.json(), prevQ = await prevQRes.json();
  const prodCh = await prodChRes.json(), anonPrevCh = await anonPrevChRes.json(), prevCh = await prevChRes.json();

  assert.equal(prodCat.songs.length, 1466, 'deepchuni.xyz stays 1466 before 12.10');
  assert.equal(anonPrevCat.songs.length, 1466, 'anonymous workers.dev MUST NOT leak 12.10 songs');
  assert.equal(anonPrevQ.songs.some(s => s.id === 2869), false, 'anonymous workers.dev hides OUTRAGE');
  assert.equal(anonPrevCh.summary.latestCn, null, 'anonymous workers.dev hides luna blu ULT CN');
  assert.match(String(anonPrevRes.headers.get('Cache-Control') || ''), /no-store/, 'workers.dev catalog sets private no-store');
  assert.equal(prevCat.songs.length, 1480, 'admin deepchuni.qimusi.workers.dev previews 1480 (1466+15-1)');
  assert.ok(!prodQ.songs.some(s => s.id === 2869), 'deepchuni.xyz has no OUTRAGE yet');
  const prevOutrage = prevQ.songs.find(s => s.id === 2869);
  assert.ok(prevOutrage && prevOutrage.defaultLocked === true, 'preview has OUTRAGE tagged defaultLocked');
  assert.ok(prodQ.songs.some(s => s.id === 2823), 'deepchuni.xyz keeps テトリス active');
  assert.ok(!prevQ.songs.some(s => s.id === 2823), 'preview removes テトリス from active CN');
  const prevLuna = prevQ.songs.find(s => s.id === 76);
  assert.ok(prevLuna.difficulties.some(d => d.difficulty === 4), 'preview unblocks luna blu ULT');
  assert.equal(prodCh.summary.latestCn, null, 'deepchuni.xyz constant-history still marks luna blu ULT absent in CN');
  assert.equal(prevCh.summary.latestCn?.constant, 15.3, 'preview constant-history shows luna blu ULT 15.3 in CN');
}

// 2. QQ Bot rate stats: seed 4 local site samples for a known 15.0 song (id=350 or find first 15.0 MAS in CN)
{
  const qCat = await (await worker.fetch(new Request('https://deepchuni.xyz/api/catalog/query?region=cn&constantVersion=24527'), env)).json();
  const target150 = qCat.songs.find(s => s.difficulties.some(d => d.difficulty === 3 && d.level_value === 15.0));
  assert.ok(target150, 'found 15.0 MAS song in CN');
  const now = Date.now();
  for (let i = 1; i <= 4; i++) {
    const uid = `u182-${i}`, sid = `s182-${i}`, sk = `sk182-${i}`;
    await DB.prepare('INSERT INTO users(id,username,display_name,password_hash,password_salt,created_at) VALUES(?,?,?,?,?,?)').bind(uid, `user182_${i}`, `U${i}`, 'h', 's', now).run();
    await DB.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,synced_at) VALUES(?,?, 'lxns','personal',?,'{}','{}',?)").bind(sid, uid, `99900000000000${i}`, now).run();
    await DB.prepare('INSERT INTO samples(sample_key,user_id,source_id,version,rating,rating_band,submitted_at) VALUES(?,?,?,?,?,?,?)').bind(sk, uid, sid, 24000, 16.5, 16.5, now).run();
    // 3 out of 4 got SSS+ (1009500, AJ), 1 got SS (1002000, no FC) -> 75.0% SSS+ rate locally
    const sc = i <= 3 ? 1009500 : 1002000;
    const rk = i <= 3 ? 'sssp' : 'ss';
    const lp = i <= 3 ? 'alljustice' : '';
    await DB.prepare('INSERT INTO sample_charts(sample_key,song_id,difficulty,score,rank,lamp,in_best) VALUES(?,?,?,?,?,?,1)').bind(sk, target150.id, 3, sc, rk, lp).run();
  }

  // Test QQ bot command dispatcher via local worker QQ bot webhook? Use direct VM or simulate?
  // Better: test via internal QQ command helper isn't exposed on HTTP, so test via VM on worker/index.js!
  const fs = await import('node:fs');
  const vm = await import('node:vm');
  const src = fs.readFileSync('worker/index.js', 'utf8')
    .replace(/export default\s*\{[\s\S]*?\};\s*$/, '')
    .replace(/^export\s+(?=(?:async\s+)?function\b|const\b|let\b)/gm, '');
  const sb = {
    console, URL, URLSearchParams, Response, Request, Headers, Blob, TextEncoder, TextDecoder,
    DecompressionStream, CompressionStream, ReadableStream, crypto: globalThis.crypto,
    atob: globalThis.atob, btoa: globalThis.btoa, fetch: globalThis.fetch, AbortSignal,
    setTimeout, clearTimeout, Date, Math, JSON, Intl, Map, Set, WeakMap, Promise, Error,
    TypeError, RegExp, Number, String, Boolean, Array, Object, Uint8Array, parseInt, parseFloat,
    isNaN, isFinite, encodeURIComponent, decodeURIComponent
  };
  sb.globalThis = sb;
  vm.createContext(sb);
  vm.runInContext(src + '\nglobalThis.__qq182 = { qq132Command, qq132Parse, qq132Rates, queryCatalogFor, qq132Charts, qq132Identity };', sb);

  const runCmd = async text => {
    const parsed = sb.__qq182.qq132Parse(text);
    assert.ok(parsed, 'parsed command: ' + text);
    return await sb.__qq182.qq132Command(env, { group: true, recipient: 'G1', sender: 'S1' }, parsed);
  };

  const mergedOut = await runCmd('sssp 15.0');
  const localOut = await runCmd('sssp 15.0 仅站内');
  const extOut = await runCmd('sssp 15.0 仅站外');
  const localGlued = await runCmd('sssp15.0站内');

  const cnCatObj = await sb.__qq182.queryCatalogFor('cn', 24527, env);
  const cnChartList = sb.__qq182.qq132Charts(cnCatObj.songs, false);
  const mergedRows = await sb.__qq182.qq132Rates(env, cnChartList, 'sssp', { positional: ['15.0'], rateScope: 'merged', source: 'chunirec' });
  const extRows = await sb.__qq182.qq132Rates(env, cnChartList, 'sssp', { positional: ['15.0'], rateScope: 'external', source: 'chunirec' });
  const mHit = mergedRows.find(r => r.id === target150.id);
  const eHit = extRows.find(r => r.id === target150.id);
  assert.ok(mHit && mHit.localPlayers === 4, 'merged row pools 4 local players');
  assert.equal(mHit.players, (eHit?.players || 0) + 4, 'merged players = external + 4 local');
  assert.equal(mHit.count, (eHit?.count || 0) + 3, 'merged count = external + 3 local');

  assert.ok(mergedOut.includes('站内+chunirec'), 'default sssp merges local+external: ' + mergedOut.split('\n')[0]);
  assert.ok(!mergedOut.includes('，站内 '), 'merged rows no longer repeat local count note: ' + mergedOut);
  assert.ok(mergedOut.includes(`${mergedRows[0].count}/${mergedRows[0].players}人`), 'merged row displays combined count/players format (xx/xx人): ' + mergedOut);
  assert.ok(localOut.includes('仅站内'), '仅站内 uses site-only header: ' + localOut.split('\n')[0]);
  assert.ok(localOut.includes(target150.title) && localOut.includes('75.0%（3/4人）'), '仅站内 computes exact 3/4 = 75.0% (3/4人): ' + localOut);
  assert.ok(extOut.includes('仅站外·chunirec'), '仅站外 uses external-only header: ' + extOut.split('\n')[0]);
  assert.ok(!extOut.includes('，站内 '), '仅站外 omits local count note');
  assert.ok(localGlued.includes('仅站内') && localGlued.includes('75.0%（3/4人）'), 'glued sssp15.0站内 works');

  // 2b. QQ Bot const-range image specs for ds / 定数表 / fs / 分数列表
  const dsRange = await runCmd('ds 15.0-15.2 mas+ult');
  assert.equal(dsRange?.__qq149Image, true, 'ds 15.0-15.2 returns image spec');
  assert.equal(dsRange?.spec?.kind, 'constants');
  assert.equal(dsRange?.spec?.level, 'const-range');
  assert.equal(dsRange?.spec?.constRange?.min, 15.0);
  assert.equal(dsRange?.spec?.constRange?.max, 15.2);
  assert.deepEqual([...dsRange.spec.difficulties], [3, 4]);

  const ctSingle = await runCmd('定数表 15.0');
  assert.equal(ctSingle?.__qq149Image, true, '定数表 15.0 returns image spec');
  assert.equal(ctSingle?.spec?.kind, 'constants');
  assert.equal(ctSingle?.spec?.constRange?.tag, '15.0');

  const dsGlued = await runCmd('ds15.0-15.2日服');
  assert.equal(dsGlued?.__qq149Image, true, 'glued ds15.0-15.2日服 returns image spec');
  assert.equal(dsGlued?.spec?.region, 'jp');
  assert.equal(dsGlued?.spec?.constRange?.tag, '15.0–15.2');

  const tooWide = await runCmd('ds 10.0-15.0');
  assert.equal(typeof tooWide, 'string', 'span > 3.0 rejected cleanly');
  assert.ok(tooWide.includes('3.0'));

  // 2c. v186 Same-Band rate queries: Fitted B50 ±0.05 (identical to website 同分段数据对比), default 仅站内, explicit 合并 or 日服/cs/仅站外!
  // Seed one player JUST outside 16.50±0.05 (rating 16.56) with 100% SSS+ to verify exact ±0.05 boundary isolation!
  await DB.prepare('INSERT INTO users(id,username,display_name,password_hash,password_salt,created_at) VALUES(?,?,?,?,?,?)').bind('u185-hi', 'user185_hi', 'UHi', 'h', 's', now).run();
  await DB.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,synced_at) VALUES(?,?, 'lxns','personal',?,'{}','{}',?)").bind('s185-hi', 'u185-hi', '999000000000099', now).run();
  await DB.prepare('INSERT INTO samples(sample_key,user_id,source_id,version,rating,rating_band,submitted_at) VALUES(?,?,?,?,?,?,?)').bind('sk185-hi', 'u185-hi', 's185-hi', 24000, 16.56, 16.5, now).run();
  await DB.prepare('INSERT INTO sample_charts(sample_key,song_id,difficulty,score,rank,lamp,in_best) VALUES(?,?,?,?,?,?,1)').bind('sk185-hi', target150.id, 3, 1009900, 'sssp', 'alljustice').run();

  const unboundSame = await runCmd('sssp 15.0 同分段');
  assert.ok(unboundSame.includes('先绑定账号'), 'unbound 同分段 guides user cleanly: ' + unboundSame);

  const explicitBandDefault = await runCmd('sssp 15.0 分段16.50');
  assert.ok(explicitBandDefault.includes('16.45–16.55 仅站内'), 'explicit 分段16.50 uses ±0.05 (16.45–16.55) local-only: ' + explicitBandDefault.split('\n')[0]);
  assert.ok(explicitBandDefault.includes(target150.title) && explicitBandDefault.includes('75.0%（3/4人）'), '16.45–16.55 isolates 4 players at 16.50 (strictly excludes 16.56!): ' + explicitBandDefault);

  const explicitBandMerged = await runCmd('sssp 15.0 分段16.50 合并');
  assert.ok(explicitBandMerged.includes('16.45–16.55 站内+日服CS16.5'), '分段 + 合并 merges site ±0.05 + ChuniSupport 16.5: ' + explicitBandMerged.split('\n')[0]);
  assert.ok(!explicitBandMerged.includes('，站内 '), 'same-band merged omits per-row local count note');

  const explicitBandJp = await runCmd('sssp 15.0 分段16.50 日服');
  assert.ok(explicitBandJp.includes('16.45–16.55 日服CS16.5') && explicitBandJp.includes('日服 · MATE'), '分段 + 日服 switches to JP ChuniSupport 16.5: ' + explicitBandJp.split('\n')[0]);

  // Auto-widening fallback when ±0.05 has < 3 players (mirroring website loadGapRadarLocal106):
  // 16.60 ± 0.05 (16.55-16.65) only has 1 player (16.56) -> widens to ±0.15 (16.45-16.75) with 5 players!
  const widenedBand = await runCmd('sssp 15.0 分段16.60');
  assert.ok(widenedBand.includes('16.45–16.75(扩±0.15) 仅站内') && widenedBand.includes('80.0%（4/5人）'), 'auto-widens to ±0.15 when ±0.05 has < 3 players: ' + widenedBand);

  const multiBandRange = await runCmd('sssp 15.0 r16.40-16.60');
  assert.ok(multiBandRange.includes('16.40–16.60 仅站内') && multiBandRange.includes('80.0%（4/5人）'), 'explicit range r16.40-16.60 includes 16.56 (4/5 = 80.0%): ' + multiBandRange);

  // Create u186-live with NO samples row at all, official player.rating = 17.40,
  // and real score 1005000 (SS+) on 15.0 chart -> live Fitted Mixed B50 = 15.0 + 1.50 = 16.50!
  await DB.prepare('INSERT INTO users(id,username,display_name,password_hash,password_salt,created_at) VALUES(?,?,?,?,?,?)').bind('u186-live', 'user186_live', 'ULive', 'h', 's', now).run();
  await DB.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,synced_at) VALUES(?,?, 'lxns','personal',?,'{}',?,?)").bind('s186-live', 'u186-live', '999000000000186', JSON.stringify({
    player: { name: 'ULive', rating: 17.40 },
    scores: [{ id: target150.id, level_index: 3, score: 1005000, full_combo: '' }]
  }), now).run();
  const qqIdHash = await sb.__qq182.qq132Identity({ group: true, recipient: 'G1', sender: 'S1' });
  await DB.prepare('INSERT INTO qq_bot_links132(qq_id,user_id,linked_at) VALUES(?,?,?)').bind(qqIdHash, 'u186-live', now).run();
  const autoSame = await runCmd('sssp 15.0 同分段');
  assert.ok(autoSame.includes('拟合16.50(16.45–16.55) 仅站内') && autoSame.includes('75.0%（3/4人）'), 'bound personal 同分段 computes live Fitted Mixed B50 (16.50, ignoring official 17.40 & without samples row) ±0.05: ' + autoSame);
  const autoSameGlued = await runCmd('sssp15.0同分段合并');
  assert.ok(autoSameGlued.includes('拟合16.50(16.45–16.55) 站内+日服CS16.6'), 'glued sssp15.0同分段合并 calibrates CS +0.1 (16.6): ' + autoSameGlued.split('\n')[0]);
  const autoSameJp = await runCmd('sssp 15.0 同分段 日服');
  assert.ok(autoSameJp.includes('拟合16.50→日服CS16.6') && autoSameJp.includes('日服 · MATE'), 'personal 同分段 日服 calibrates CS +0.1 (16.6): ' + autoSameJp.split('\n')[0]);
}

// 3. Real Chrome Playwright tests: Constant History Drag-to-Pan + Custom Decimal Constant Range Export (15.0–15.2)
const server = http.createServer(async (req, res) => {
  try {
    const url = 'http://127.0.0.1:' + server.address().port + req.url;
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const body = chunks.length ? Buffer.concat(chunks) : undefined;
    const wReq = new Request(url, { method: req.method, headers: req.headers, ...(body && !['GET', 'HEAD'].includes(req.method) ? { body } : {}) });
    const wRes = await worker.fetch(wReq, { ...env, PUBLIC_ORIGIN: 'http://127.0.0.1:' + server.address().port });
    const hdrs = {};
    wRes.headers.forEach((v, k) => { hdrs[k] = v; });
    res.writeHead(wRes.status, hdrs);
    res.end(Buffer.from(await wRes.arrayBuffer()));
  } catch (err) {
    res.writeHead(500);
    res.end(String(err));
  }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const origin = 'http://127.0.0.1:' + server.address().port;

const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 } });
  const page = await ctx.newPage();
  await page.goto(origin + '/?ui=classic', { waitUntil: 'networkidle' });

  // 3a. Custom decimal constant range in levelExportSelection99 & constTableSelection126 + Export Dialog UI
  const rangeCheck = await page.evaluate(async () => {
    const all = rows.filter(r => r.level_index < 5);
    const lvRes = levelExportSelection99(all, 'const-range', { constRange: { min: '15.0', max: '15.2' }, difficulties: [3, 4] });
    const ctRes = constTableSelection126(all, 'const-range', { constRange: { min: '15.2', max: '15.0' } }); // reversed order auto-normalizes!
    const singleRes = constTableSelection126(all, 'const-range', { constRange: { min: '15.0', max: '' } });
    return {
      lvLabel: lvRes.label,
      lvConsts: lvRes.groups.map(g => g.constant),
      lvCount: lvRes.levelCounts.total,
      ctLabel: ctRes.label,
      ctConsts: ctRes.groups.map(g => g.constant),
      ctCount: ctRes.levelCounts.total,
      singleLabel: singleRes.label,
      singleConsts: singleRes.groups.map(g => g.constant)
    };
  });
  assert.ok(rangeCheck.lvLabel.includes('定数 15.0–15.2'), 'score list label shows 定数 15.0–15.2: ' + rangeCheck.lvLabel);
  assert.deepEqual(rangeCheck.lvConsts, ['15.2', '15.1', '15.0'], 'score list groups strictly 15.2, 15.1, 15.0');
  assert.ok(rangeCheck.lvCount > 5, '15.0–15.2 has charts');
  assert.equal(rangeCheck.ctLabel, '定数 15.0–15.2 · 定数表', 'reversed 15.2–15.0 auto-normalizes to 15.0–15.2');
  assert.deepEqual(rangeCheck.ctConsts, ['15.2', '15.1', '15.0']);
  assert.equal(rangeCheck.singleLabel, '定数 15.0 · 定数表', 'single bound exports exact 15.0');
  assert.deepEqual(rangeCheck.singleConsts, ['15.0']);

  // Open Constant Table export modal: 4th slot #shareExportConstRangeWrap182 is ALWAYS visible, empty (no placeholders!), and compact!
  await page.evaluate(() => openShareExport('const-table'));
  await page.waitForSelector('#shareExportDialog[open] #shareExportConstRangeWrap182:not([hidden])');
  const constLayoutDesktop = await page.evaluate(() => {
    const dlg = document.querySelector('#shareExportDialog');
    const grid = dlg.querySelector('.export-controls-grid108.is-const-table187');
    const minIn = dlg.querySelector('#shareExportConstMin182');
    const maxIn = dlg.querySelector('#shareExportConstMax182');
    const fields = [...grid.querySelectorAll(':scope > .export-field108')].map(el => el.getBoundingClientRect());
    const minTop = Math.min(...fields.map(r => r.top)), maxTop = Math.max(...fields.map(r => r.top));
    return {
      minPh: minIn.getAttribute('placeholder') || '',
      maxPh: maxIn.getAttribute('placeholder') || '',
      minVal: minIn.value,
      maxVal: maxIn.value,
      fieldCount: fields.length,
      singleRowDiff: Math.round(maxTop - minTop),
      ctrlHeight: Math.round(grid.getBoundingClientRect().height),
      overflow: Math.max(0, dlg.scrollWidth - dlg.clientWidth)
    };
  });
  assert.equal(constLayoutDesktop.minPh, '', 'const-table min input has NO placeholder');
  assert.equal(constLayoutDesktop.maxPh, '', 'const-table max input has NO placeholder');
  assert.equal(constLayoutDesktop.minVal, '', 'const-table min input starts empty');
  assert.equal(constLayoutDesktop.maxVal, '', 'const-table max input starts empty');
  assert.equal(constLayoutDesktop.fieldCount, 4, 'const-table has 4 compact fields');
  assert.ok(constLayoutDesktop.singleRowDiff <= 4, 'const-table desktop puts all 4 fields on ONE single row: ' + JSON.stringify(constLayoutDesktop));
  assert.ok(constLayoutDesktop.ctrlHeight <= 130, 'const-table desktop controls height <= 130px (ultra compact): ' + JSON.stringify(constLayoutDesktop));
  assert.ok(constLayoutDesktop.overflow <= 1, 'const-table desktop zero overflow');
  await page.selectOption('#shareExportLevel', '15+');
  await page.waitForFunction(() => (document.querySelector('#shareExportPreview img')?.alt || '').includes('LV 15+'), null, { timeout: 30000 });
  await page.fill('#shareExportConstMin182', '15.0');
  await page.fill('#shareExportConstMax182', '15.2');
  await page.dispatchEvent('#shareExportConstMax182', 'change');
  await page.waitForFunction(() => (document.querySelector('#shareExportPreview img')?.alt || '').includes('定数 15.0–15.2 定数表') && !document.querySelector('#shareExportDownload')?.disabled, null, { timeout: 30000 });
  const exportMeta = await page.evaluate(() => ({
    alt: document.querySelector('#shareExportPreview img')?.alt || '',
    status: document.querySelector('#shareExportStatus')?.textContent || '',
    clearVisible: !document.querySelector('#shareExportConstClear183')?.hidden
  }));
  assert.ok(exportMeta.alt.includes('定数 15.0–15.2 定数表'), 'rendered PNG alt reflects custom range: ' + exportMeta.alt);
  assert.equal(exportMeta.clearVisible, true, 'clear button appears when const range is filled');
  await page.click('#shareExportConstClear183');
  await page.waitForFunction(() => (document.querySelector('#shareExportPreview img')?.alt || '').includes('LV 15+'), null, { timeout: 30000 });
  await page.evaluate(() => document.querySelector('#shareExportDialog')?.close());

  // Mobile 390px check on Constant Table export: compact 2x2 grid + footer, zero overflow!
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => openShareExport('const-table'));
  await page.waitForSelector('#shareExportDialog[open] .is-const-table187');
  const constLayout390 = await page.evaluate(() => {
    const dlg = document.querySelector('#shareExportDialog');
    const grid = dlg.querySelector('.export-controls-grid108.is-const-table187');
    const reg = dlg.querySelector('#shareExportRegion126').getBoundingClientRect();
    const ver = dlg.querySelector('#shareExportVersion').getBoundingClientRect();
    const lv = dlg.querySelector('#shareExportLevel').getBoundingClientRect();
    const cMin = dlg.querySelector('#shareExportConstMin182').getBoundingClientRect();
    return {
      row1Diff: Math.abs(Math.round(reg.top - ver.top)),
      row2Diff: Math.abs(Math.round(lv.top - cMin.top)),
      ctrlHeight: Math.round(grid.getBoundingClientRect().height),
      overflow: Math.max(0, dlg.scrollWidth - dlg.clientWidth)
    };
  });
  assert.ok(constLayout390.row1Diff <= 4, '390px const-table Row 1 aligns 曲库 + 定数版本: ' + JSON.stringify(constLayout390));
  assert.ok(constLayout390.row2Diff <= 4, '390px const-table Row 2 aligns 乐曲等级 + 按定数范围: ' + JSON.stringify(constLayout390));
  assert.ok(constLayout390.ctrlHeight <= 195, '390px const-table controls height <= 195px: ' + JSON.stringify(constLayout390));
  assert.ok(constLayout390.overflow <= 1, '390px const-table zero overflow: ' + JSON.stringify(constLayout390));
  await page.evaluate(() => document.querySelector('#shareExportDialog')?.close());

  // Mobile 390px check on Score List export: 4th slot sits directly to the RIGHT of 谱面范围 (全部歌曲) and has NO placeholders!
  await page.evaluate(() => openShareExport('level'));
  await page.waitForSelector('#shareExportDialog[open] #shareExportConstRangeWrap182:not([hidden])');
  const slotLayout = await page.evaluate(() => {
    const playedBox = document.querySelector('#shareExportPlayed143').closest('.export-field108').getBoundingClientRect();
    const constBox = document.querySelector('#shareExportConstRangeWrap182').getBoundingClientRect();
    const dlg = document.querySelector('#shareExportDialog');
    return {
      minPh: document.querySelector('#shareExportConstMin182').getAttribute('placeholder') || '',
      maxPh: document.querySelector('#shareExportConstMax182').getAttribute('placeholder') || '',
      playedY: Math.round(playedBox.y),
      constY: Math.round(constBox.y),
      playedRight: Math.round(playedBox.right),
      constLeft: Math.round(constBox.left),
      overflow: dlg.scrollWidth > dlg.clientWidth + 2
    };
  });
  assert.equal(slotLayout.minPh, '', 'level export min input has NO placeholder');
  assert.equal(slotLayout.maxPh, '', 'level export max input has NO placeholder');
  assert.ok(Math.abs(slotLayout.playedY - slotLayout.constY) <= 6, `4th slot aligns horizontally with 全部歌曲 row: ${JSON.stringify(slotLayout)}`);
  assert.ok(slotLayout.constLeft >= slotLayout.playedRight - 2, `4th slot sits to the right of 全部歌曲: ${JSON.stringify(slotLayout)}`);
  assert.equal(slotLayout.overflow, false, 'zero horizontal overflow at 390px');
  await page.fill('#shareExportConstMin182', '15.0');
  await page.fill('#shareExportConstMax182', '15.2');
  await page.dispatchEvent('#shareExportConstMax182', 'change');
  await page.waitForFunction(() => !document.querySelector('#shareExportDownload')?.disabled, { timeout: 15000 });
  await page.evaluate(() => document.querySelector('#shareExportDialog')?.close());
  await page.setViewportSize({ width: 1280, height: 860 });

  // Verify QQ Bot browser render (/qq-bot/render) produces real JPEG for const-range constants & level!
  await page.route('**/api/qq-bot/render-data?t=test-lv-183', async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        spec: { kind: 'level', region: 'cn', version: 24527, level: 'const-range', constRange: { min: 15.0, max: 15.2, tag: '15.0–15.2', fileTag: '15.0-15.2' }, theme: 'xvx' },
        account: { key: 'qq-test-183', player: { name: 'QQRangeTester', rating: 16.5 }, scores: [{ id: 350, level_index: 3, score: 1008500, full_combo: 'alljustice' }], preferences: { board: 'gold', avatar: 'avatar-blue-whale-reference' } }
      })
    });
  });
  const qqRenderRes = await page.evaluate(async () => {
    const cRes = await qq150BrowserRender({ publicSpec: { kind: 'constants', region: 'cn', version: 24527, level: 'const-range', constRange: { min: 15.0, max: 15.2, tag: '15.0–15.2', fileTag: '15.0-15.2' }, difficulties: [3, 4], theme: 'xvx' } });
    const lRes = await qq150BrowserRender({ token: 'test-lv-183' });
    return { cLabel: cRes.label, cTotal: cRes.total, cBytes: cRes.base64?.length || 0, lLabel: lRes.label, lTotal: lRes.total, lBytes: lRes.base64?.length || 0 };
  });
  assert.equal(qqRenderRes.cLabel, '定数 15.0–15.2 · 定数表');
  assert.ok(qqRenderRes.cTotal > 5 && qqRenderRes.cBytes > 10000, 'QQ constants 15.0-15.2 rendered real JPEG');
  assert.ok(qqRenderRes.lLabel.includes('定数 15.0–15.2'), 'QQ level 15.0-15.2 label: ' + qqRenderRes.lLabel);
  assert.ok(qqRenderRes.lTotal > 5 && qqRenderRes.lBytes > 10000, 'QQ level 15.0-15.2 rendered real JPEG');

  // 3b. Constant History chart mouse drag-to-pan in #detailDialog (verified at narrow viewport where era SVG scrolls cleanly)!
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => {
    const r = rows.find(x => x.level_index === 3 && x.constant >= 14.5);
    detail(r);
  });
  await page.waitForSelector('#detailDialog[open] .ch216-panel.is-active .ch143-chart-scroll.is-pannable182', { timeout: 10000 });
  const beforeScroll = await page.evaluate(() => {
    const sc = document.querySelector('#detailDialog .ch216-panel.is-active .ch143-chart-scroll');
    return { left: sc.scrollLeft, max: sc.scrollWidth - sc.clientWidth, cursor: getComputedStyle(sc).cursor };
  });
  assert.ok(beforeScroll.max > 20, 'chart is horizontally scrollable on narrow viewport');
  assert.ok(beforeScroll.left > 0, 'chart auto-scrolled to rightmost latest versions on open');
  assert.equal(beforeScroll.cursor, 'grab', 'chart cursor is grab');

  // Drag right (mouse moves +140px) -> scrollLeft decreases!
  const box = await page.locator('#detailDialog .ch216-panel.is-active .ch143-chart-scroll').boundingBox();
  await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.5);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.5 + 140, box.y + box.height * 0.5, { steps: 6 });
  await page.mouse.up();
  const afterScroll = await page.evaluate(() => document.querySelector('#detailDialog .ch216-panel.is-active .ch143-chart-scroll').scrollLeft);
  assert.ok(afterScroll < beforeScroll.left - 80, `mouse drag panned chart left (${beforeScroll.left} -> ${afterScroll})`);

  await ctx.close();
} finally {
  await browser.close();
  server.close();
  DB.close();
}

console.log('PASS v182-preview-drag-constrange-rates: workers.dev 12.10 preview isolation, QQ Bot merged/local/external rate stats, custom decimal constant range export (15.0-15.2), and constant-history mouse drag-to-pan verified!');
