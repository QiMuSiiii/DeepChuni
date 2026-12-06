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
  PASSWORD_PEPPER: 'test-pepper-v188',
  PUBLIC_ORIGIN: 'https://deepchuni.xyz',
  QQ_BOT_APP_ID: '1905976861',
  QQ_BOT_SECRET: 'test-secret-v188'
};

// 1. Unit & QQ Bot Command Verification inside worker VM
{
  const src = fs.readFileSync('worker/index.js', 'utf8')
    .replace(/\bexport\s+default\b/, 'const __default =')
    .replace(/\bexport\s+async\s+function\b/g, 'async function')
    .replace(/\bexport\s+function\b/g, 'function')
    .replace(/\bexport\s+class\b/g, 'class');
  const sb = vm.createContext({
    console, URL, URLSearchParams, Request, Response, Headers, TextEncoder, TextDecoder,
    Blob, FormData, AbortController, AbortSignal, crypto, fetch, setTimeout, clearTimeout,
    atob, btoa, structuredClone, CompressionStream, DecompressionStream
  });
  vm.runInContext(src + '\nglobalThis.__v188 = { FITTED_CONSTANTS188, fittedConstantEntry188, fittedConstantValue188, qq132Parse, qq132Command, qq132Identity };', sb);

  const { fittedConstantEntry188, fittedConstantValue188, qq132Parse, qq132Command, qq132Identity } = sb.__v188;

  // Verify 3 editions on benchmark charts
  const endmark = { ...fittedConstantEntry188(103, 3) };
  assert.deepEqual(endmark, { site: 15.21, ext: 15.2, hyb: 15.21, extOnly: false }, 'Endmark MAS 3-edition fitted constants');
  assert.equal(fittedConstantEntry188(103, 2), null, 'Endmark EXP (11.8 < 12) has no fitted constant');
  const meloUlt = { ...fittedConstantEntry188(2999, 4) };
  assert.deepEqual(meloUlt, { site: 15.92, ext: 15.92, hyb: 15.92, extOnly: true }, 'JP-only Melodiniq ULT uses external stats');
  const fdWe = fittedConstantEntry188(8026, 5);
  assert.equal(fdWe.extOnly, false);
  assert.ok(fdWe.hyb >= 15.8 && fdWe.site >= 15.5 && fdWe.ext >= 15.9, 'WE FREEDOM DiVE has 3-edition equivalent fitted constants: ' + JSON.stringify(fdWe));
  assert.equal(fittedConstantValue188(2279, 3, 'site'), 15.91);
  assert.equal(fittedConstantValue188(2279, 3, 'ext'), 15.8);
  assert.equal(fittedConstantValue188(2279, 3, 'hyb'), 15.85);

  // Seed bound QQ player for fitted_b50 & fb 拟合 command tests
  const now = Date.now();
  await DB.prepare('INSERT INTO users(id,username,display_name,password_hash,password_salt,created_at) VALUES(?,?,?,?,?,?)').bind('u188', 'u188', 'Player188', 'h', 's', now).run();
  const demoScores = [
    { id: 103, level_index: 3, score: 1009200, full_combo: 'alljustice' },
    { id: 2279, level_index: 3, score: 1008500, full_combo: '' },
    { id: 1086, level_index: 3, score: 1009500, full_combo: 'alljustice' },
    { id: 464, level_index: 3, score: 1009100, full_combo: 'fullcombo' },
    { id: 2660, level_index: 3, score: 1009800, full_combo: 'alljustice' }
  ];
  await DB.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,synced_at) VALUES(?,?, 'lxns','personal',?,'{}',?,?)")
    .bind('s188', 'u188', '888000000000188', JSON.stringify({ player: { name: 'Player188', rating: 17.20 }, scores: demoScores }), now).run();
  const qqIdHash = await qq132Identity({ group: true, recipient: 'G188', sender: 'S188' });
  await DB.prepare('INSERT INTO qq_bot_links132(qq_id,user_id,linked_at) VALUES(?,?,?)').bind(qqIdHash, 'u188', now).run();

  const runCmd = async (text, withBrowser = true) => {
    const parsed = qq132Parse(text);
    assert.ok(parsed, 'parsed command: ' + text);
    return qq132Command({ ...env, ...(withBrowser ? { BROWSER: {} } : {}) }, { group: true, recipient: 'G188', sender: 'S188' }, parsed);
  };

  const rHyb = await runCmd('拟合b50');
  assert.equal(rHyb.__qq149Image, true);
  assert.equal(rHyb.spec.kind, 'combo');
  assert.equal(rHyb.spec.sheetCount, 50);
  assert.ok(rHyb.spec.command.includes('拟合混合') && rHyb.spec.command.includes('b50'), '拟合b50 defaults to hybrid: ' + rHyb.spec.command);

  const rSite = await runCmd('nhb50 站内');
  assert.equal(rSite.__qq149Image, true);
  assert.ok(rSite.spec.command.includes('站内') && rSite.spec.command.includes('b50'), 'nhb50 站内 routes site edition: ' + rSite.spec.command);

  const rExtJp = await runCmd('nhb30 日服 站外');
  assert.equal(rExtJp.__qq149Image, true);
  assert.equal(rExtJp.spec.region, 'jp');
  assert.equal(rExtJp.spec.sheetCount, 30);
  assert.ok(rExtJp.spec.command.includes('站外') && rExtJp.spec.command.includes('b30'), 'nhb30 日服 站外 preserves both region & edition: ' + rExtJp.spec.command);

  const rFb = await runCmd('fb 拟合站内40');
  assert.equal(rFb.__qq149Image, true);
  assert.equal(rFb.spec.kind, 'combo');
  assert.equal(rFb.spec.command, '拟合站内40');

  const rOver = await runCmd('拟合b500');
  assert.equal(typeof rOver, 'string');
  assert.ok(rOver.includes('B200'), 'rejects > B200 cleanly');

  // cg 希望泪 returns image spec for song 103!
  const cgRes = await runCmd('cg 希望泪');
  assert.equal(cgRes.__qq149Image, true);
  assert.equal(cgRes.spec.kind, 'song');
  assert.equal(cgRes.spec.songId, 103, 'cg 希望泪 resolves song 103');
}

// 2. Real Chrome Browser Verification: Website #detailDialog + Custom Fitted B50 + QQ Bot /qq-bot/render (original cg & fitted B50!)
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
const outDir = 'C:/Users/Cheems/AppData/Local/Temp/opencode/v188-verify';
fs.mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 } });
  const page = await ctx.newPage();
  const pageErrors = [];
  page.on('pageerror', e => pageErrors.push(e.message));

  await page.goto(origin + '/?ui=classic', { waitUntil: 'networkidle' });
  // Load theory demo so we have full scores on all charts!
  await page.locator('#guestDemoPreset').selectOption('theory-versex');
  await page.waitForFunction(() => current?.demoId === 'theory-versex' && Array.isArray(rows) && rows.length > 1000, null, { timeout: 20000 });

  // 2a. Verify 【查看歌曲】 (#detailDialog) fitted constants strip on Endmark (103:3) & EXP < 12 (103:2)
  await page.evaluate(() => {
    const r = rows.find(x => x.id === 103 && x.level_index === 3);
    if (r) detail(r);
  });
  await page.waitForSelector('#detailDialog[open] .detail-fitted-strip188');
  const detailCheck = await page.evaluate(() => {
    const dlg = document.querySelector('#detailDialog');
    const strip = dlg.querySelector('.detail-fitted-strip188');
    return {
      text: strip?.textContent?.replace(/\s+/g, ' ').trim() || '',
      overflow: Math.max(0, dlg.scrollWidth - dlg.clientWidth)
    };
  });
  assert.ok(detailCheck.text.includes('混合 15.21') && detailCheck.text.includes('+0.21') && detailCheck.text.includes('站内 15.21') && detailCheck.text.includes('站外 15.20'), 'detail modal shows 3-edition fitted strip: ' + detailCheck.text);
  assert.ok(detailCheck.overflow <= 1, 'detail modal zero overflow');
  await page.locator('#detailDialog').screenshot({ path: path.join(outDir, '01-detail-endmark-light.png') });

  // Switch to EXP 11.8 inside detail dialog -> strip disappears cleanly
  await page.evaluate(() => {
    const r = rows.find(x => x.id === 103 && x.level_index === 2);
    if (r) detail(r);
  });
  const expStripGone = await page.evaluate(() => !document.querySelector('#detailBody .detail-fitted-strip188'));
  assert.equal(expStripGone, true, 'EXP < 12 omits fitted constant strip');
  await page.evaluate(() => document.querySelector('#detailDialog')?.close());

  // 2b. Verify Website 自定义分表 -> 拟合 B50 (混合 / 站内 / 站外)
  await page.locator('[data-tab="records"]').click();
  await page.waitForFunction(() => document.body.dataset.view === 'records');
  await page.locator('[data-record-view="b50"]').click();
  await page.waitForSelector('#comboQueryPanel107');
  await page.click('#comboToggleBtn107');
  await page.waitForSelector('[data-combo-preset="fit_hyb"]');

  await page.click('[data-combo-preset="fit_hyb"]');
  await page.waitForFunction(() => (document.querySelector('#viewNote')?.textContent || '').includes('拟合 B50 (混合)'));
  const fitHybState = await page.evaluate(() => {
    const cards = [...document.querySelectorAll('#cards .scorecard')];
    const first = cards[0];
    return {
      count: cards.length,
      summary: document.querySelector('#viewNote')?.textContent?.trim() || '',
      firstTitle: first?.querySelector('.songtitle')?.textContent || '',
      firstConst: first?.querySelector('.chart-constant')?.textContent || '',
      firstDelta: first?.querySelector('.chart-constant-delta188')?.textContent || '',
      firstBottom: first?.querySelector('.cardbottom > span')?.textContent || ''
    };
  });
  assert.equal(fitHybState.count, 50, 'Fitted B50 renders 50 cards');
  assert.match(fitHybState.firstConst, /^\d{2}\.\d{2}$/, 'Fitted B50 card displays 2-decimal fitted constant: ' + fitHybState.firstConst);
  assert.ok(fitHybState.firstBottom.includes('拟合 RT'), 'Fitted B50 card labels 拟合 RT: ' + fitHybState.firstBottom);
  await page.screenshot({ path: path.join(outDir, '02-web-fitted-b50.png') });

  // Verify clicking a Fitted B50 card shows true official constant (1 decimal) in #detailDialog header!
  await page.locator('#cards .scorecard').first().click();
  await page.waitForSelector('#detailDialog[open] .detail-fitted-strip188');
  const headTextFromFit = await page.evaluate(() => document.querySelector('#detailBody .detail-chart-head91 > p')?.textContent || '');
  assert.ok(!headTextFromFit.includes('定数 ' + fitHybState.firstConst), 'detail header shows official constant, not fitted constant: ' + headTextFromFit);
  await page.evaluate(() => document.querySelector('#detailDialog')?.close());

  // Switch to 站内 & 站外 editions and verify summary updates!
  await page.click('[data-combo-preset="fit_site"]');
  await page.waitForFunction(() => (document.querySelector('#viewNote')?.textContent || '').includes('拟合 B50 (站内)'));
  const siteSummary = await page.evaluate(() => document.querySelector('#viewNote')?.textContent?.trim() || '');
  await page.click('[data-combo-preset="fit_ext"]');
  await page.waitForFunction(() => (document.querySelector('#viewNote')?.textContent || '').includes('拟合 B50 (站外)'));
  const extSummary = await page.evaluate(() => document.querySelector('#viewNote')?.textContent?.trim() || '');
  assert.ok(siteSummary.includes('拟合 B50 (站内)') && extSummary.includes('拟合 B50 (站外)'));
  assert.notEqual(siteSummary, extSummary, 'Site & External Fitted B50 produce distinct ratings');

  // 2c. Render REAL QQ Bot original-style cg card (Endmark 103) via qq152BrowserSongOverview!
  const cgImg = await page.evaluate(async () => {
    const cnCat = await fetchQueryCatalog('cn', 24527);
    const jpCat = await fetchQueryCatalog('jp', 25000);
    const song = cnCat.songs.find(s => s.id === 103);
    const jpSong = jpCat.songs.find(s => s.id === 103);
    const recentConstants = {};
    for (let d = 0; d <= 4; d++) {
      const cCn = song.difficulties.find(x => x.difficulty === d)?.level_value ?? null;
      const cJp = jpSong.difficulties.find(x => x.difficulty === d)?.level_value ?? null;
      recentConstants[d] = [cCn, cCn, cJp];
    }
    const card = await qq152BrowserSongOverview({
      spec: { kind: 'song', theme: 'mate' },
      songInfo: { song, versionTitle: 'CHUNITHM NEW', releaseDate: '2022-09-08', recentConstants }
    }, 'cn', 24527, 'mate');
    return { width: card.canvas.width, height: card.canvas.height, dataUrl: card.canvas.toDataURL('image/png') };
  });
  assert.equal(cgImg.width, 1280);
  fs.writeFileSync(path.join(outDir, '03-qq-cg-original-style-endmark.png'), Buffer.from(cgImg.dataUrl.split(',')[1], 'base64'));

  // 2d. Render REAL QQ Bot Fitted B50 PNG via DeepChuni107 + shareExportRender!
  const b50Img = await page.evaluate(async () => {
    window.DeepChuni107.parseComboCommand('拟合混合 b50');
    const model = shareExportModel('b50', true, { region: 'cn', version: 24527, theme: 'xvx', independent: true, ignoreCombo: false });
    model.qqImage = true;
    const canvas = await shareExportRender(model);
    return {
      label: model.label,
      fittedMode: model.fittedMode,
      selectedCount: model.selectedCount,
      mean: model.selectedMean,
      dataUrl: canvas.toDataURL('image/png')
    };
  });
  assert.equal(b50Img.selectedCount, 50);
  assert.equal(b50Img.fittedMode, 'hyb');
  assert.ok(b50Img.label.includes('拟合 B50 (混合)'), 'Exported PNG model label: ' + b50Img.label);
  fs.writeFileSync(path.join(outDir, '04-qq-fitted-b50-poster.png'), Buffer.from(b50Img.dataUrl.split(',')[1], 'base64'));

  assert.equal(pageErrors.length, 0, 'Zero page errors: ' + pageErrors.join('; '));
  console.log('PASS v188-fitted-constants-b50-cg: 3-edition fitted constants, #detailDialog strip, custom Fitted B50 (web + PNG), and original-style QQ cg card verified!');
} finally {
  await browser.close();
  server.close();
}
