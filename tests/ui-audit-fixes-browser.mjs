import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { previewServer } from './preview-server.mjs';

const server = await previewServer();
const browser = await chromium.launch({
  channel: process.env.CHROMIUM_CHANNEL || (process.platform === 'win32' ? 'chrome' : undefined),
  headless: true
});

try {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 680 } });
  const page = await ctx.newPage();
  const pageErrors = [];
  const consoleErrors = [];
  page.on('pageerror', e => pageErrors.push(e.message));
  page.on('console', m => {
    if (m.type() === 'error') consoleErrors.push(m.text());
  });

  await page.goto(server.url);
  await page.waitForFunction(() => typeof current !== 'undefined' && current && queryCatalog && !queryBusy);

  // U-1 browser check: XVerse WOFF2 fonts load cleanly with zero OTS errors
  const fontStatus = await page.evaluate(async () => {
    await Promise.all([
      document.fonts.load('700 24px XVerse', '17.25 RATING'),
      document.fonts.load('500 24px XVerse', '1009500')
    ]);
    return [...document.fonts]
      .filter(f => f.family.replace(/['"]/g, '') === 'XVerse')
      .map(f => ({ family: f.family, weight: f.weight, status: f.status }));
  });
  assert.ok(fontStatus.length >= 2 && fontStatus.every(f => f.status === 'loaded'), 'XVerse WOFF2 fonts must load cleanly: ' + JSON.stringify(fontStatus));
  assert.equal(consoleErrors.filter(t => /OTS parsing error|Failed to decode downloaded font/i.test(t)).length, 0, 'No OTS font errors allowed: ' + consoleErrors.join('; '));

  // U-2: Clicking #openToolboxBtn opens at top without focusing bottom shortcut select;
  // clicking #editHomeShortcuts still scrolls/focuses the shortcut editor;
  // reopening via #openToolboxBtn resets scroll back to top.
  await page.locator('#openToolboxBtn').click();
  await page.locator('#toolboxDialog[open]').waitFor();
  const openedNormal = await page.evaluate(() => {
    const d = document.getElementById('toolboxDialog');
    return {
      scrollTop: d.scrollTop,
      activeTag: document.activeElement?.tagName,
      activeInCustom: Boolean(document.activeElement?.closest('.toolbox-custom-panel'))
    };
  });
  assert.equal(openedNormal.scrollTop, 0, 'Toolbox opened via button must start at top: ' + JSON.stringify(openedNormal));
  assert.equal(openedNormal.activeInCustom, false, 'Toolbox opened via button must not focus bottom shortcut select');
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.getElementById('toolboxDialog')?.open);

  await page.locator('#editHomeShortcuts').click();
  await page.locator('#toolboxDialog[open]').waitFor();
  const openedEdit = await page.evaluate(() => ({
    activeTag: document.activeElement?.tagName,
    activeInCustom: Boolean(document.activeElement?.closest('.toolbox-custom-panel'))
  }));
  assert.equal(openedEdit.activeTag, 'SELECT', 'Edit shortcuts button must focus slot select');
  assert.equal(openedEdit.activeInCustom, true, 'Edit shortcuts button must focus inside .toolbox-custom-panel');
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !document.getElementById('toolboxDialog')?.open);

  await page.locator('#openToolboxBtn').click();
  await page.locator('#toolboxDialog[open]').waitFor();
  const reopenedNormal = await page.evaluate(() => {
    const d = document.getElementById('toolboxDialog');
    return {
      scrollTop: d.scrollTop,
      activeInCustom: Boolean(document.activeElement?.closest('.toolbox-custom-panel'))
    };
  });
  assert.equal(reopenedNormal.scrollTop, 0, 'Reopening toolbox normally after edit must reset scrollTop to 0');
  assert.equal(reopenedNormal.activeInCustom, false);
  await page.keyboard.press('Escape');

  assert.deepEqual(pageErrors, [], 'No page errors: ' + pageErrors.join('; '));
  console.log('PASS ui-audit-fixes-browser (U-1 fonts + U-2 toolbox scroll).');
} finally {
  await browser.close();
  await server.close();
}
