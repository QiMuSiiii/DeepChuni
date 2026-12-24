// B50 模拟沙盒: suggestions and search results are added with one tap, and the new B50 matches the simulation.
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
  await page.evaluate(() => runHomeTool('sandbox'));
  const dialog = page.locator('#b50SandboxDialog105'), add = dialog.locator('button.btn[data-sb-add]'), mods = dialog.locator('.sb-mod');
  await add.first().waitFor();
  const suggested = await add.count();
  assert.ok(suggested >= 1 && suggested <= 5, 'up to five suggestions to start with, not ' + suggested);
  await add.first().click();
  assert.equal(await mods.count(), 1);
  const shown = () => page.evaluate(() => {
    const [input] = document.querySelectorAll('[data-sb-score]'), [id, level_index] = document.querySelector('.sb-mod [data-sb-open]').dataset.sbOpen.split(':').map(Number);
    const sim = simulateB50WhatIf(rows, [{ id, level_index, score: Number(input.value) }], libraryRegion, constantVersion);
    return { after: document.querySelector('[data-sb-after]').textContent, expected: (Math.floor(sim.afterRating * 100 + 1e-7) / 100).toFixed(2) };
  });
  let s = await shown();
  assert.equal(s.after, s.expected);
  await mods.first().getByRole('button', { name: 'AJC' }).click();
  assert.equal(await mods.first().locator('input').inputValue(), '1010000');
  s = await shown();
  assert.equal(s.after, s.expected);
  await dialog.locator('#sbSearch105').fill('ouroboros');
  await dialog.locator('#sbResults .course-row-open').first().click();
  assert.equal(await mods.count(), 2, 'the whole result row adds the chart');
  assert.equal(await dialog.locator('#sbSearch105').inputValue(), '');
  for (let i = 0; i < 3; i++) {
    await dialog.locator('#sbSearch105').fill('a');
    await add.first().click();
  }
  await dialog.getByText('最多同时模拟 5 张').waitFor();
  assert.equal(await add.count(), 0);
  assert.equal(await dialog.evaluate((d) => d.scrollWidth - d.clientWidth), 0);
  await dialog.locator('[data-sb-del="0"]').click();
  assert.equal(await mods.count(), 4);
  await dialog.locator('#sbClear105').click();
  assert.equal(await mods.count(), 0);
  assert.deepEqual(errors, []);
  console.log('PASS sandbox-browser');
} finally { await browser.close(); await server.close(); }
