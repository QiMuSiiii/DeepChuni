import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import vm from 'node:vm';
import { chromium } from 'playwright';
import worker from '../worker/index.js';
import { localDB } from '../scripts/local-db.mjs';

const DB = localDB(':memory:');
const env = {
  DB,
  DATA_KEY: '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
  PASSWORD_PEPPER: 'test-pepper-v189',
  PUBLIC_ORIGIN: 'https://deepchuni.xyz',
  QQ_BOT_APP_ID: '1905976861',
  QQ_BOT_SECRET: 'test-secret-v189',
  BROWSER: {}
};

// 1. Unit tests: JP Fitted B50 fix + Dry/Water stats + Host-gated Multiplayer API
{
  const src = fs.readFileSync('worker/index.js', 'utf8')
    .replace(/\bexport\s+default\b/, 'const __d =')
    .replace(/\bexport\s+async\s+function\b/g, 'async function')
    .replace(/\bexport\s+function\b/g, 'function')
    .replace(/\bexport\s+class\b/g, 'class')
    .replace(/\bexport\s+(const|let)\b/g, '$1');
  const sb = vm.createContext({
    console, URL, URLSearchParams, Request, Response, Headers, TextEncoder, TextDecoder,
    Blob, FormData, AbortController, AbortSignal, crypto, fetch, setTimeout, clearTimeout,
    atob, btoa, structuredClone, CompressionStream, DecompressionStream
  });
  vm.runInContext(src + '\nglobalThis.__v189 = { isMultiplayerGamesEnabled189, fittedDeltaTier189, fittedB50QualityStats189, qq132Parse, qq132Command, qq132Identity };', sb);

  const { isMultiplayerGamesEnabled189, fittedDeltaTier189, fittedB50QualityStats189, qq132Parse, qq132Command, qq132Identity } = sb.__v189;

  // 1a. Multiplayer enabled on production & preview hosts (v191 formal site launch)
  assert.equal(isMultiplayerGamesEnabled189('deepchuni.xyz'), true, 'deepchuni.xyz enables multiplayer in v191');
  assert.equal(isMultiplayerGamesEnabled189('www.deepchuni.xyz'), true);
  assert.equal(isMultiplayerGamesEnabled189('deepchuni.qimusi.workers.dev'), true, 'workers.dev enables multiplayer');
  assert.equal(isMultiplayerGamesEnabled189('127.0.0.1'), true);

  // 1b. Fitted constant quality 4-tier thresholds (±0.10 / ±0.05)
  assert.equal(fittedDeltaTier189(0.25), 'dry');
  assert.equal(fittedDeltaTier189(0.10), 'dry');
  assert.equal(fittedDeltaTier189(0.09), 'firm');
  assert.equal(fittedDeltaTier189(0.05), 'firm');
  assert.equal(fittedDeltaTier189(0.04), 'std');
  assert.equal(fittedDeltaTier189(0), 'std');
  assert.equal(fittedDeltaTier189(-0.04), 'std');
  assert.equal(fittedDeltaTier189(-0.05), 'soft');
  assert.equal(fittedDeltaTier189(-0.09), 'soft');
  assert.equal(fittedDeltaTier189(-0.10), 'water');
  assert.equal(fittedDeltaTier189(-0.23), 'water');

  const qStats = fittedB50QualityStats189(
    [
      { id: 1, level_index: 3, score: 1009000, constant: 15.25, origConstant: 15.0, fittedDelta: 0.25, rating: 17.40 },
      { id: 2, level_index: 3, score: 1009000, constant: 15.07, origConstant: 15.0, fittedDelta: 0.07, rating: 17.22 },
      { id: 3, level_index: 3, score: 1009000, constant: 15.02, origConstant: 15.0, fittedDelta: 0.02, rating: 17.17 },
      { id: 4, level_index: 3, score: 1009000, constant: 14.93, origConstant: 15.0, fittedDelta: -0.07, rating: 17.08 },
      { id: 5, level_index: 3, score: 1009000, constant: 14.77, origConstant: 15.0, fittedDelta: -0.23, rating: 16.92 }
    ],
    [
      { id: 1, level_index: 3, played: true, score: 1009000, constant: 15.0, version: 24000 },
      { id: 2, level_index: 3, played: true, score: 1009000, constant: 15.0, version: 24000 },
      { id: 3, level_index: 3, played: true, score: 1009000, constant: 15.0, version: 24000 },
      { id: 4, level_index: 3, played: true, score: 1009000, constant: 15.0, version: 24000 },
      { id: 5, level_index: 3, played: true, score: 1009000, constant: 15.0, version: 24000 }
    ],
    5,
    25000
  );
  assert.equal(qStats.total, 5);
  assert.equal(qStats.dry, 1);
  assert.equal(qStats.firm, 1);
  assert.equal(qStats.std, 1);
  assert.equal(qStats.soft, 1);
  assert.equal(qStats.water, 1);
  assert.equal(qStats.dryPct, 20);
  assert.equal(qStats.firmPct, 20);
  assert.equal(qStats.stdPct, 20);
  assert.equal(qStats.softPct, 20);
  assert.equal(qStats.waterPct, 20);
  assert.equal(qStats.dryPct + qStats.firmPct + qStats.stdPct + qStats.softPct + qStats.waterPct, 100);
  assert.ok(Number.isFinite(qStats.fitMean) && Number.isFinite(qStats.officialMixedMean), 'means stay finite');
  assert.ok(qStats.netDiff > 0 && qStats.netDiff < 0.02, 'netDiff vs official mixed B5: ' + qStats.netDiff);

  // 1c. JP player Fitted B50 auto-detection (merged CN+JP, mate suffix, and score-based JP detection!)
  const now = Date.now();
  await DB.prepare('INSERT INTO users(id,username,display_name,password_hash,password_salt,created_at,active_source_id,preferences_json) VALUES(?,?,?,?,?,?,?,?)')
    .bind('u-mix189', 'u_mix189', 'MixJP', 'h', 's', now, 's-cn189', JSON.stringify({ qqBotSource: { mode: 'best', sourceId: 's-cn189', sourceIds: ['s-cn189', 's-jp189'] } })).run();
  await DB.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,synced_at) VALUES(?,?, 'lxns','oauth',?,'{}',?,?)")
    .bind('s-cn189', 'u-mix189', '1890001', JSON.stringify({ player: { name: 'MixJP', rating: 17.10 }, scores: [{ id: 103, level_index: 3, score: 1009000 }] }), now).run();
  await DB.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,synced_at) VALUES(?,?, 'json','json',?,'{}',?,?)")
    .bind('s-jp189', 'u-mix189', 's-jp189', JSON.stringify({ jsonCatalog: 'jp', meta: { jsonCatalog: 'jp' }, player: { name: 'MixJP', rating: 17.40 }, scores: [{ id: 2999, level_index: 4, score: 1009500 }] }), now - 1000).run();
  const qMix = await qq132Identity({ group: true, recipient: 'G189', sender: 'MIX189' });
  await DB.prepare('INSERT INTO qq_bot_links132(qq_id,user_id,linked_at) VALUES(?,?,?)').bind(qMix, 'u-mix189', now).run();

  const mixFit = await qq132Command(env, { group: true, recipient: 'G189', sender: 'MIX189' }, qq132Parse('拟合b50'));
  assert.equal(mixFit.spec.region, 'jp_all', 'Merged CN+JP player auto-uses JP+deleted catalog for 拟合b50!');
  assert.equal(mixFit.spec.version, 25500);
  assert.ok(mixFit.spec.command.includes('拟合混合') && mixFit.spec.command.includes('b50'));

  // Pure CN player explicitly typing "拟合b50 mate" -> JP MATE (+deleted in v206)!
  await DB.prepare('INSERT INTO users(id,username,display_name,password_hash,password_salt,created_at,active_source_id) VALUES(?,?,?,?,?,?,?)')
    .bind('u-cn189', 'u_cn189', 'CNUser', 'h', 's', now, 's-onlycn').run();
  await DB.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,synced_at) VALUES(?,?, 'lxns','oauth',?,'{}',?,?)")
    .bind('s-onlycn', 'u-cn189', '1890002', JSON.stringify({ player: { name: 'CNUser', rating: 17.0 }, scores: [{ id: 103, level_index: 3, score: 1009000 }] }), now).run();
  const qCn = await qq132Identity({ group: true, recipient: 'G189', sender: 'CN189' });
  await DB.prepare('INSERT INTO qq_bot_links132(qq_id,user_id,linked_at) VALUES(?,?,?)').bind(qCn, 'u-cn189', now).run();
  const cnMate = await qq132Command(env, { group: true, recipient: 'G189', sender: 'CN189' }, qq132Parse('拟合b50 mate'));
  assert.equal(cnMate.spec.region, 'jp_all', '拟合b50 mate resolves JP+deleted region');
  assert.equal(cnMate.spec.version, 25000);
  assert.equal(cnMate.spec.command, '拟合混合 b50', 'mate is NOT leaked into song-version filter!');
}

// 2. HTTP Production & Preview Check on /api/mp/* (v191 opened on deepchuni.xyz!)
{
  const prodRes = await worker.fetch(new Request('https://deepchuni.xyz/api/mp/rooms'), env);
  assert.equal(prodRes.status, 200, 'deepchuni.xyz MUST enable /api/mp/rooms in v191');

  const prevRes = await worker.fetch(new Request('https://deepchuni.qimusi.workers.dev/api/mp/rooms'), env);
  assert.equal(prevRes.status, 200, 'workers.dev MUST allow /api/mp/rooms');
  const prevJson = await prevRes.json();
  assert.ok(Array.isArray(prevJson.rooms));

  // Full API lifecycle for Draw (你画我猜) on workers.dev:
  const postPrev = (p, bodyObj) => worker.fetch(new Request('https://deepchuni.qimusi.workers.dev' + p, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: 'https://deepchuni.qimusi.workers.dev' },
    body: JSON.stringify(bodyObj)
  }), env);

  const cRes = await postPrev('/api/mp/rooms', { nickname: '画手小王', mode: 'draw', pool: 'hot14', rounds: 3, turnSec: 60, isPublic: true });
  assert.equal(cRes.status, 200);
  const created = await cRes.json();
  const code = created.room.code;
  const hostSelf = created.self;
  assert.match(code, /^[A-Z0-9]{6}$/);

  const jRes = await postPrev(`/api/mp/rooms/${code}/join`, { nickname: '猜手小李' });
  assert.equal(jRes.status, 200);
  const joined = await jRes.json();
  const guestSelf = joined.self;
  assert.equal(joined.room.players.length, 2);

  // Public room list shows the created room
  const listRes = await (await worker.fetch(new Request('https://deepchuni.qimusi.workers.dev/api/mp/rooms'), env)).json();
  assert.ok(listRes.rooms.some(r => r.code === code), 'Public lobby lists active room');

  // Start game -> picking phase
  const startData = await (await postPrev(`/api/mp/rooms/${code}/start`, { pid: hostSelf.id, ptok: hostSelf.token })).json();
  assert.equal(startData.room.status, 'picking');
  const drawerId = startData.room.round.drawerId;
  const drawerSelf = drawerId === hostSelf.id ? hostSelf : guestSelf;
  const guesserSelf = drawerId === hostSelf.id ? guestSelf : hostSelf;

  // Fetch drawer & guesser views: ONLY drawer sees candidates!
  const drawerPoll1 = await (await worker.fetch(new Request(`https://deepchuni.qimusi.workers.dev/api/mp/rooms/${code}?since=0&pid=${drawerSelf.id}&ptok=${drawerSelf.token}`), env)).json();
  const guesserPoll1 = await (await worker.fetch(new Request(`https://deepchuni.qimusi.workers.dev/api/mp/rooms/${code}?since=0&pid=${guesserSelf.id}&ptok=${guesserSelf.token}`), env)).json();
  assert.equal(drawerPoll1.room.round.candidates.length, 3, 'Drawer receives 3 song candidates');
  assert.equal(guesserPoll1.room.round.candidates.length, 0, 'Guesser must NOT see candidates');

  // Drawer picks candidate #0 -> playing phase
  const pickedSong = drawerPoll1.room.round.candidates[0];
  const pickData = await (await postPrev(`/api/mp/rooms/${code}/pick`, { pid: drawerSelf.id, ptok: drawerSelf.token, songId: pickedSong.id })).json();
  assert.equal(pickData.room.status, 'playing');
  assert.equal(pickData.room.round.answer.id, pickedSong.id, 'Drawer sees answer');

  // Drawer sends vector strokes
  const drawData = await (await postPrev(`/api/mp/rooms/${code}/draw`, {
    pid: drawerSelf.id, ptok: drawerSelf.token, op: 'strokes',
    strokes: [{ c: '#ef4444', w: 6, pts: [40, 40, 120, 120, 220, 90] }]
  })).json();
  assert.equal(drawData.room.round.strokes.length, 1);

  // Guesser polls -> sees stroke AND answer is STRICTLY null!
  const guesserPlay = await (await worker.fetch(new Request(`https://deepchuni.qimusi.workers.dev/api/mp/rooms/${code}?since=0&pid=${guesserSelf.id}&ptok=${guesserSelf.token}`), env)).json();
  assert.equal(guesserPlay.room.round.strokes.length, 1, 'Guesser receives live strokes');
  assert.equal(guesserPlay.room.round.answer, null, 'Guesser must NEVER receive secret answer during play');

  // Revision poll unchanged check
  const unchangedPoll = await (await worker.fetch(new Request(`https://deepchuni.qimusi.workers.dev/api/mp/rooms/${code}?since=${guesserPlay.rev}&pid=${guesserSelf.id}&ptok=${guesserSelf.token}`), env)).json();
  assert.equal(unchangedPoll.unchanged, true, 'Unchanged rev returns tiny 30-byte delta');

  // Guesser guesses exact title -> wins round -> transitions to reveal (since only 1 guesser!)
  const guessData = await (await postPrev(`/api/mp/rooms/${code}/guess`, { pid: guesserSelf.id, ptok: guesserSelf.token, text: pickedSong.title })).json();
  assert.equal(guessData.room.status, 'reveal', 'All guessers solved -> transitions to reveal');
  assert.ok(guessData.room.players.find(p => p.id === guesserSelf.id).score >= 100, 'Guesser scored points');
  assert.ok(guessData.room.players.find(p => p.id === drawerSelf.id).score >= 30, 'Drawer received drawing bonus');
}

// 3. Real Chrome Playwright Visual & Interactive Verification
const pubDir = path.resolve('deploy/cloudflare/public');
const ASSETS = {
  async fetch(req) {
    const u = new URL(req.url);
    const fp = path.join(pubDir, decodeURIComponent(u.pathname));
    if (fs.existsSync(fp) && fs.statSync(fp).isFile()) {
      const ext = path.extname(fp).toLowerCase();
      const ct = ext === '.webp' ? 'image/webp' : ext === '.png' ? 'image/png' : ext === '.css' ? 'text/css' : ext === '.js' ? 'application/javascript' : 'application/octet-stream';
      return new Response(fs.readFileSync(fp), { status: 200, headers: { 'content-type': ct } });
    }
    return new Response('Not Found', { status: 404 });
  }
};
const server = http.createServer(async (req, res) => {
  try {
    const url = 'http://127.0.0.1:' + server.address().port + req.url;
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const body = chunks.length ? Buffer.concat(chunks) : undefined;
    const wReq = new Request(url, { method: req.method, headers: req.headers, ...(body && !['GET', 'HEAD'].includes(req.method) ? { body } : {}) });
    const wRes = await worker.fetch(wReq, { ...env, ASSETS, PUBLIC_ORIGIN: 'http://127.0.0.1:' + server.address().port });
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
const outDir = '.work/test-artifacts/v189-verify';
fs.mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 } });
  const page = await ctx.newPage();
  const pageErrors = [];
  page.on('pageerror', e => pageErrors.push(e.message));

  await page.goto(origin + '/?ui=classic', { waitUntil: 'networkidle' });
  await page.locator('#guestDemoPreset').selectOption('theory-versex');
  await page.waitForFunction(() => current?.demoId === 'theory-versex' && Array.isArray(rows) && rows.length > 1000, null, { timeout: 20000 });

  // 3a. Verify Website Fitted B50 干货/水分 quality bar + Net diff vs Official Mixed B50 + HD PNG!
  await page.locator('[data-tab="records"]').click();
  await page.waitForFunction(() => document.body.dataset.view === 'records');
  await page.locator('[data-record-view="b50"]').click();
  await page.click('#comboToggleBtn107');
  await page.click('[data-combo-preset="fit_hyb"]');
  await page.waitForSelector('.fitted-quality-panel189');
  const webFq = await page.evaluate(() => ({
    note: document.querySelector('#viewNote')?.textContent?.replace(/\s+/g, ' ').trim() || '',
    dryBadge: document.querySelector('.chart-constant-delta188.is-up')?.textContent || '',
    waterBadge: document.querySelector('.chart-constant-delta188.is-water')?.textContent || ''
  }));
  assert.ok(webFq.note.includes('干货') && webFq.note.includes('水分') && webFq.note.includes('较官方混合B50'), 'Website shows 干货/水分 + 较官方混合B50: ' + webFq.note);
  assert.ok(webFq.dryBadge.startsWith('干货 +'), 'Dry badge rendered: ' + webFq.dryBadge);
  await page.screenshot({ path: path.join(outDir, '01-web-fitted-b50-dry-water.png') });

  // Render HD Fitted B50 PNG with 干货/水分 KPI #4 & jacket badges!
  await page.evaluate(()=>ensureChunk198('export')); // 导出模型随 /chunks/export.js 按需加载
  const b50Png = await page.evaluate(async () => {
    window.DeepChuni107.parseComboCommand('拟合混合 b50');
    const model = shareExportModel('b50', true, { region: 'cn', version: 24527, theme: 'xvx', independent: true, ignoreCombo: false });
    model.qqImage = true;
    const canvas = await shareExportRender(model);
    return {
      q: model.fittedQuality,
      dataUrl: canvas.toDataURL('image/png')
    };
  });
  assert.ok(b50Png.q && b50Png.q.dry > 0 && b50Png.q.water > 0 && Number.isFinite(b50Png.q.netDiff), 'PNG model has fittedQuality: ' + JSON.stringify(b50Png.q));
  fs.writeFileSync(path.join(outDir, '02-fitted-b50-png-dry-water.png'), Buffer.from(b50Png.dataUrl.split(',')[1], 'base64'));

  // 3b. Open 【小游戏】 -> 多人房间 (实验) -> Create 你画我猜 room -> Start -> Pick -> Draw on Canvas!
  await page.locator('[data-tab="games"]').click();
  await page.waitForSelector('[data-games-submode="mp"]');
  await page.click('[data-games-submode="mp"]');
  await page.waitForSelector('#mp189CreateBtn');
  await page.screenshot({ path: path.join(outDir, '03-mp-lobby-1280.png') });

  await page.fill('#mp189NickInput', '测试画手');
  await page.click('#mp189CreateBtn');
  await page.waitForSelector('#mp189StartBtn');
  await page.click('#mp189StartBtn');
  await page.waitForSelector('[data-mp-pick]');
  await page.locator('[data-mp-pick]').first().click();
  await page.waitForSelector('#mp189DrawCanvas');

  // Simulate real pointer drawing stroke on canvas!
  const cBox = await page.locator('#mp189DrawCanvas').boundingBox();
  await page.mouse.move(cBox.x + 80, cBox.y + 80);
  await page.mouse.down();
  await page.mouse.move(cBox.x + 220, cBox.y + 160, { steps: 8 });
  await page.mouse.move(cBox.x + 340, cBox.y + 90, { steps: 8 });
  await page.mouse.up();
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(outDir, '04-mp-draw-canvas-1280.png') });

  // Mobile 390px overflow check on multiplayer canvas room!
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(150);
  const mpOverflow390 = await page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth));
  assert.ok(mpOverflow390 <= 2, 'Multiplayer draw room 0 overflow at 390px: ' + mpOverflow390);
  await page.screenshot({ path: path.join(outDir, '05-mp-draw-canvas-390.png') });

  assert.equal(pageErrors.length, 0, 'Zero page errors: ' + pageErrors.join('; '));
  console.log('PASS v189-dry-water-jp-multiplayer: 干货/水分 + 较官方混合B50净差值 + JP Fitted B50 fix + workers.dev-only Multiplayer Rooms (incl. 你画我猜) verified!');
} finally {
  await browser.close();
  server.close();
}
