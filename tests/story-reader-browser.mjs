// 角色故事 on a phone: the story is close to the top, the next episode starts at its title,
// and the character row stays at the picked one.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { previewServer } from './preview-server.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const server = await previewServer(), browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const page = await (await browser.newContext({ viewport: { width: 375, height: 812 } })).newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(server.url);
  await page.waitForFunction(() => typeof current !== 'undefined' && current?.demoScope && !queryBusy && typeof openStoryArchive139 === 'function');
  await page.evaluate(() => { openStoryArchive139(); });
  const dialog = page.locator('#storyArchiveDialog139');
  const title = dialog.locator('.story-ep-header139');
  await title.waitFor();
  const top = async (locator) => (await locator.boundingBox()).y - (await dialog.boundingBox()).y;
  assert.ok(await top(dialog.locator('.story-ep-body139')) < 720, 'the story begins on the first screen');
  assert.equal(await dialog.locator('.story-ep-body139 p').first().evaluate((p) => getComputedStyle(p).color === getComputedStyle(document.querySelector('.story-ep-header139 h4')).color), true, 'the story is as dark as its title');
  for (let i = 0; i < 3; i++) {
    const before = await title.locator('h4').innerText();
    await dialog.locator('.story-ep-pager139 button').last().click();
    await page.waitForFunction((t) => document.querySelector('.story-ep-header139 h4').innerText !== t, before);
    await page.waitForTimeout(100);
    const y = await top(title);
    assert.ok(y > 40 && y < 300, `episode ${i + 2} starts at ${y}`);
  }
  const visible = (sel) => page.evaluate((s) => { const on = document.querySelector(`${s} .is-active`).getBoundingClientRect(), row = document.querySelector(s).getBoundingClientRect(); return on.left >= row.left - 1 && on.right <= row.right + 1; }, sel);
  assert.equal(await visible('.story-ep-tabs139'), true);
  // The other characters are a list that opens on request and closes with the choice.
  const roster = dialog.locator('.story-roster-list139'), pick = dialog.locator('#storyRosterPick');
  assert.equal(await roster.isVisible(), false);
  await pick.click();
  const name = await roster.locator('.story-roster-item139').nth(12).locator('b').innerText();
  await roster.locator('.story-roster-item139').nth(12).click();
  await page.waitForFunction((n) => document.querySelector('#storyRosterPick b').innerText === n, name);
  assert.equal(await roster.isVisible(), false);
  await pick.click();
  assert.equal(await visible('.story-roster-list139'), true);
  for (const [width, height] of [[320, 568], [375, 812], [812, 375], [768, 1024], [1440, 900]]) {
    await page.setViewportSize({ width, height });
    assert.equal(await dialog.evaluate((d) => d.scrollWidth - d.clientWidth), 0, `${width}px`);
  }
  assert.deepEqual(errors, []);
  console.log('PASS story-reader-browser');
} finally { await browser.close(); await server.close(); }
