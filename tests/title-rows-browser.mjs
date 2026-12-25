// 收藏品进度: title and plate charts are one-line rows that say what is still missing; "只看没达成的" hides the done ones.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { previewServer } from './preview-server.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const server = await previewServer(), browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const page = await (await browser.newContext({ viewport: { width: 375, height: 812 } })).newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(server.url);
  await page.waitForFunction(() => !!current && !document.body.classList.contains('app-loading'));
  await page.evaluate(() => document.querySelector('.tab[data-tab="versions"]').click());
  const list = page.locator('#trophySongProgress'), rows = list.locator('.course-row');
  await rows.first().waitFor();
  assert.equal(await rows.count(), 16);
  assert.ok((await rows.evaluateAll((els) => Math.max(...els.map((e) => e.offsetHeight)))) <= 80, 'a chart takes one short row');
  assert.match(await list.locator('.title-list-summary').innerText(), /要求 (S|SSS|AJ)，已达成 \d+\/\d+/);
  for (const text of await list.locator('.title-row-left').allInnerTexts()) assert.match(text, /^(✓ 达成|没打过|分数未知|差 [\d,]+|还差 (FC|AJ|AJC))$/);
  await list.locator('#trophyOpenOnly').check();
  assert.equal(await list.locator('.is-achieved').count(), 0, 'finished charts are hidden');
  assert.equal(await list.locator('#trophyOpenOnly').isChecked(), true);
  // Charts that are not done yet are grey, finished ones keep their colours.
  await page.evaluate(() => { trophyOpenOnly = false; renderTitleSongs(); });
  assert.deepEqual(await page.evaluate(() => {
    const row = document.querySelector('#versionPage .title-rows > .course-row'), look = () => getComputedStyle(row.querySelector('img')).filter;
    row.classList.remove('is-achieved');
    const open = look();
    row.classList.add('is-achieved');
    return [open, look()];
  }), ['grayscale(1)', 'none']);
  await page.evaluate(() => { trophyOpenOnly = true; renderTitleSongs(); });
  if (await rows.count()) {
    await rows.first().click();
    assert.equal(await page.locator('#detailDialog').evaluate((d) => d.open), true, 'a row opens its chart');
    await page.evaluate(() => document.querySelector('#detailDialog').close());
  }
  await page.locator('[data-ver-subtab="plates"]').click();
  await page.locator('#versionPlateHost .course-row, #versionPlateHost .title-rows > .note').first().waitFor();
  for (const width of [320, 375, 812, 1440]) {
    await page.setViewportSize({ width, height: 812 });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 1, 'no sideways scroll at ' + width);
  }
  assert.deepEqual(errors, []);
  console.log('PASS title-rows-browser');
} finally { await browser.close(); await server.close(); }
