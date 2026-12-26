// The chosen tab or button can be read in the light and the dark arcade themes: its words against the colour behind them.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { previewServer } from './preview-server.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const server = await previewServer(), browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const page = await (await browser.newContext({ viewport: { width: 375, height: 812 } })).newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(server.url);
  await page.waitForFunction(() => typeof current !== 'undefined' && current?.demoScope && !queryBusy && queryCatalog);
  const contrast = (sel) => page.locator(sel).first().evaluate((el) => {
    el.style.transition = 'none';
    const rgb = (v) => v.match(/[\d.]+/g).slice(0, 3).map(Number), style = getComputedStyle(el), words = getComputedStyle(el.querySelector('span') || el);
    const light = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
    const a = light(rgb(words.color)), b = light(rgb(style.backgroundColor));
    return style.backgroundImage !== 'none' ? 0 : (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  });
  for (const theme of ['xvx', 'mate', 'paradiselost', 'star', 'origin']) {
    await page.evaluate((t) => { localStorage.setItem('chuni-art-theme', t); applyVisualTheme(); goto('records'); }, theme);
    await page.locator('.scorecard').first().click();
    await page.locator('.dt223-tab[aria-selected="true"]').waitFor();
    assert.ok(await contrast('.dt223-tab[aria-selected="true"]') >= 4, `${theme}: song detail tab`);
    await page.evaluate(() => { document.querySelector('#detailDialog').close(); openShareExport('op-report'); });
    await page.locator('.export-op-mode-btn214.is-active').waitFor();
    assert.ok(await contrast('.export-op-mode-btn214.is-active') >= 4, `${theme}: export by`);
    assert.ok(await contrast('.export-diff-quick-btn143.is-active') >= 4, `${theme}: all difficulties`);
    await page.evaluate(() => document.querySelector('#shareExportDialog').close());
  }
  assert.deepEqual(errors, []);
  console.log('PASS chosen-contrast-browser');
} finally { await browser.close(); await server.close(); }
