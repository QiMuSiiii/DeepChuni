import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { previewServer } from './preview-server.mjs';
import worker from '../worker/index.js';
import { adminConsole } from '../deploy/cloudflare/admin-console.mjs';

const radarSource = await fs.readFile('src/features105.js', 'utf8');
const renderOptions = vm.runInNewContext(
  radarSource.slice(radarSource.indexOf('function radarLevelOptions106('), radarSource.indexOf('async function renderGapRadarPanel105(')) +
  '\nradarLevelOptions106',
  {esc:String}
);
const mixedLevels = renderOptions([
  {level_index:3,level:'14'}, {level_index:4,level:'14+'},
  {level_index:3,level:'14+'}, {level_index:5,level:'止☆1'}, {level_index:5,level:'狂☆5'}
]);
assert.deepEqual(Array.from(mixedLevels.matchAll(/<option value="([^"]+)"/g), match => match[1]), ['all','14+','14']);

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const server = await previewServer({
  app: {
    fetch(request, env, ctx) {
      const p = new URL(request.url).pathname;
      return p === '/admin' || p.startsWith('/admin/') || p.startsWith('/api/admin/')
        ? adminConsole(request, env, ctx)
        : worker.fetch(request, env, ctx);
    }
  },
  overrides: { ADMIN_TOKEN: 'v106-browser-admin-token' }
});
for (const sql of (await fs.readFile('drizzle/d1-applied/0001_admin_audit.sql', 'utf8')).split(';').filter(s => s.trim())) {
  await server.DB.prepare(sql).run();
}
const browser = await chromium.launch({ channel: 'chrome', headless: true });

try {
  // Seed 3 real eligible users/samples around 16.5..17.5 via JSON imports so Gap Radar unlocks 本站同段位!
  const cnCatRes = await fetch(server.url + '/api/catalog/query?region=cn&constantVersion=24500');
  const cnCat = await cnCatRes.json();
  const seedCharts = cnCat.songs
    .filter(s => s.version < 24000)
    .flatMap(s => s.difficulties.filter(d => d.difficulty === 3 && Number.isFinite(d.level_value) && d.level_value >= 14.8).map(d => ({ id: s.id, level_index: d.difficulty })))
    .slice(0, 30);

  const mkSession = async (name, scoreBase) => {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const reg = await ctx.request.post(server.url + '/api/auth/register', {
      headers: { Origin: server.url },
      data: { username: name, password: 'strong-password-106' }
    });
    assert.equal(reg.status(), 201);
    const imp = await ctx.request.post(server.url + '/api/import/file', {
      headers: { Origin: server.url },
      data: {
        format: 'json',
        region: 'cn',
        name: name.toUpperCase(),
        scores: [
          ...seedCharts.map((c, idx) => ({ id: c.id, level_index: c.level_index, score: scoreBase + (idx % 3) * 100, full_combo: 'alljustice' })),
          { id: 3, level_index: 3, score: 1008500, full_combo: 'alljustice' },
          { id: 6, level_index: 3, score: 940000, full_combo: null }
        ]
      }
    });
    assert.equal(imp.status(), 200);
    return ctx;
  };

  const ctx1 = await mkSession('radar106_u1', 1008500);
  const ctx2 = await mkSession('radar106_u2', 1008600);
  const ctx3 = await mkSession('radar106_u3', 1008700);
  await ctx2.close();
  await ctx3.close();

  const page = await ctx1.newPage();
  const pageErrors = [];
  const notFoundResponses = [];
  page.on('pageerror', e => pageErrors.push(e.message));
  page.on('response', r => { if (r.status() === 404 && r.url().includes('/api/')) notFoundResponses.push(r.url()); });

  await page.goto(server.url);
  await page.waitForFunction(() => !!siteUser && !!current && !queryBusy);

  // Navigate to Community -> 本站样本 tab
  await page.locator('[data-tab=community]').click();
  await page.waitForSelector('[data-community-mode=local]');
  assert.equal(await page.locator('[data-community-mode=local]').innerText(), '站内统计');
  assert.equal(await page.locator('#sampleConsent').count(), 0, '#sampleConsent must be removed');
  assert.equal(await page.locator('#joinCommunity').count(), 0, '#joinCommunity confirmation button must be removed');
  assert.equal((await page.locator('#communityPage').innerText()).includes('自愿'), false, 'No 自愿 wording on community page');

  await page.locator('[data-community-mode=chunirec]').click();
  await page.waitForSelector('#externalTableWrap tbody tr');
  await page.selectOption('#externalSource108','merged');
  assert.ok((await page.locator('#externalTableWrap tbody tr').count()) >= 20, 'merged external band table populated');

  await page.locator('[data-community-mode=local]').click();
  await page.waitForSelector('#communityResult table');
  assert.equal(await page.locator('#sampleRatingMax').inputValue(), '17.8', 'Default #sampleRatingMax must be 17.8');
  assert.equal(await page.evaluate(()=>communityData.sampleCount),3);
  assert.equal(await page.locator('#communityResult .local-sample-summary').count(),0,'Standalone sample summary is hidden');

  // Test Gap Radar -> 本站同分段 uses rating ±0.05 tiering, zero weak/strong overlap, LV filter + constant_desc (default) / gap_desc / constant_asc sorting
  let radarQueries = [];
  page.on('request', r => { if (r.url().includes('/api/community?')) radarQueries.push(r.url()); });
  await page.locator('[data-community-mode=radar]').click();
  await page.waitForSelector('#gapRadarPanel105 [data-radar-src=local]');
  const radarLevel = page.locator('#radarLevelSel106');
  for (const [width,height] of [[320,568],[375,812],[812,375],[768,1024],[1024,768],[1440,900]]) {
    await page.setViewportSize({width,height});
    const options = await radarLevel.locator('option').evaluateAll(els => els.map(option => option.value));
    assert.ok(options.length > 1 && options.every(level => level === 'all' || /^\d+\+?$/.test(level)));
    const box = await radarLevel.boundingBox();
    assert.ok(box && box.x >= 0 && box.x + box.width <= width + 1, `Radar level fits ${width}×${height}`);
  }
  const localRadarBtn = page.locator('#gapRadarPanel105 [data-radar-src=local]');
  assert.equal(await localRadarBtn.isDisabled(), false, '本站同分段 Gap Radar button must unlock with 3 fitted samples');
  const localRadarLabel = await localRadarBtn.innerText();
  assert.ok(localRadarLabel.includes('本站同分段') && localRadarLabel.includes('3 人'), `Unexpected label: ${localRadarLabel}`);
  assert.equal(await page.locator('#gapRadarPanel105 .radar-band-note106').count(), 0, 'Radar band range note must be hidden from players');
  const localRadarTitle = (await localRadarBtn.getAttribute('title')) || '';
  assert.equal(/～|±\s*0\.05/.test(localRadarTitle), false, `Local radar tooltip must not expose rating range: ${localRadarTitle}`);
  assert.ok(radarQueries.some(u => {
    const p = new URL(u).searchParams;
    const min = Number(p.get('ratingMin')), max = Number(p.get('ratingMax'));
    return Number.isFinite(min) && Number.isFinite(max) && Math.abs((max - min) - 0.10) <= 0.011;
  }), 'Gap Radar must query player rating ±0.05 window');
  assert.equal(await page.locator('#radarSortSel106').inputValue(), 'constant_desc');

  // Verify weak & strong have 0 overlapping charts (by exact chart key id:level_index) on both local and net
  await page.locator('#radarDiffSel105').selectOption('all');
  await page.waitForSelector('#gapRadarPanel105 .v105-row');
  const getRadarKeys = () => page.locator('#gapRadarPanel105 [data-radar-detail]').evaluateAll(els => els.map(e => e.dataset.radarDetail));
  const weakLocalKeys = await getRadarKeys();
  assert.equal(new Set(weakLocalKeys).size, weakLocalKeys.length, 'Local weak list must not contain duplicate charts');
  await page.locator('[data-radar-mode=strong]').click();
  await page.waitForSelector('#gapRadarPanel105 [data-radar-mode=strong].gold');
  const strongLocalKeys = await getRadarKeys();
  assert.equal(new Set(strongLocalKeys).size, strongLocalKeys.length, 'Local strong list must not contain duplicate charts');
  assert.equal(weakLocalKeys.filter(k => strongLocalKeys.includes(k)).length, 0, 'Local weak & strong must not contain duplicate charts');
  await page.locator('[data-radar-src=net]').click();
  await page.waitForSelector('#gapRadarPanel105 [data-radar-src=net].gold');
  const externalLevels = await radarLevel.locator('option').evaluateAll(els => els.map(option => option.value));
  assert.ok(externalLevels.length > 1 && externalLevels.every(level => level === 'all' || /^\d+\+?$/.test(level)));
  assert.ok((await page.locator('#gapRadarPanel105 [data-radar-src=net]').innerText()).includes('外部数据同分段对比'));
  const netListText = await page.locator('#gapRadarPanel105 .radar-list105').innerText();
  assert.ok(/同段中位数|BEST 入选均分|同段均分/.test(netListText), 'chunirec gap radar must include same-band peer data');
  const strongNetKeys = await getRadarKeys();
  assert.equal(new Set(strongNetKeys).size, strongNetKeys.length, 'Chunirec strong list must not contain duplicate charts');
  await page.locator('[data-radar-mode=weak]').click();
  await page.waitForSelector('#gapRadarPanel105 [data-radar-mode=weak].gold');
  const weakNetKeys = await getRadarKeys();
  assert.equal(new Set(weakNetKeys).size, weakNetKeys.length, 'Chunirec weak list must not contain duplicate charts');
  assert.equal(weakNetKeys.filter(k => strongNetKeys.includes(k)).length, 0, 'Chunirec weak & strong must not contain duplicate charts');
  await page.locator('[data-radar-src=local]').click();
  await page.waitForSelector('#gapRadarPanel105 .v105-row');
  await page.waitForFunction(() => document.querySelectorAll('#gapRadarPanel105 .v105-row').length >= 2);
  const parseConstants = () => page.locator('#gapRadarPanel105 .radar-const108').evaluateAll(els =>
    els.map(e => {
      const m = /定数\s*(\d+(?:\.\d+)?)/.exec(e.textContent || '');
      return m ? Number(m[1]) : NaN;
    }).filter(Number.isFinite)
  );
  const descConsts = await parseConstants();
  assert.ok(descConsts.length >= 2);
  for (let i = 1; i < descConsts.length; i++) assert.ok(descConsts[i - 1] >= descConsts[i], 'Default sort must be constant descending');

  await page.locator('#radarSortSel106').selectOption('constant_asc');
  const ascConsts = await parseConstants();
  for (let i = 1; i < ascConsts.length; i++) assert.ok(ascConsts[i - 1] <= ascConsts[i], 'constant_asc must sort ascending');

  await page.locator('#radarSortSel106').selectOption('gap_desc');
  const availLv = await page.locator('#radarLevelSel106 option').evaluateAll(opts => opts.map(o => o.value).filter(v => v !== 'all'));
  assert.ok(availLv.length >= 2, 'LV filter options populated');
  await page.locator('#radarLevelSel106').selectOption(availLv[1]);
  const lvTexts = await page.locator('#gapRadarPanel105 .radar-diff-pill108').allInnerTexts();
  for (const t of lvTexts) assert.ok(t.split(/\s+/).includes(String(availLv[1])), `Expected LV ${availLv[1]} in card row: ${t}`);
  await page.locator('#radarLevelSel106').selectOption('all');
  await page.locator('#radarSortSel106').selectOption('constant_desc');

  // Desktop & Mobile topbar order, high-visibility dot & anti-overlap check
  for (const w of [1440, 390, 320]) {
    await page.setViewportSize({ width: w, height: 844 });
    await page.waitForTimeout(80);
    const barCheck = await page.evaluate((vw) => {
      const ids = ['#notificationBell100', '#siteFeedbackBtn', '#motionBtn', '#siteAccountBtn'];
      const vis = [...document.querySelectorAll('.headright .btn')].filter(b => getComputedStyle(b).display !== 'none').map(b => b.id);
      const rects = ids.map(s => document.querySelector(s).getBoundingClientRect());
      const mascot = document.querySelector('#mascotTopBtn');
      const hrStyle = getComputedStyle(document.querySelector('.headright'));
      const dot = document.querySelector('.social-bell-dot100');
      const prevHidden = dot.hidden;
      dot.hidden = false;
      const dr = dot.getBoundingClientRect();
      dot.hidden = prevHidden;
      const appBtn = document.querySelector('#appearanceBtn');
      return {
        vis,
        strictAscendingLeft: rects.every((r, idx) => idx === 0 || rects[idx - 1].right <= r.left + 1),
        singleRow: Math.max(...rects.map(r => r.top)) - Math.min(...rects.map(r => r.top)) <= 3,
        rightWithinViewport: rects.every(r => r.right <= vw + 1),
        mascotPresent: Boolean(mascot),
        headrightOverflowY: hrStyle.overflowY,
        dotSize: { w: Math.round(dr.width), h: Math.round(dr.height), top: Math.round(dr.top) },
        appBtnDisplay: appBtn ? getComputedStyle(appBtn).display : 'missing',
        pageOverflow: document.documentElement.scrollWidth - window.innerWidth
      };
    }, w);
    assert.deepEqual(barCheck.vis, ['notificationBell100', 'siteFeedbackBtn', 'motionBtn', 'siteAccountBtn'], `Topbar order mismatch at ${w}px`);
    assert.equal(barCheck.strictAscendingLeft, true, `Buttons must be left-to-right without overlap at ${w}px`);
    assert.equal(barCheck.singleRow, true, `Buttons must stay on single row at ${w}px`);
    assert.equal(barCheck.rightWithinViewport, true, `Buttons must fit within ${w}px`);
    assert.equal(barCheck.mascotPresent, false, '#mascotTopBtn removed from topbar');
    assert.equal(barCheck.headrightOverflowY, 'visible', 'Bell dot must not be clipped vertically');
    assert.ok(barCheck.dotSize.w >= 10 && barCheck.dotSize.h >= 10, `Red dot should be prominent (${JSON.stringify(barCheck.dotSize)})`);
    assert.notEqual(barCheck.appBtnDisplay, 'none', `#appearanceBtn must stay reachable at ${w}px (icon-only on phones since v342)`);
    assert.equal(barCheck.pageOverflow, 0, `Horizontal overflow at ${w}px`);
  }

  // Mobile sticky header scroll check: header stays opaque/above scrolled tabs without hit occlusion
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => window.scrollTo(0, 80));
  await page.waitForTimeout(80);
  const stickyCheck = await page.evaluate(() => {
    const h = document.querySelector('body > header');
    const hr = h.getBoundingClientRect();
    const cs = getComputedStyle(h);
    const hitEl = document.elementFromPoint(200, Math.round(hr.top + hr.height / 2));
    return { pos: cs.position, bgImg: cs.backgroundImage, hitInsideHeader: h.contains(hitEl) };
  });
  assert.equal(stickyCheck.pos, 'sticky');
  const bgAlphas=[...stickyCheck.bgImg.matchAll(/rgba\(\s*\d+,\s*\d+,\s*\d+,\s*([\d.]+)\s*\)/g)].map(m=>Number(m[1]));
  const bgOpacity=bgAlphas.length?Math.min(...bgAlphas):(stickyCheck.bgImg.includes('rgb(')?1:0);
  // v203 XVX "crystal" header is deliberately 0.84–0.88; still keep scrolled content from reading through.
  assert.ok(bgOpacity>=0.8, `Mobile sticky header background must stay mostly opaque: ${stickyCheck.bgImg}`);
  assert.equal(stickyCheck.hitInsideHeader, true, 'Sticky header must sit above scrolled content');
  await page.evaluate(() => window.scrollTo(0, 0));

  // Switch back to 本站样本 -> expand management fold & test withdraw + reload + Account Center restore
  await page.locator('[data-community-mode=local]').click();
  await page.locator('#communityParticipateFold>summary').click();
  assert.equal(await page.locator('#leaveCommunity').isVisible(), true);
  assert.equal(await page.locator('#restoreCommunity').isVisible(), false);
  await page.locator('#leaveCommunity').click();
  await page.waitForFunction(() => document.querySelector('#restoreCommunity') && !document.querySelector('#restoreCommunity').hidden);
  assert.ok((await page.locator('#communityResult').innerText()).includes('2 个站内样本'));

  // Reload page & verify withdrawal persisted + Account Center card shows restore button!
  await page.reload();
  await page.waitForFunction(() => !!siteUser && !!current && !queryBusy);
  await page.locator('#siteAccountBtn').click();
  await page.waitForSelector('#sourceHub79 [data-sample-restore106]');
  assert.ok((await page.locator('#sourceHub79 .source105-sample-flag').innerText()).includes('已撤回样本'));
  await page.locator('#sourceHub79 [data-sample-restore106]').click();
  await page.waitForSelector('#sourceHub79 [data-sample-withdraw106]');
  assert.ok((await page.locator('#sourceHub79 .source105-sample-flag').innerText()).includes('已纳入站内统计'));

  // Mobile overflow check at 390x844
  await page.locator('#siteAccountDialog .close').click();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator('[data-tab=community]').click();
  await page.locator('[data-community-mode=local]').click();
  await page.locator('#communityParticipateFold>summary').click();
  const mobileOverflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  assert.equal(mobileOverflow, 0, 'Mobile community withdraw fold must have 0 overflow');

  // Mobile Safari empty #rankFilter regression test: score editor save / renderBase must never crash
  await page.evaluate(() => {
    const rf = document.querySelector('#rankFilter');
    if (rf) rf.value = '';
    tab = 'all';
    if (typeof renderBase === 'function') renderBase();
  });
  assert.equal(await page.evaluate(() => document.querySelector('#rankFilter')?.value), '0');

  // Admin Console browser checks: unjoinable/withdrawn sample split, wish count excludes announcement, likers shown per post
  const emptyCtx = await browser.newContext();
  await emptyCtx.request.post(server.url + '/api/auth/register', {
    headers: { Origin: server.url },
    data: { username: 'radar106_unjoinable', password: 'strong-password-106' }
  });
  await emptyCtx.close();

  const fbPostRes = await ctx1.request.post(server.url + '/api/feedback', {
    headers: { Origin: server.url },
    data: { content: '浏览器心愿106', is_public: true, is_anonymous: true }
  });
  const fbId106 = (await fbPostRes.json()).id;
  await ctx1.request.put(`${server.url}/api/feedbacks/${fbId106}/like`, { headers: { Origin: server.url }, data: { liked: true } });

  const admCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const u1Row = await server.DB.prepare('SELECT id, username FROM users WHERE username = ?').bind('radar106_u1').first();
  server.env.ADMIN_USER_ID = u1Row.id;
  server.env.ADMIN_USERNAME = u1Row.username;
  await admCtx.addCookies([{ name: 'chuni_admin', value: createHash('sha256').update(server.env.ADMIN_TOKEN).digest('hex'), url: server.url }]);
  const annRes = await admCtx.request.post(server.url + '/api/admin/console/social/announcements', {
    headers: { Origin: server.url },
    data: { title: '公告106', content: '不应计入心愿计数', published: true }
  });
  assert.equal(annRes.status(), 201);
  const admPage = await admCtx.newPage();
  admPage.on('pageerror', e => pageErrors.push(e.message));
  await admPage.goto(server.url + '/admin');
  await admPage.waitForSelector('.stats-grid');
  const overviewStats = await admPage.locator('.stats-grid .stat').evaluateAll(els => Object.fromEntries(els.map(e => [e.querySelector('span').textContent.trim(), e.querySelector('b').textContent.trim()])));
  assert.equal(overviewStats['无法加入样本'], '1');
  assert.equal(overviewStats['已撤回样本'], '0');
  assert.equal(overviewStats['心愿留言'], '1');
  assert.equal(overviewStats['站内公告'], '1');

  await admPage.locator('nav [data-view=samples]').click();
  await admPage.waitForSelector('[data-sample-tab=unjoinable]');
  await admPage.locator('[data-sample-tab=unjoinable]').click();
  await admPage.waitForSelector('[data-sample-tab=unjoinable].active');
  await admPage.waitForSelector('#content table tbody tr');
  assert.ok((await admPage.locator('#content').innerText()).includes('radar106_unjoinable'));

  await admPage.locator('nav [data-view=feedback]').click();
  await admPage.waitForSelector('.social-admin-likers106');
  assert.ok((await admPage.locator('.social-admin-likers106').first().innerText()).includes('radar106_u1'));
  await admCtx.close();

  assert.deepEqual(notFoundResponses, [], 'Gap Radar must not trigger 404 on /api/community/local');
  assert.deepEqual(pageErrors, [], 'Browser must have 0 page errors');
  console.log('PASS v106_samples-browser: rating ±0.05 radar, zero weak/strong overlap, topbar order & occlusion, admin sample split, wish count excl announcements & post likers.');
  await ctx1.close();
} finally {
  await browser.close();
  await server.close();
}
