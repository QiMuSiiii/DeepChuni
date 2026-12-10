import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { chromium } from 'playwright';
import worker from '../worker/index.js';
import { localDB } from '../scripts/local-db.mjs';

const DB = localDB(':memory:');
const pubDir = path.resolve('deploy/cloudflare/public');
const ASSETS = {
  async fetch(req) {
    const u = new URL(req.url);
    const fp = path.join(pubDir, decodeURIComponent(u.pathname));
    if (fs.existsSync(fp) && fs.statSync(fp).isFile()) {
      const ext = path.extname(fp).toLowerCase();
      const ct = ext === '.webp' ? 'image/webp' : ext === '.png' ? 'image/png' : ext === '.css' ? 'text/css' : ext === '.js' ? 'application/javascript' : ext === '.json' ? 'application/json' : 'application/octet-stream';
      return new Response(fs.readFileSync(fp), { status: 200, headers: { 'content-type': ct } });
    }
    return new Response('Not Found', { status: 404 });
  }
};
const env = {
  DB,
  ASSETS,
  DATA_KEY: '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
  PASSWORD_PEPPER: 'test-pepper-v201',
  PUBLIC_ORIGIN: 'https://deepchuni.xyz',
  QQ_BOT_APP_ID: '1905976861',
  QQ_BOT_SECRET: 'test-secret-v201',
  BROWSER: {}
};

// Seed an authenticated user + session so we can inspect the real logged-in Showcase & Rival modals (图1)
const tok = 'b'.repeat(64);
const hashBuf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(tok));
const tokHash = Array.from(new Uint8Array(hashBuf), b => b.toString(16).padStart(2, '0')).join('');
const now = Date.now();
await DB.prepare('INSERT INTO users(id,username,display_name,password_hash,password_salt,created_at,active_source_id,preferences_json) VALUES(?,?,?,?,?,?,?,?)')
  .bind('u-v201', 'tester201', 'AOI☆R7KU', 'h', 's', now, 's-v201', '{}').run();
await DB.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,synced_at) VALUES(?,?, 'lxns','oauth',?,'{}',?,?)")
  .bind('s-v201', 'u-v201', '2010001', JSON.stringify({ meta: { provider: '落雪', readAt: new Date(now).toISOString() }, player: { name: 'AOI☆R7KU', rating: 17.12 }, scores: [{ id: 103, level_index: 3, score: 1009500, full_combo: 'alljustice' }] }), now).run();
await DB.prepare('INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,?)')
  .bind(tokHash, 'u-v201', now + 3600000).run();

const server = http.createServer(async (req, res) => {
  try {
    const url = 'http://127.0.0.1:' + server.address().port + req.url;
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const body = chunks.length ? Buffer.concat(chunks) : undefined;
    const wReq = new Request(url, { method: req.method, headers: req.headers, ...(body && !['GET', 'HEAD'].includes(req.method) ? { body } : {}) });
    const wRes = await worker.fetch(wReq, { ...env, PUBLIC_ORIGIN: 'http://127.0.0.1:' + server.address().port });
    res.writeHead(wRes.status, Object.fromEntries(wRes.headers.entries()));
    res.end(Buffer.from(await wRes.arrayBuffer()));
  } catch (err) {
    res.writeHead(500);
    res.end(String(err));
  }
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const baseUrl = 'http://127.0.0.1:' + server.address().port;
const outDir = '.work/test-artifacts/v201-verify';
fs.mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const errors = [];
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.addCookies([{ name: 'chuni_session', value: tok, url: baseUrl }]);
  const page = await ctx.newPage();
  page.on('pageerror', e => errors.push(String(e)));

  await page.goto(baseUrl + '/', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#profilePage .player-home', { timeout: 15000 });
  await page.waitForSelector('nav.tabs .tab');

  // 1. Exact 8 classic tabs, zero #pillarSubnav200, zero #studioPage200
  const navCheck = await page.evaluate(() => ({
    tabs: Array.from(document.querySelectorAll('nav.tabs .tab')).map(el => ({
      tab: el.dataset.tab,
      text: el.textContent.trim()
    })),
    hasSubnav: Boolean(document.querySelector('#pillarSubnav200')),
    hasStudio: Boolean(document.querySelector('#studioPage200')),
    hasUnchokeFn: typeof window.openUnchokeBoard198 !== 'undefined'
  }));
  assert.deepEqual(navCheck.tabs, [
    { tab: 'profile', text: '个人主页' },
    { tab: 'records', text: '乐曲成绩' },
    { tab: 'op', text: '分类 OP' },
    { tab: 'versions', text: '收藏品进度' },
    { tab: 'community', text: '统计数据' },
    { tab: 'calculator', text: '计算器' },
    { tab: 'leaderboard', text: '排行榜' },
    { tab: 'games', text: '小游戏' }
  ], 'Exact 8 classic tabs restored');
  assert.equal(navCheck.hasSubnav, false, 'No #pillarSubnav200');
  assert.equal(navCheck.hasStudio, false, 'No #studioPage200');
  assert.equal(navCheck.hasUnchokeFn, false, 'window.openUnchokeBoard198 completely removed');
  await page.screenshot({ path: path.join(outDir, 'v201-desktop-home.png') });

  // 2. Verify all 8 tabs switch cleanly and Leaderboard has NO 劲敌/展柜 buttons
  for (const t of ['records', 'op', 'versions', 'community', 'calculator', 'leaderboard', 'games']) {
    await page.click(`nav.tabs .tab[data-tab="${t}"]`);
    await page.waitForFunction(want => document.body.dataset.view === want, t);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
    assert.equal(overflow, false, `Desktop 1440px 0 overflow on tab ${t}`);
  }
  await page.click('nav.tabs .tab[data-tab="leaderboard"]');
  await page.waitForFunction(() => document.body.dataset.view === 'leaderboard');
  const lbText = await page.evaluate(() => {
    const scopeBar = document.querySelector('#v105ScopeBar');
    const scopeVisible = scopeBar ? getComputedStyle(scopeBar).display !== 'none' : false;
    const btns = Array.from(document.querySelectorAll('#leaderboardPage button, nav button')).map(b => b.textContent.trim());
    return { scopeVisible, btns };
  });
  assert.equal(lbText.scopeVisible, false, '#v105ScopeBar hidden on leaderboard');
  assert.ok(!lbText.btns.some(t => t.includes('劲敌 1v1') || t.includes('公开个人展柜')), 'Leaderboard has NO 劲敌/展柜 buttons');
  await page.screenshot({ path: path.join(outDir, 'v201-desktop-leaderboard.png') });

  // 3. Open Toolbox -> verify NO 一念之差/血压榜, YES 劲敌 1v1 踩头 & 公开个人展柜 (without /u/handle code text)
  await page.click('nav.tabs .tab[data-tab="profile"]');
  await page.waitForSelector('#openToolboxBtn');
  await page.click('#openToolboxBtn');
  await page.waitForSelector('#toolboxDialog[open]');
  const tbItems = await page.evaluate(() => Array.from(document.querySelectorAll('#toolboxDialog [data-toolbox-id]')).map(el => ({
    id: el.dataset.toolboxId,
    text: el.textContent.trim()
  })));
  assert.ok(!tbItems.some(x => x.id === 'unchoke198' || x.text.includes('一念之差') || x.text.includes('血压榜')), '一念之差 / 血压榜 completely gone from Toolbox');
  const rvTool = tbItems.find(x => x.id === 'rivals199');
  const scTool = tbItems.find(x => x.id === 'showcase199');
  assert.ok(rvTool, '劲敌 1v1 踩头 neatly in Toolbox');
  assert.ok(scTool && !scTool.text.includes('/u/handle'), '公开个人展柜 neatly in Toolbox with clean Chinese description');
  await page.screenshot({ path: path.join(outDir, 'v201-desktop-toolbox.png') });

  // 4. Open 公开个人展柜 (图1!) -> verify ZERO placeholders on ALL inputs & ZERO code jargon!
  await page.click('#toolboxDialog [data-toolbox-id="showcase199"]');
  await page.waitForSelector('#showcaseDialog199[open] #scHandleInput199', { timeout: 10000 });
  const scCheck = await page.evaluate(() => {
    const dlg = document.querySelector('#showcaseDialog199');
    const text = dlg.textContent;
    const inputs = Array.from(dlg.querySelectorAll('input:not([type="checkbox"])')).map(i => ({
      id: i.id || i.className,
      placeholder: i.getAttribute('placeholder')
    }));
    return { text, inputs };
  });
  for (const inp of scCheck.inputs) {
    assert.ok(!inp.placeholder, `Showcase input ${inp.id} must have NO placeholder, got: ${inp.placeholder}`);
  }
  for (const bad of ['/u/{handle}', '404', '@handle', '（handle）', 'cheems_chuni']) {
    assert.ok(!scCheck.text.includes(bad), `Showcase dialog must NOT contain code jargon "${bad}"`);
  }
  await page.screenshot({ path: path.join(outDir, 'v201-desktop-showcase-modal.png') });
  await page.click('#showcaseDialog199 .insight198-close');

  // 5. Open 劲敌 1v1 踩头 -> verify NO @handle code jargon or placeholder
  // Dialog stack rule: closing the child dialog returns to the still-open Toolbox.
  await page.waitForSelector('#toolboxDialog[open]');
  await page.click('#toolboxDialog [data-toolbox-id="rivals199"]');
  await page.waitForSelector('#rivalDialog199[open] #rvTargetInput199', { timeout: 10000 });
  const rvCheck = await page.evaluate(() => {
    const dlg = document.querySelector('#rivalDialog199');
    return {
      text: dlg.textContent,
      placeholder: dlg.querySelector('#rvTargetInput199')?.getAttribute('placeholder')
    };
  });
  assert.ok(!rvCheck.placeholder, 'Rival target input has no placeholder');
  assert.ok(!rvCheck.text.includes('@handle'), 'Rival dialog has no @handle code jargon');
  await page.click('#rivalDialog199 .insight198-close');
  await page.waitForSelector('#toolboxDialog[open]');
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.querySelector('#toolboxDialog')?.open);

  // 5b. Verify 小游戏 page BEFORE loading mp chunk: mode-switch styled (NOT browser grey!), 每日挑战 compact single-row with 3 horizontal cards!
  await page.click('nav.tabs .tab[data-tab="games"]');
  await page.waitForSelector('#dailyChallengeStrip197 h3', { timeout: 10000 });
  const deskGamesCheck = await page.evaluate(() => {
    const activeBtn = document.querySelector('.games-mode-switch189 .gms-btn189.is-active');
    const st = activeBtn ? getComputedStyle(activeBtn) : null;
    const h3 = document.querySelector('#dailyChallengeStrip197 h3')?.textContent?.trim() || '';
    const stripText = document.querySelector('#dailyChallengeStrip197')?.textContent || '';
    const cards = Array.from(document.querySelectorAll('#dailyChallengeStrip197 .daily197-card')).map(c => Math.round(c.getBoundingClientRect().top));
    return {
      btnBg: st?.backgroundColor || '',
      btnBgImg: st?.backgroundImage || 'none',
      btnBorderWidth: st?.borderTopWidth || '',
      h3,
      hasOldTitle: stripText.includes('每日全球同题三联') || stripText.includes('DAILY DEEPCHALLENGE'),
      cardsSameRow: cards.length === 3 && Math.abs(cards[0] - cards[2]) <= 4
    };
  });
  assert.equal(deskGamesCheck.btnBorderWidth, '0px', 'Mode switch active button styled cleanly (not browser default border)');
  assert.ok(deskGamesCheck.btnBg !== 'rgba(0, 0, 0, 0)' || deskGamesCheck.btnBgImg !== 'none', 'Mode switch active button has solid or gradient accent fill');
  assert.equal(deskGamesCheck.h3, '每日挑战', 'Daily challenge heading is cleanly 每日挑战');
  assert.equal(deskGamesCheck.hasOldTitle, false, 'Old DAILY DEEPCHALLENGE / 每日全球同题三联 removed');
  assert.equal(deskGamesCheck.cardsSameRow, true, 'All 3 daily cards fit in 1 horizontal row on desktop');
  await page.screenshot({ path: path.join(outDir, 'v202-desktop-games.png') });

  // 6. Mobile 390x844 (logged-in) -> Classic & Clean Dark -> verify 8 tabs 0 overflow & Showcase modal clean!
  const mobCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await mobCtx.addCookies([{ name: 'chuni_session', value: tok, url: baseUrl }]);
  const mob = await mobCtx.newPage();
  mob.on('pageerror', e => errors.push(String(e)));
  await mob.goto(baseUrl + '/', { waitUntil: 'domcontentloaded' });
  await mob.waitForSelector('#profilePage .player-home', { timeout: 15000 });
  await mob.waitForSelector('nav.tabs .tab');
  for (const t of ['profile', 'records', 'op', 'versions', 'community', 'calculator', 'leaderboard', 'games']) {
    await mob.click(`nav.tabs .tab[data-tab="${t}"]`);
    await mob.waitForFunction(want => document.body.dataset.view === want, t);
    const ov = await mob.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
    assert.equal(ov, false, `Mobile 390px 0 overflow on tab ${t}`);
  }
  await mob.click('nav.tabs .tab[data-tab="games"]');
  await mob.waitForSelector('#dailyChallengeStrip197 h3', { timeout: 10000 });
  const mobGamesCheck = await mob.evaluate(() => {
    const cards = Array.from(document.querySelectorAll('#dailyChallengeStrip197 .daily197-card')).map(c => Math.round(c.getBoundingClientRect().top));
    const h3Rect = document.querySelector('#dailyChallengeStrip197 h3')?.getBoundingClientRect();
    const progRect = document.querySelector('#dailyChallengeStrip197 .daily197-progress')?.getBoundingClientRect();
    return {
      overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      cardsSameRow: cards.length === 3 && Math.abs(cards[0] - cards[2]) <= 4,
      titleSingleLine: h3Rect && progRect ? Math.abs(h3Rect.top - progRect.top) <= 6 : false
    };
  });
  assert.equal(mobGamesCheck.overflow, false, 'Mobile 390px games 0 horizontal overflow');
  assert.equal(mobGamesCheck.cardsSameRow, true, 'Mobile 390px daily 3 cards sit in 1 compact row (no tall vertical stack)');
  assert.equal(mobGamesCheck.titleSingleLine, true, 'Mobile 390px 每日挑战 & 0/3 通关 stay on 1 clean line');
  await mob.screenshot({ path: path.join(outDir, 'v202-mobile-games.png') });

  // Give up Wordle on mobile 390px -> verify Reveal card has ZERO button overflow outside its container!
  await mob.click('#wdGiveUp151');
  await mob.waitForSelector('.gs151-reveal .gs151-reveal-btns', { timeout: 8000 });
  const revCheck = await mob.evaluate(() => {
    const card = document.querySelector('.gs151-reveal');
    const cr = card.getBoundingClientRect();
    const btns = Array.from(card.querySelectorAll('.gs151-reveal-btns .btn')).map(b => {
      const br = b.getBoundingClientRect();
      return { text: b.textContent.trim(), rightDiff: Math.round(br.right - cr.right), leftDiff: Math.round(br.left - cr.left) };
    });
    return {
      pageOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      cardOverflow: card.scrollWidth > card.clientWidth + 1,
      btns
    };
  });
  assert.equal(revCheck.pageOverflow, false, 'Mobile 390px Wordle reveal 0 page overflow');
  assert.equal(revCheck.cardOverflow, false, 'Mobile 390px Wordle reveal 0 card overflow');
  for (const b of revCheck.btns) {
    assert.ok(b.rightDiff <= 1 && b.leftDiff >= -1, `Button "${b.text}" stays strictly inside reveal card: ${JSON.stringify(b)}`);
  }
  await mob.screenshot({ path: path.join(outDir, 'v202-mobile-wordle-reveal.png') });

  await mob.click('nav.tabs .tab[data-tab="profile"]');
  await mob.screenshot({ path: path.join(outDir, 'v201-mobile-home.png') });
  await mob.click('#openToolboxBtn');
  await mob.waitForSelector('#toolboxDialog[open]');
  await mob.click('#toolboxDialog [data-toolbox-id="showcase199"]');
  await mob.waitForSelector('#showcaseDialog199[open] #scHandleInput199', { timeout: 10000 });
  await mob.screenshot({ path: path.join(outDir, 'v201-mobile-showcase-modal.png') });
  await mob.click('#showcaseDialog199 .insight198-close');

  // Test Clean Dark skin with 8 tabs at 390px + 320px!
  await mob.evaluate(() => { window.DeepChuniCleanUI174?.setStyle('clean'); window.DeepChuniCleanUI174?.setScheme('dark'); });
  await mob.waitForTimeout(250);
  await mob.screenshot({ path: path.join(outDir, 'v201-mobile-clean-dark.png') });
  await mob.setViewportSize({ width: 320, height: 568 });
  await mob.waitForTimeout(150);
  const ov320 = await mob.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  assert.equal(ov320, false, 'Mobile 320px Clean Dark 0 overflow with 8 tabs');

  assert.equal(errors.length, 0, 'Zero page errors: ' + errors.join('; '));
  console.log('PASS v201-classic-8tabs-cleanup: 8 classic tabs restored, Leaderboard rival/showcase removed, Toolbox organized, 一念之差/血压榜 removed, Showcase & Rival modal placeholders/code-jargon cleaned, 1440/390/320 0 overflow verified!');
  await mobCtx.close();
  await ctx.close();
} finally {
  await browser.close();
  server.close();
}
