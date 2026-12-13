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
  PASSWORD_PEPPER: 'test-pepper-v204',
  PUBLIC_ORIGIN: 'https://deepchuni.xyz',
  QQ_BOT_APP_ID: '1905976861',
  QQ_BOT_SECRET: 'test-secret-v204',
  BROWSER: {}
};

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
const outDir = '.work/test-artifacts/v204-verify';
fs.mkdirSync(outDir, { recursive: true });

function parseRgb(str) {
  const m = String(str || '').match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/i);
  if (!m) return null;
  return { r: Number(m[1]), g: Number(m[2]), b: Number(m[3]), a: m[4] === undefined ? 1 : Number(m[4]) };
}
function luminance(c) {
  return (0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b) / 255;
}

const browser = await chromium.launch({ headless: true });
try {
  const errors = [];

  // =========================================================================
  // 1. DESKTOP 1440px: X-VERSE style (name X-VERSE-X, translucent cards, 'X' watermark)
  // =========================================================================
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on('pageerror', e => errors.push('desktop: ' + String(e)));
  await page.goto(baseUrl + '/', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#profilePage .player-home', { timeout: 15000 });
  await page.waitForTimeout(350);

  // Verify X-VERSE scene, badge label 'X-VERSE-X', translucent cards, 'X' watermark on OP & Categories
  await page.click('nav.tabs .tab[data-tab="op"]');
  await page.waitForSelector('#categoryExplorer .composite-folder', { timeout: 10000 });
  await page.waitForTimeout(300);
  const xvxCheck = await page.evaluate(() => {
    const sceneBg = getComputedStyle(document.querySelector('.xvx-scene')).backgroundImage;
    const h1After = getComputedStyle(document.querySelector('.workspace-heading h1'), '::after').content;
    const folderAfter = getComputedStyle(document.querySelector('#categoryExplorer .composite-folder'), '::after');
    const opAfter = getComputedStyle(document.querySelector('#achievementConsole .op-main'), '::after');
    return {
      sceneBg,
      h1After,
      folderWatermark: folderAfter.content,
      folderWatermarkColor: folderAfter.color,
      opWatermark: opAfter.content,
      overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth
    };
  });
  assert.ok(xvxCheck.sceneBg.includes('art-xvx-pc'), 'XVX desktop uses authentic official X-VERSE-X backdrop');
  assert.ok(xvxCheck.h1After.includes('X-VERSE-X'), 'Theme badge still reads X-VERSE-X: ' + xvxCheck.h1After);
  assert.ok(xvxCheck.folderWatermark.includes('X'), 'Category folder has X watermark: ' + xvxCheck.folderWatermark);
  assert.ok(xvxCheck.opWatermark.includes('X'), 'OP console has X watermark: ' + xvxCheck.opWatermark);
  assert.equal(xvxCheck.overflow, false, 'Desktop XVX 0 overflow');
  await page.screenshot({ path: path.join(outDir, '01_xvx_desktop_categories.png') });

  await page.click('nav.tabs .tab[data-tab="profile"]');
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(outDir, '01b_xvx_desktop_home.png') });

  // =========================================================================
  // 2. DESKTOP: Fitted B50 4-Tier Badges & Simplified B50 Export Dialog & PNG
  // =========================================================================
  await page.click('nav.tabs .tab[data-tab="records"]');
  await page.waitForSelector('#recordsTools', { timeout: 10000 });
  await page.click('#recordsTools [data-records-view="b50"], #recordsTools button:has-text("B50")');
  await page.waitForTimeout(400);
  // Expand custom combo panel & select 拟合定数 · 混合统计
  await page.waitForSelector('#comboToggleBtn107', { timeout: 10000 });
  if ((await page.getAttribute('#comboToggleBtn107', 'aria-expanded')) !== 'true') {
    await page.click('#comboToggleBtn107');
    await page.waitForTimeout(250);
  }
  await page.selectOption('#comboFitted188', 'hyb');
  await page.waitForTimeout(500);
  const fittedCheck = await page.evaluate(() => {
    const panel = document.querySelector('.fitted-quality-panel189');
    const chips = [...document.querySelectorAll('.fitted-quality-panel189 .fq-chip189')].map(el => el.textContent.trim());
    const deltas = [...document.querySelectorAll('.chart-constant-delta188')].map(el => ({
      text: el.textContent.trim(),
      cls: el.className,
      bg: getComputedStyle(el).backgroundColor,
      color: getComputedStyle(el).color
    }));
    return { hasPanel: Boolean(panel), chips, deltaCount: deltas.length, sampleDeltas: deltas.slice(0, 8) };
  });
  console.log('Fitted B50 web check:', JSON.stringify(fittedCheck));
  assert.ok(fittedCheck.hasPanel, 'Fitted B50 quality panel rendered');
  assert.ok(fittedCheck.chips.some(c => c.includes('干货')), 'Summary has 干货');
  assert.ok(fittedCheck.chips.some(c => c.includes('偏硬')), 'Summary has 偏硬');
  assert.ok(fittedCheck.chips.some(c => c.includes('偏水')), 'Summary has 偏水');
  assert.ok(fittedCheck.chips.some(c => c.includes('水分')), 'Summary has 水分');
  await page.screenshot({ path: path.join(outDir, '04_fitted_b50_web_4tier.png') });

  // Open B50 Export Dialog -> check Requirement 4 (NO #shareExportLayout199, NO #shareExportHideCode)
  await page.click('#exportScoreSheet87');
  await page.waitForSelector('#shareExportDialog[open]', { timeout: 10000 });
  await page.waitForSelector('#shareExportPreview img', { timeout: 25000 });
  await page.waitForTimeout(300);
  const b50Dlg = await page.evaluate(() => {
    const dlg = document.querySelector('#shareExportDialog');
    const img = dlg.querySelector('#shareExportPreview img');
    const fields = [...dlg.querySelectorAll('.share-export-controls .export-field108 > span')].map(s => s.textContent.trim());
    return {
      hasLayoutSelect: Boolean(dlg.querySelector('#shareExportLayout199')),
      hasHideCode: Boolean(dlg.querySelector('#shareExportHideCode')),
      fields,
      imgW: img?.naturalWidth || 0,
      imgH: img?.naturalHeight || 0,
      imgSrc: img?.src || '',
      status: dlg.querySelector('#shareExportStatus')?.textContent || ''
    };
  });
  console.log('B50 Export Dialog check:', JSON.stringify({ ...b50Dlg, imgSrc: b50Dlg.imgSrc.slice(0, 40) }));
  assert.equal(b50Dlg.hasLayoutSelect, false, '版式模板 dropdown removed');
  assert.equal(b50Dlg.hasHideCode, false, '多余 checkbox removed from B50 dialog');
  assert.deepEqual(b50Dlg.fields, ['曲库', '定数版本', '分表方式'], 'B50 dialog settings strictly 曲库 + 定数版本 + 分表方式 (+ top theme cards)');
  assert.equal(b50Dlg.imgW, 1920, 'B50 PNG strictly 1920px wide');
  await page.screenshot({ path: path.join(outDir, '05_b50_export_dialog.png') });
  // Save raw B50 PNG to inspect 4-tier badges & X-VERSE export backdrop
  const b50DataUrl = await page.evaluate(() => {
    const img = document.querySelector('#shareExportPreview img');
    const c = document.createElement('canvas');
    c.width = img.naturalWidth; c.height = img.naturalHeight;
    c.getContext('2d').drawImage(img, 0, 0);
    return c.toDataURL('image/png');
  });
  fs.writeFileSync(path.join(outDir, '05b_fitted_b50_raw.png'), Buffer.from(b50DataUrl.split(',')[1], 'base64'));
  await page.click('#shareExportDialog button[aria-label="关闭图片导出"]');
  await page.waitForTimeout(200);

  // =========================================================================
  // 3. SCORE LIST EXPORT PNG (Requirements 6 & 7: Official sprites + zero blank gap)
  // =========================================================================
  await page.evaluate(() => { if (typeof openShareExport === 'function') openShareExport('level', { level: '15', theme: 'mate' }); });
  await page.waitForSelector('#shareExportDialog[open]', { timeout: 10000 });
  await page.waitForSelector('#shareExportPreview img', { timeout: 25000 });
  await page.waitForTimeout(300);
  const lvlExport = await page.evaluate(() => {
    const img = document.querySelector('#shareExportPreview img');
    return {
      imgW: img?.naturalWidth || 0,
      imgH: img?.naturalHeight || 0,
      status: document.querySelector('#shareExportStatus')?.textContent || ''
    };
  });
  console.log('Score List Export check:', JSON.stringify(lvlExport));
  assert.ok(lvlExport.imgW > 1000 && lvlExport.imgH > 400, 'Score List PNG rendered');
  const lvlDataUrl = await page.evaluate(() => {
    const img = document.querySelector('#shareExportPreview img');
    const c = document.createElement('canvas');
    c.width = img.naturalWidth; c.height = img.naturalHeight;
    c.getContext('2d').drawImage(img, 0, 0);
    return c.toDataURL('image/png');
  });
  fs.writeFileSync(path.join(outDir, '06_score_list_lv15_raw.png'), Buffer.from(lvlDataUrl.split(',')[1], 'base64'));
  await page.click('#shareExportDialog button[aria-label="关闭图片导出"]');

  // =========================================================================
  // 4. MOBILE 390px: X-VERSE + Dark Themes (ORIGIN, PARADISE LOST, STAR)
  //    Daily Challenge contrast, ORIGIN topbar contrast, To-Do empty state contrast
  // =========================================================================
  const mob = await browser.newPage({ viewport: { width: 390, height: 844 } });
  mob.on('pageerror', e => errors.push('mobile: ' + String(e)));
  await mob.goto(baseUrl + '/', { waitUntil: 'domcontentloaded' });
  await mob.waitForSelector('#profilePage .player-home', { timeout: 15000 });
  await mob.waitForTimeout(350);

  // Mobile XVX (X-VERSE style)
  await mob.screenshot({ path: path.join(outDir, '01c_xvx_mobile_home.png') });

  // Check ORIGIN, PARADISE LOST, STAR on mobile Games page + To-Do dialog empty state
  for (const th of ['origin', 'paradiselost', 'star']) {
    await mob.evaluate(t => {
      localStorage.setItem('chuni-art-theme', t);
      document.cookie = 'chuni_art_theme=' + encodeURIComponent(t) + '; path=/';
    }, th);
    await mob.goto(baseUrl + '/', { waitUntil: 'domcontentloaded' });
    await mob.waitForSelector('nav.tabs .tab[data-tab="games"]', { timeout: 15000 });
    await mob.waitForTimeout(450);
    await mob.click('nav.tabs .tab[data-tab="games"]');
    await mob.waitForSelector('#dailyChallengeStrip197 .daily197-card', { timeout: 15000 });
    await mob.waitForTimeout(350);

    const darkMetrics = await mob.evaluate(() => {
      const strip = document.querySelector('#dailyChallengeStrip197');
      const card = document.querySelector('#dailyChallengeStrip197 .daily197-card');
      const cardTitle = card?.querySelector('b');
      const h1 = document.querySelector('.workspace-heading h1');
      const h1After = getComputedStyle(h1, '::after');
      const headerBg = getComputedStyle(document.querySelector('body > header')).backgroundColor;
      return {
        stripBg: getComputedStyle(strip).backgroundColor,
        stripBgImg: getComputedStyle(strip).backgroundImage,
        cardBg: getComputedStyle(card).backgroundColor,
        cardTitleColor: getComputedStyle(cardTitle).color,
        h1Color: getComputedStyle(h1).color,
        h1AfterContent: h1After.content,
        h1AfterColor: h1After.color,
        h1AfterBg: h1After.backgroundImage || h1After.backgroundColor,
        headerBg,
        overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth
      };
    });
    console.log(`Mobile [${th}] games metrics:`, JSON.stringify(darkMetrics));
    const h1Rgb = parseRgb(darkMetrics.h1Color);
    const titleRgb = parseRgb(darkMetrics.cardTitleColor);
    const badgeRgb = parseRgb(darkMetrics.h1AfterColor);
    assert.ok(h1Rgb && luminance(h1Rgb) > 0.75, `${th}: h1 text must be bright (${darkMetrics.h1Color})`);
    assert.ok(titleRgb && luminance(titleRgb) > 0.75, `${th}: daily card title must be bright (${darkMetrics.cardTitleColor})`);
    assert.ok(badgeRgb && luminance(badgeRgb) > 0.55, `${th}: h1::after theme badge text must be bright (${darkMetrics.h1AfterColor})`);
    assert.ok(!darkMetrics.stripBg.includes('255, 255, 255') && darkMetrics.stripBgImg !== 'none', `${th}: daily strip must have dark gradient bg, not white`);
    assert.equal(darkMetrics.overflow, false, `${th}: mobile 0 overflow`);
    await mob.screenshot({ path: path.join(outDir, `02_mobile_${th}_games.png`) });

    // Open To-Do dialog & verify empty state is dark high-contrast
    await mob.evaluate(() => { window.DeepChuni105?.openTodoQueue?.(); });
    await mob.waitForSelector('#todoQueueDialog105[open]', { timeout: 10000 });
    await mob.waitForTimeout(300);
    const todoMetrics = await mob.evaluate(() => {
      const dlg = document.querySelector('#todoQueueDialog105');
      const em = dlg?.querySelector('.empty');
      if (!em) return null;
      const cs = getComputedStyle(em);
      return { bg: cs.backgroundColor, bgImg: cs.backgroundImage, color: cs.color, border: cs.borderColor };
    });
    console.log(`Mobile [${th}] To-Do .empty metrics:`, JSON.stringify(todoMetrics));
    if (todoMetrics) {
      assert.ok(todoMetrics.bgImg !== 'none' || !todoMetrics.bg.includes('255, 255, 255'), `${th}: #todoDialog .empty must NOT be white`);
      const emRgb = parseRgb(todoMetrics.color);
      assert.ok(emRgb && luminance(emRgb) > 0.65, `${th}: #todoDialog .empty text must be bright (${todoMetrics.color})`);
    }
    if (th === 'paradiselost' || th === 'origin') {
      await mob.screenshot({ path: path.join(outDir, `03_mobile_${th}_todo_empty.png`) });
    }
    await mob.evaluate(() => document.querySelector('dialog[open]')?.close?.());
    await mob.waitForTimeout(150);
  }

  // =========================================================================
  // 5. REQUIREMENT 8 & v205: Legacy/Fish WE Fitted Constants + Origin/Title Fallback + WE in Fitted B50
  // =========================================================================
  const weFitCheck = await page.evaluate(() => {
    const air = typeof fittedConstantEntry188 === 'function' ? fittedConstantEntry188(8087, 5) : null;
    const airOrigin = typeof fittedConstantEntry188 === 'function' ? fittedConstantEntry188(317, 5, { title: 'Air', kanji: '狂' }) : null;
    const gof = typeof fittedConstantEntry188 === 'function' ? fittedConstantEntry188(8196, 5) : null;
    const gofOrigin = typeof fittedConstantEntry188 === 'function' ? fittedConstantEntry188(63, 5, { title: 'Gate of Fate', kanji: '改' }) : null;
    const gofShiku = typeof fittedConstantEntry188 === 'function' ? fittedConstantEntry188(63, 5, { title: 'Gate of Fate', kanji: '敷' }) : null;
    const gofTitleOnly = typeof fittedConstantEntry188 === 'function' ? fittedConstantEntry188(99999, 5, { title: 'Gate of Fate', level: '改☆3' }) : null;
    const honnou = typeof fittedConstantEntry188 === 'function' ? fittedConstantEntry188(8229, 5) : null;
    const honnouOrigin = typeof fittedConstantEntry188 === 'function' ? fittedConstantEntry188(1033, 5, { title: '《本能》 ～ ReCoda', kanji: '半' }) : null;
    const fd = typeof fittedConstantEntry188 === 'function' ? fittedConstantEntry188(8026, 5) : null;
    const totalWe = Object.keys(FITTED_CONSTANTS188?.m || {}).filter(k => k.endsWith(':5')).length;
    const delTentai = typeof fittedConstantEntry188 === 'function' ? fittedConstantEntry188(0, 3) : null;
    const delRedoUlt = typeof fittedConstantEntry188 === 'function' ? fittedConstantEntry188(417, 4) : null;
    const delGodKnows = typeof fittedConstantEntry188 === 'function' ? fittedConstantEntry188(908, 3) : null;
    const delKenshi = typeof fittedConstantEntry188 === 'function' ? fittedConstantEntry188(2391, 3) : null;
    const qWe = typeof fittedB50QualityStats189 === 'function'
      ? fittedB50QualityStats189([
          { level_index: 3, fittedDelta: 0.20, rating: 17.5 },
          { level_index: 5, fittedDelta: null, rating: 17.8 },
          { level_index: 3, deleted: true, fittedDelta: null, rating: 16.5 }
        ], [], 3, 25000)
      : null;
    const souzou = typeof fittedConstantEntry188 === 'function' ? fittedConstantEntry188(2461, 3) : null;
    const inori = typeof fittedConstantEntry188 === 'function' ? fittedConstantEntry188(1086, 3) : null;
    const daat = typeof fittedConstantEntry188 === 'function' ? fittedConstantEntry188(2241, 3) : null;
    const demoWePlayed = (typeof rows !== 'undefined' ? rows : []).filter(r => r.level_index === 5 && r.played && Number.isInteger(r.score)).length;
    const wmSize = parseFloat(getComputedStyle(document.querySelector('#achievementConsole .op-main'), '::after').fontSize);
    return { air, airOrigin, gof, gofOrigin, gofShiku, gofTitleOnly, honnou, honnouOrigin, fd, delTentai, delRedoUlt, delGodKnows, delKenshi, souzou, inori, daat, demoWePlayed, wmSize, totalWe, totalCount: FITTED_CONSTANTS188?.count || 0, qWe };
  });
  console.log('Legacy WE, Deleted & v207 check:', JSON.stringify(weFitCheck));
  assert.ok(weFitCheck.totalWe >= 167, 'At least 167 WE charts in primary map');
  assert.ok(weFitCheck.totalCount >= 2651, 'At least 2,651 total fitted entries incl. 286 deleted charts');
  assert.equal(weFitCheck.souzou?.extOnly, false, '2461:3 《創造》 MUST have site data (extOnly=false)!');
  assert.ok(Math.abs((weFitCheck.souzou?.site ?? NaN) - 15.12) <= 0.05, '2461:3 《創造》 site=15.12');
  assert.equal(weFitCheck.inori?.extOnly, false, '1086:3 祈 MUST have site data (extOnly=false)!');
  assert.equal(weFitCheck.daat?.extOnly, false, "2241:3 DA'AT MUST have site data (extOnly=false)!");
  assert.ok(weFitCheck.demoWePlayed >= 40, 'Demo account has WE play scores: ' + weFitCheck.demoWePlayed);
  assert.ok(weFitCheck.wmSize >= 260, 'X watermark matches monumental M size (>=260px): ' + weFitCheck.wmSize);
  assert.ok(Math.abs((weFitCheck.air?.hyb ?? NaN) - 15.25) <= 0.05, '8087 Air WE = 15.25');
  assert.ok(Math.abs((weFitCheck.airOrigin?.hyb ?? NaN) - 15.25) <= 0.05, 'origin 317 Air WE = 15.25');
  assert.ok(Math.abs((weFitCheck.gof?.hyb ?? NaN) - 15.12) <= 0.05, '8196 Gate of Fate WE = 15.12');
  assert.ok(Math.abs((weFitCheck.gofOrigin?.hyb ?? NaN) - 15.12) <= 0.05, 'origin 63 Gate of Fate [改] = 15.12');
  assert.ok(weFitCheck.gofShiku && weFitCheck.gofShiku.hyb >= 15.3, 'origin 63 Gate of Fate [敷] resolved');
  assert.ok(Math.abs((weFitCheck.gofTitleOnly?.hyb ?? NaN) - 15.12) <= 0.05, 'title-only Gate of Fate [改☆3] resolved');
  assert.ok(Math.abs((weFitCheck.honnou?.hyb ?? NaN) - 15.16) <= 0.05, '8229 本能 WE = 15.16');
  assert.ok(Math.abs((weFitCheck.honnouOrigin?.hyb ?? NaN) - 15.16) <= 0.05, 'origin 1033 本能 WE = 15.16');
  assert.ok(weFitCheck.fd && weFitCheck.fd.hyb > 15.5, 'Active WE 8026 FREEDOM DiVE preserved');
  assert.ok(weFitCheck.delTentai && weFitCheck.delTentai.hyb >= 8.8 && weFitCheck.delTentai.hyb <= 9.5, 'Deleted 0:3 天体観測 D1-fitted: ' + weFitCheck.delTentai?.hyb);
  assert.ok(weFitCheck.delRedoUlt && weFitCheck.delRedoUlt.hyb >= 13.3 && weFitCheck.delRedoUlt.hyb <= 14.0, 'Deleted 417:4 Redo ULT D1-fitted: ' + weFitCheck.delRedoUlt?.hyb);
  assert.ok(weFitCheck.delGodKnows && weFitCheck.delGodKnows.hyb >= 12.1 && weFitCheck.delGodKnows.hyb <= 12.8, 'Deleted 908:3 God knows... D1-fitted: ' + weFitCheck.delGodKnows?.hyb);
  // Frozen in src/fitted-deleted-frozen221.json since v221 (hyb 1478).
  assert.ok(Math.abs((weFitCheck.delKenshi?.hyb ?? NaN) - 14.78) <= 0.05, 'Deleted 2391:3 刃渡り2億センチ D1-fitted (frozen 14.78): ' + weFitCheck.delKenshi?.hyb);
  assert.equal(weFitCheck.qWe?.we, 1, 'WE separated into dedicated 终末 bucket');
  assert.equal(weFitCheck.qWe?.del, 1, 'Deleted song separated into dedicated 删曲 bucket (no dry/water)');
  assert.equal(weFitCheck.qWe?.dry, 1, 'Only non-WE non-deleted regular chart counted in dry');

  assert.equal(errors.length, 0, 'Zero browser page errors: ' + errors.join('; '));
  console.log('PASS v204-visual-theme-export-fixes: ALL v204/v205/v206 requirements verified!');
} finally {
  await browser.close();
  server.close();
}
