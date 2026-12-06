import assert from 'node:assert/strict';
import path from 'node:path';
import { chromium } from 'playwright';
import { previewServer } from './preview-server.mjs';

const outDir = 'C:/Users/Cheems/.gemini/antigravity/brain/5a08d48e-911b-4f08-8e24-89ab9271cb80/v226_verify';
const srv = await previewServer();
try {
  const reg = await fetch(srv.url + '/api/auth/register', {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: srv.url },
    body: JSON.stringify({ username: 'ux226user', password: 'SourceUxTest226!', displayName: 'AOI☆R7KU' })
  });
  const cookie = (reg.headers.get('set-cookie') || '').match(/chuni_session=([^;]+)/)?.[1];
  const me = await (await fetch(srv.url + '/api/session', { headers: { cookie: 'chuni_session=' + cookie } })).json();
  const uid = me.user.id;
  const now = Date.now();
  const seedSrc = (id, prov, mode, name, fc, rating) => {
    const payload = JSON.stringify({
      player: { name, rating, level: 60, friend_code: fc, rating_possession: 'gold', trophy: { id: 10229, name: 'おいでよ！ 高須らいむランド', color: 'ultima' } },
      scores: [{ id: 3, song_name: 'B.B.K.K.B.K.K.', score: 1008500, level_index: 3, full_combo: 'alljustice' }],
      meta: { provider: prov === 'direct' ? 'DeepChuni 直连' : prov === 'fish' ? '水鱼' : '落雪', readAt: new Date(now).toISOString() }
    });
    const sm = JSON.stringify({ player: { name, rating }, scoreCount: 1, characterMatch: { gameId: 11300, name: '七海 あおい／夢の合わさる場所で' } });
    srv.DB.prepare('INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,summary_meta,preferences,source_tag,sample_eligible,synced_at,bound_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)')
      .bind(id, uid, prov, mode, fc, '', payload, sm, '{}', 'cn_arcade', 1, now, now).run();
  };
  seedSrc('src-lxns-1', 'lxns', 'oauth', 'AOI☆R7KU', '100629995159334', 17.13);
  seedSrc('src-direct-2', 'direct', 'direct-cloud226', 'AOI☆R7KU', '100629995159334', 17.13);
  seedSrc('src-fish-3', 'fish', 'fish-oauth', 'Cheems~☆', '2759983778', 15.68);

  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  try {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    await ctx.addCookies([{ name: 'chuni_session', value: cookie, url: srv.url }]);
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', e => errs.push(String(e)));

    await page.goto(srv.url, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#homeSourceBar226 .hsb-chip226', { timeout: 12000 });
    assert.equal(await page.locator('#homeSourceBar226 .hsb-chip226').count(), 3, 'home source bar must show all 3 sources');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1), false, 'mobile 390 home must have 0 overflow');
    await page.screenshot({ path: path.join(outDir, '05_home_source_bar_mobile_390.png') });

    // 1-tap switch on Home Source Bar to Fish (Cheems~☆)
    await page.click('[data-home-switch226="src-fish-3"]');
    await page.waitForFunction(() => (document.querySelector('#profilePage h2')?.textContent || '').includes('Cheems~☆'));

    // Open Account Center -> verify compact card height (<=220px), '选择' button text, NO 'DIRECT · 文件导入'
    await page.click('#homeQuickManageBtn226');
    await page.waitForSelector('#siteAccountBody .source79-card', { timeout: 8000 });
    await page.locator('#sourceHub79').scrollIntoViewIfNeeded();
    const cardStats = await page.evaluate(() => {
      const cards = [...document.querySelectorAll('#siteAccountBody .source79-card')];
      const btns = [...document.querySelectorAll('#siteAccountBody [data-cloud-view]')].map(b => b.textContent.trim());
      const texts = cards.map(c => c.textContent);
      return { heights: cards.map(c => Math.round(c.getBoundingClientRect().height)), btns, hasOldDirectLabel: texts.some(t => t.includes('DIRECT · 文件导入')) };
    });
    console.log('Account Center card stats:', cardStats);
    assert.ok(cardStats.btns.includes('选择') && cardStats.btns.includes('✓ 已选择'), 'must show 选择 / ✓ 已选择: ' + JSON.stringify(cardStats.btns));
    assert.ok(!cardStats.btns.includes('查看'), 'must NOT show 查看');
    assert.equal(cardStats.hasOldDirectLabel, false, 'direct source must not say DIRECT · 文件导入');
    assert.ok(cardStats.heights.every(h => h <= 220), 'cards must be compact (<=220px), got: ' + JSON.stringify(cardStats.heights));
    await page.screenshot({ path: path.join(outDir, '06_account_center_compact_mobile_390.png') });
    await page.click('#siteAccountDialog .close');

    // Open Profile Editor -> scroll to 已绑定数据源 & verify 1-tap click switches source immediately!
    await page.click('#editProfile');
    await page.waitForSelector('#profileBoundInfo [data-profile-switch-source]', { timeout: 8000 });
    await page.locator('#profileBoundInfo').scrollIntoViewIfNeeded();
    await page.screenshot({ path: path.join(outDir, '07_profile_editor_click_switch_mobile_390.png') });
    await page.click('[data-profile-switch-source="src-direct-2"]');
    await page.waitForFunction(() => document.querySelector('[data-profile-switch-source="src-direct-2"]')?.classList.contains('is-active226'));
    await page.click('#profileEditor .close');

    // Desktop 1440x900 check
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.waitForTimeout(150);
    await page.screenshot({ path: path.join(outDir, '08_home_source_bar_desktop_1440.png') });
    assert.equal(errs.length, 0, 'zero pageerrors expected: ' + errs.join('; '));
    console.log('PASS v226 Source UX 390px + 1440px Verification!');
  } finally {
    await browser.close();
  }
} finally {
  await srv.close();
}
