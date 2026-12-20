import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { createHash, randomBytes } from 'node:crypto';
import { chromium } from 'playwright';
import { previewServer } from './preview-server.mjs';
import playerApp from '../worker/index.js';
import { adminConsole } from '../deploy/cloudflare/admin-console.mjs';

const SHOT_DIR = process.env.V223_SHOT_DIR ? path.resolve(process.env.V223_SHOT_DIR) : '';
if (SHOT_DIR) fs.mkdirSync(SHOT_DIR, { recursive: true });
const snap = async (page, name) => {
  if (!SHOT_DIR) return;
  await page.screenshot({ path: path.join(SHOT_DIR, name), fullPage: false });
};

const combinedApp = {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === '/admin' || url.pathname.startsWith('/admin/') || url.pathname.startsWith('/api/admin/')) {
      const r = await adminConsole(request, env, ctx);
      if (r) return r;
    }
    return playerApp.fetch(request, env, ctx);
  }
};

const ADMIN_TOKEN = 'v223-secret-admin-token-4421';
const server = await previewServer({
  app: combinedApp,
  overrides: {
    ADMIN_TOKEN,
    ADMIN_USER_ID: 'v223-admin-uid',
    ADMIN_USERNAME: 'v223admin',
    QQ_BOT_APP_ID: '1020309988',
    QQ_BOT_SECRET: 'dummy-qq-secret',
    QQ_BOT_TEST_RENDER: '1',
    PARTNER_BOTS: JSON.stringify({
      napcat_v223: { token: 'partner-v223-tok-99', allowGroups: ['888001', '888002'] }
    })
  }
});

const DB = server.DB;
const uid = 'v223-player-uid';
const sid = 'v223-player-src';
const sessTok = randomBytes(32).toString('hex');
const sessHash = createHash('sha256').update(sessTok).digest('hex');
const now = Date.now();
const DAY = 86400_000;

await DB.batch([
  DB.prepare('INSERT INTO users(id,username,display_name,password_hash,password_salt,created_at,last_visit_at,visit_count) VALUES(?,?,?,?,?,?,?,?)')
    .bind('v223-admin-uid', 'v223admin', '站长', 'h', 's', now - 90 * DAY, now - 5_000, 99),
  DB.prepare('INSERT INTO users(id,username,display_name,password_hash,password_salt,created_at,last_visit_at,visit_count) VALUES(?,?,?,?,?,?,?,?)')
    .bind(uid, 'v223player', 'V223测试玩家', 'h', 's', now - 30 * DAY, now - 10_000, 22),
  DB.prepare('INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,?)')
    .bind(sessHash, uid, now + 3600_000),
  DB.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,synced_at) VALUES(?,?,'lxns','personal','v223fc','{}',?,?)")
    .bind(sid, uid, JSON.stringify({
      player: { name: 'V223测试玩家', rating: 17.12, rating_possession: 'rainbow', level: 77 },
      scores: [
        { id: 982, level_index: 3, score: 1008420, full_combo: 'alljustice', full_chain: 'fullchain' },
        { id: 982, level_index: 2, score: 1009650, full_combo: 'alljustice', full_chain: null },
        { id: 76, level_index: 3, score: 1010000, full_combo: 'alljusticecritical', full_chain: 'fullchain2' }
      ],
      meta: { readAt: new Date(now).toISOString(), provider: '落雪 LXNS' }
    }), now),
  DB.prepare('INSERT INTO qq_bot_links132(qq_id,user_id,linked_at) VALUES(?,?,?)').bind('u:napcat:10010', uid, now - 1800_000),
  DB.prepare('INSERT INTO qq_group_members199(group_id,qq_id,user_id,display_name,opted_out,last_seen_at) VALUES(?,?,?,?,?,?)').bind('888001', 'u:napcat:10010', uid, 'V223测试玩家', 0, now - 60_000),
  DB.prepare('INSERT INTO qq_group_members199(group_id,qq_id,user_id,display_name,opted_out,last_seen_at) VALUES(?,?,?,?,?,?)').bind('g-official-1', 'u:off-user-1', uid, '官方群友', 0, now - 300_000)
]);

const adminHdr = { Authorization: 'Bearer ' + ADMIN_TOKEN, Origin: server.url, 'Content-Type': 'application/json' };
const partnerPost = async (body) => {
  const res = await fetch(server.url + '/api/partner/v1/event', {
    method: 'POST',
    headers: { Authorization: 'Bearer partner-v223-tok-99', 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  return { status: res.status, body: await res.json() };
};

try {
  // 1. R2 Catalog Hot-Reload Test (update R2 aliases -> admin reload -> live /api/aliases reflects immediately!)
  {
    const rawAliases = JSON.parse(fs.readFileSync('src/aliases.json', 'utf8'));
    const entry982 = (rawAliases.aliases || []).find(a => Number(a.song_id || a.id) === 982);
    assert.ok(entry982, 'song 982 should exist in src/aliases.json');
    const customAlias = 'v223r2hotreloadwv';
    const nextAliases = {
      ...rawAliases,
      aliases: rawAliases.aliases.map(a =>
        Number(a.song_id || a.id) === 982
          ? { ...a, aliases: [...new Set([...(a.aliases || []), customAlias])] }
          : a
      )
    };
    const rawBuf = Buffer.from(JSON.stringify(nextAliases), 'utf8');
    const gzBuf = zlib.gzipSync(rawBuf);
    const sha256 = createHash('sha256').update(rawBuf).digest('hex');
    const manifest = {
      schemaVersion: 1,
      revision: 'v223testrev001',
      updatedAt: new Date().toISOString(),
      files: {
        aliases: { key: 'catalog-data/aliases.json.gz', encoding: 'gzip', sha256, rawBytes: rawBuf.length, gzBytes: gzBuf.length }
      }
    };
    await server.env.SOCIAL_IMAGES.put('catalog-data/aliases.json.gz', gzBuf, { httpMetadata: { contentType: 'application/json', contentEncoding: 'gzip' } });
    await server.env.SOCIAL_IMAGES.put('catalog-data/manifest.json', Buffer.from(JSON.stringify(manifest), 'utf8'), { httpMetadata: { contentType: 'application/json' } });

    const reloadRes = await fetch(server.url + '/api/admin/console/catalog/reload', { method: 'POST', headers: adminHdr, body: '{}' });
    assert.equal(reloadRes.status, 200);
    const reloadData = await reloadRes.json();
    assert.equal(reloadData.ok, true);
    assert.equal(reloadData.revision, 'v223testrev001');
    assert.ok(reloadData.changed.includes('aliases'), 'aliases dataset must hot-reload from R2');

    const aliasRes = await fetch(server.url + '/api/aliases');
    assert.equal(aliasRes.status, 200);
    const aliasData = await aliasRes.json();
    const got982 = (aliasData.aliases || []).find(a => Number(a.song_id || a.id) === 982);
    assert.ok(got982?.aliases?.includes(customAlias), 'live /api/aliases must include R2-updated alias immediately');
    console.log('1. R2 Catalog Hot-Reload PASS:', { rev: reloadData.revision, changed: reloadData.changed });
  }

  // 2. QQ Bot: `xxxx是什么歌` (bare group message no-@) + `cg` deleted song lookup!
  {
    // 2a. Bare group message `混沌是什么歌` (atMe: false!)
    const r1 = await partnerPost({
      botId: 'napcat_v223',
      messageType: 'group',
      groupId: '888001',
      userId: '10010',
      atMe: false,
      messageId: 'm-what-1',
      message: '混沌是什么歌'
    });
    assert.equal(r1.status, 200);
    assert.ok(r1.body.reply.some(seg => seg.type === 'image'), 'bare group "混沌是什么歌" must return song overview image');
    assert.ok(r1.body.reply.some(seg => seg.type === 'text' && /^(?:国服|日服|国际服) · /.test(seg.text) && !/^查歌/.test(seg.text)), 'reply should use safe catalog·version caption without 查歌 trigger');

    // 2b. Deleted song lookup via `cg` (pick first deleted song from src/deleted-songs-jp.json)
    const delData = JSON.parse(fs.readFileSync('src/deleted-songs-jp.json', 'utf8'));
    const delSong = (delData.songs || []).find(s => s.title && s.title.length >= 4 && Array.isArray(s.difficulties) && s.difficulties.length >= 3);
    assert.ok(delSong, 'should have a deleted JP song fixture');
    const r2 = await partnerPost({
      botId: 'napcat_v223',
      messageType: 'group',
      groupId: '888001',
      userId: '10010',
      atMe: true,
      messageId: 'm-del-cg-1',
      message: 'cg ' + delSong.title
    });
    assert.equal(r2.status, 200);
    assert.ok(r2.body.reply.some(seg => seg.type === 'image'), 'cg <deleted song> must find deleted song and return image');
    assert.ok(r2.body.reply.some(seg => seg.type === 'text' && seg.text.includes('削除曲 · 历史信息')), 'deleted song caption must clearly indicate 削除曲 · 历史信息');

    // 2c. Deleted song via `xxxx是什么歌` in another group `888002`
    const r3 = await partnerPost({
      botId: 'napcat_v223',
      messageType: 'group',
      groupId: '888002',
      userId: '10010',
      atMe: false,
      messageId: 'm-del-what-2',
      message: delSong.title + '是什么歌'
    });
    assert.equal(r3.status, 200);
    assert.ok(r3.body.reply.some(seg => seg.type === 'image'), '<deleted song>是什么歌 must find deleted song');

    // 2d. Extra command (`定数表 15`) so command distribution & render metrics have variety
    const r4 = await partnerPost({
      botId: 'napcat_v223',
      messageType: 'group',
      groupId: '888001',
      userId: '10010',
      atMe: true,
      messageId: 'm-const-1',
      message: '定数表 15'
    });
    assert.equal(r4.status, 200);
    assert.ok(r4.body.reply.some(seg => seg.type === 'image'), '定数表 15 must return image');
    console.log('2. QQ Bot Deleted Song + xxxx是什么歌 PASS:', { delSong: delSong.title });
  }

  // 3. Generate a few static asset + page + API hits, then verify Admin Traffic + QQ Bot + Cloudflare APIs
  {
    await fetch(server.url + '/');
    await fetch(server.url + '/app.css');
    await fetch(server.url + '/jacket/982?v=90');
    await fetch(server.url + '/api/catalog/query?region=cn&version=24527');

    const trRes = await fetch(server.url + '/api/admin/console/traffic', { headers: adminHdr });
    assert.equal(trRes.status, 200);
    const tr = await trRes.json();
    assert.ok(tr.categories?.h1?.asset >= 2, 'traffic report must explicitly count static asset requests');
    assert.ok(tr.series24h.some(x => x.asset > 0), '24h series must preserve asset counts');
    assert.ok(tr.topRoutes.some(r => r.desc && r.desc.length > 0), 'topRoutes must include Chinese descriptions');

    const qqRes = await fetch(server.url + '/api/admin/console/qqbot', { headers: adminHdr });
    assert.equal(qqRes.status, 200);
    const qq = await qqRes.json();
    assert.ok(qq.groups.totalGroups >= 3, 'should track joined/active groups across DB + calls: ' + qq.groups.totalGroups);
    const g888001 = qq.groups.list.find(g => g.groupId === '888001');
    assert.ok(g888001 && g888001.calls24h >= 3, 'group 888001 must have >=3 persisted 24h calls');
    assert.ok(qq.commands.total24h >= 4 && qq.commands.list.length >= 2, 'command breakdown must persist to D1');
    assert.ok(qq.renders.totalOut7d >= 4 && qq.renders.browser7d >= 4 && qq.renders.avgMs > 0, 'render count & avgMs must NOT be 0: ' + JSON.stringify(qq.renders));

    const cfRes = await fetch(server.url + '/api/admin/console/cloudflare', { headers: adminHdr });
    assert.equal(cfRes.status, 200);
    const cf = await cfRes.json();
    assert.equal(cf.r2Catalog?.source, 'r2');
    assert.equal(cf.r2Catalog?.revision, 'v223testrev001');
    console.log('3. Admin Traffic/QQ/CF Persistent Analytics API PASS:', {
      asset1h: tr.categories.h1.asset,
      groups: qq.groups.totalGroups,
      cmds24h: qq.commands.total24h,
      renders7d: qq.renders.totalOut7d,
      avgRenderMs: qq.renders.avgMs
    });
  }

  // 4. Playwright Desktop & Mobile Visual + Functional Verification
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    // 4A. Mobile 390x844 in AIR theme: Filter Panel Scheme A + #closeFilters contrast + #detailDialog bottom sheet
    const mobCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    await mobCtx.addCookies([{ name: 'chuni_session', value: sessTok, url: server.url }]);
    const mob = await mobCtx.newPage();
    mob.on('pageerror', e => console.error('MOB PAGEERROR:', e.message));
    await mob.addInitScript(() => {
      localStorage.setItem('chuni-theme', JSON.stringify('air'));
      localStorage.setItem('chuni-ui-style', JSON.stringify('classic'));
    });
    await mob.goto(server.url + '/', { waitUntil: 'domcontentloaded' });
    await mob.waitForFunction(() => !document.body.classList.contains('app-loading') && typeof goto === 'function' && typeof rows !== 'undefined' && rows.length > 100, undefined, { timeout: 20000 });
    await mob.evaluate(() => goto('records'));
    await mob.waitForSelector('#cards .scorecard', { timeout: 10000 });
    await mob.click('#mobileFilterBtn');
    await mob.waitForSelector('#filterPanel.filterpanel223', { state: 'visible' });
    await mob.waitForTimeout(250);

    const mobFilterCheck = await mob.evaluate(() => {
      const panel = document.querySelector('#filterPanel');
      const closeBtn = document.querySelector('#closeFilters');
      const folds = [...document.querySelectorAll('#filterPanel details.filter-fold223')];
      const cs = getComputedStyle(closeBtn);
      const playBox = document.querySelector('.filter-play-quick223')?.getBoundingClientRect();
      const delGrp = document.querySelector('#deletedFilterGroup108');
      const delBox = delGrp && !delGrp.hidden ? delGrp.getBoundingClientRect() : null;
      return {
        panelH: Math.round(panel.getBoundingClientRect().height),
        foldCount: folds.length,
        allCollapsed: folds.every(f => !f.open),
        closeColor: cs.color,
        samePlayDelRow: delBox ? Math.abs(playBox.y - delBox.y) <= 4 : true,
        delRadioCount: document.querySelectorAll('input[name="deletedFilterMode223"]').length,
        overflowX: document.documentElement.scrollWidth > window.innerWidth + 1
      };
    });
    assert.equal(mobFilterCheck.foldCount, 4, 'must have 4 collapsible filter folds');
    assert.equal(mobFilterCheck.allCollapsed, true, 'all 4 folds must start collapsed');
    assert.equal(mobFilterCheck.closeColor, 'rgb(255, 255, 255)', '#closeFilters must have pure white high-contrast text in AIR theme');
    assert.equal(mobFilterCheck.samePlayDelRow, true, 'play status and deleted songs must share the same horizontal row');
    assert.equal(mobFilterCheck.delRadioCount, 3, 'deleted songs must have 3-state exclude/include/only segmented switch');
    assert.equal(mobFilterCheck.overflowX, false, 'mobile filter panel must have zero horizontal overflow');
    await snap(mob, '01_filter_mobile_390_air_collapsed.png');

    // Expand Extra fold -> verify OP % and OP Inversion sit side-by-side on the exact same row
    await mob.click('#foldExtra223 > summary');
    await mob.waitForTimeout(220);
    const extraRowCheck = await mob.evaluate(() => {
      const opBox = document.querySelector('#minOp')?.closest('.field')?.getBoundingClientRect();
      const invBox = document.querySelector('#opInversionFilterGroup146')?.getBoundingClientRect();
      return { sameRow: opBox && invBox ? Math.abs(opBox.y - invBox.y) <= 6 : false };
    });
    assert.equal(extraRowCheck.sameRow, true, 'OP % range and OP inversion must share one horizontal row');
    await snap(mob, '02b_filter_mobile_390_extra_expanded.png');
    await mob.click('#foldExtra223 > summary');
    await mob.waitForTimeout(150);

    // Expand Level fold & select 14+ and 15 -> verify live summary badge
    await mob.click('#foldLevel223 > summary');
    await mob.waitForTimeout(280);
    await mob.click('#levelFilters label:has(input[value="14+"])');
    await mob.click('#levelFilters label:has(input[value="15"])');
    await mob.waitForTimeout(150);
    const levelBadge = await mob.textContent('#foldSummaryLevel223');
    assert.ok(levelBadge.includes('14+') && levelBadge.includes('15'), 'level summary badge must update live: ' + levelBadge);
    await snap(mob, '02_filter_mobile_390_air_expanded.png');
    await mob.click('#closeFilters');
    await mob.waitForTimeout(180);

    // Open song detail bottom sheet on mobile 390x844
    await mob.click('#cards .scorecard');
    await mob.waitForSelector('#detailDialog.detail-dialog223[open] .dt223-shell', { timeout: 8000 });
    await mob.waitForTimeout(400);
    const mobDetailCheck = await mob.evaluate(() => {
      const dlg = document.querySelector('#detailDialog');
      const r = dlg.getBoundingClientRect();
      return {
        x: Math.round(r.x),
        width: Math.round(r.width),
        height: Math.round(r.height),
        tabs: dlg.querySelectorAll('.dt223-tab').length,
        rankTiles: dlg.querySelectorAll('.dt223-rank-tile').length,
        legacyBars: dlg.querySelectorAll('.dt223-tgt-bar').length
      };
    });
    assert.equal(mobDetailCheck.x, 0, 'mobile detail sheet must be flush left (x=0)');
    assert.ok(mobDetailCheck.width >= 388 && mobDetailCheck.height >= 700, 'mobile detail dialog must be edge-to-edge full width: ' + JSON.stringify(mobDetailCheck));
    assert.ok(mobDetailCheck.tabs >= 3);
    assert.equal(mobDetailCheck.rankTiles, 4, 'must render 4-column arcade rank badge strip');
    assert.equal(mobDetailCheck.legacyBars, 0, 'useless target progress bars must be removed');
    await snap(mob, '07_detail_mobile_390_sheet.png');
    await mobCtx.close();

    // 4B. Desktop 1440x900: #detailDialog 4-Tab switching + Unified 22-Edition Constant Track
    const deskCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await deskCtx.addCookies([{ name: 'chuni_session', value: sessTok, url: server.url }]);
    const page = await deskCtx.newPage();
    page.on('pageerror', e => console.error('DESK PAGEERROR:', e.message));
    await page.addInitScript(() => {
      localStorage.setItem('chuni-theme', JSON.stringify('xverse'));
      localStorage.setItem('chuni-ui-style', JSON.stringify('classic'));
    });
    await page.goto(server.url + '/', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => !document.body.classList.contains('app-loading') && typeof goto === 'function' && typeof rows !== 'undefined' && rows.length > 100, undefined, { timeout: 20000 });
    await page.evaluate(() => goto('records'));
    await page.waitForSelector('#cards .scorecard', { timeout: 10000 });
    await page.fill('#searchInput', 'World Vanquisher');
    await page.waitForTimeout(350);
    await page.click('#cards .scorecard');
    await page.waitForSelector('#detailDialog.detail-dialog223[open] .dt223-rank-grid', { timeout: 8000 });
    await page.waitForTimeout(400);
    await snap(page, '03_detail_desktop_1440_score.png');

    // Switch to Tab 2: 谱面与物量
    await page.click('#dt223Tab_chart');
    await page.waitForTimeout(200);
    const hasNoteBar = await page.locator('#dt223Panel_chart .dt223-note-bar, #dt223Panel_chart .dt223-total-notes').count();
    assert.ok(hasNoteBar > 0, 'chart tab must render note visualization/specs');
    await snap(page, '04_detail_desktop_1440_chart.png');

    // Switch to Tab 3: 定数变迁 (Unified All-22-Edition Bar!)
    await page.click('#dt223Tab_history');
    await page.waitForSelector('#constantHistory143 svg.ch143-svg-all', { timeout: 8000 });
    await page.waitForTimeout(350);
    const ch22Check = await page.evaluate(() => {
      const sec = document.querySelector('#constantHistory143');
      return {
        svgCount: sec.querySelectorAll('svg').length,
        medalCount: sec.querySelectorAll('.ch143-ver-medal').length,
        hasOldTabs: sec.querySelectorAll('.ch216-tabs').length,
        hasEraDivider: sec.querySelectorAll('.ch223-era-divider').length,
        hasShiftLine: sec.querySelectorAll('.ch223-line-shift').length
      };
    });
    assert.equal(ch22Check.svgCount, 1, 'must render ONE unified SVG');
    assert.equal(ch22Check.medalCount, 22, 'must show all 22 editions in one track');
    assert.equal(ch22Check.hasOldTabs, 0, 'must NOT render old 3-era tabs');
    assert.equal(ch22Check.hasEraDivider, 1, 'must show vertical dashed era divider');
    assert.equal(ch22Check.hasShiftLine, 1, 'must show dashed cross-era shift connector');
    await snap(page, '05_detail_desktop_1440_history_unified22.png');

    // Switch to Tab 4: 情报与称号
    await page.click('#dt223Tab_intel');
    await page.waitForSelector('#detailSongIntel158', { timeout: 8000 });
    await page.waitForTimeout(350);
    const intelCheck = await page.evaluate(() => ({
      intelInsidePanel: Boolean(document.querySelector('#dt223Panel_intel #detailSongIntel158')),
      // Artist, version and genre are in the hero; BPM and designer in the chart tab: the intel tab must not repeat them.
      repeatedFacts: [...document.querySelectorAll('#dt223Panel_intel .dt223-kv dt')].map(dt => dt.textContent.trim()),
      chartFacts: [...document.querySelectorAll('#dt223Panel_chart .dt223-kv dt')].map(dt => dt.textContent.trim()),
      heroText: document.querySelector('#detailDialog .dt223-hero-meta')?.textContent || '',
      footerIds: [...document.querySelectorAll('#detailDialog .dt223-footer > .btn')].map(b => b.id)
    }));
    assert.ok(intelCheck.intelInsidePanel, 'intel tab must host #detailSongIntel158');
    assert.deepEqual(intelCheck.repeatedFacts, [], 'intel tab must not repeat hero / chart facts');
    assert.ok(intelCheck.chartFacts.includes('BPM') && intelCheck.chartFacts.includes('谱师'), 'chart tab must list BPM and designer: ' + JSON.stringify(intelCheck.chartFacts));
    assert.ok(intelCheck.heroText.includes('World Vanquisher'), 'hero must carry the song facts');
    assert.ok(['detailViewChartBtn151', 'detailTodoBtn105', 'detailToCalcBtn', 'detailToLbBtn107'].every(id => intelCheck.footerIds.includes(id)), 'action bar must stay visible on every tab: ' + JSON.stringify(intelCheck.footerIds));
    await snap(page, '06_detail_desktop_1440_intel.png');

    // 4C. Admin Console Visual Verification (Traffic Legend + QQ Bot Group/Render Analytics + Cloudflare R2 Reload)
    const adminCookie = createHash('sha256').update(ADMIN_TOKEN).digest('hex');
    await deskCtx.addCookies([{ name: 'chuni_admin', value: adminCookie, url: server.url }]);
    await page.goto(server.url + '/admin#traffic', { waitUntil: 'networkidle' });
    await page.waitForSelector('.ops-cat-strip223', { timeout: 8000 });
    const trafficUi = await page.evaluate(() => ({
      hasAssetLegend: document.body.innerText.includes('静态资源 / 曲绘'),
      hasToggleBtn: Boolean(document.querySelector('[data-traffic-assets]')),
      catChips: document.querySelectorAll('.ops-cat-chip223').length
    }));
    assert.equal(trafficUi.hasAssetLegend, true, 'Traffic chart must label 静态资源 / 曲绘 in legend');
    assert.equal(trafficUi.hasToggleBtn, true);
    assert.equal(trafficUi.catChips, 4);
    await snap(page, '08_admin_traffic_1440.png');

    await page.click('nav button[data-view="qqbot"]');
    await page.waitForSelector('.ops-stack222', { timeout: 8000 });
    await page.waitForTimeout(300);
    const qqUi = await page.evaluate(() => ({
      text: document.body.innerText
    }));
    assert.ok(qqUi.text.includes('群聊调用次数与频率统计') && qqUi.text.includes('群 888001'), 'QQ bot admin must show per-group stats & frequency');
    assert.ok(qqUi.text.includes('全量指令调用统计与分布'), 'QQ bot admin must show full command distribution');
    assert.ok(qqUi.text.includes('长图渲染与耗时明细'), 'QQ bot admin must show render kind breakdown');
    await snap(page, '09_admin_qqbot_analytics_1440.png');

    await page.click('nav button[data-view="cloudflare"]');
    await page.waitForSelector('[data-r2-catalog-reload]', { timeout: 8000 });
    await page.waitForTimeout(250);
    const cfUi = await page.evaluate(() => document.body.innerText.includes('v223testrev001'));
    assert.equal(cfUi, true, 'Cloudflare panel must show active R2 catalog revision');
    await snap(page, '10_admin_cloudflare_r2_1440.png');

    await deskCtx.close();
    console.log('4. Playwright Visual & Functional Verification PASS (10 screenshots captured).');
  } finally {
    await browser.close();
  }
} finally {
  await server.close();
}
console.log('PASS v223-r2-cg-ui-admin: All 6 v223 user deliverables verified end-to-end!');
