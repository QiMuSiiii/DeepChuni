// 弹窗标题栏的底色要铺到弹窗边上，不压住下面的内容，往下滚动时留在顶部。
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { previewServer } from './preview-server.mjs';
import worker from '../worker/index.js';

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const server = await previewServer({ app: worker });
const browser = await chromium.launch({ channel: 'chrome', headless: true });

try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const pageErrors = [];
  page.on('pageerror', e => pageErrors.push(e.message));
  await page.goto(server.url);
  await page.waitForFunction(() => typeof current !== 'undefined' && current && queryCatalog && !queryBusy);

  await page.evaluate(() => runHomeTool('penguinDressup'));
  await page.waitForSelector('#penguinDressDialog244[open] .dialoghead');
  await page.evaluate(() => document.getElementById('penguinDressDialog244').close());

  for (const width of [1440, 375]) {
    await page.setViewportSize({ width, height: width === 375 ? 812 : 900 });
    const heads = await page.evaluate(() => ['bindDialog', 'accountsDialog', 'siteAccountDialog', 'appearanceDialog', 'helpDialog', 'rivalDialog', 'recommendDialog', 'feedbackDialog', 'penguinDressDialog244', 'socialConfirmDialog100'].map(id => {
      const dialog = document.getElementById(id) || insightDialog(id, id);
      if (id === 'socialConfirmDialog100') dialog.classList.add('social-dialog100');
      if (!dialog.open) dialog.showModal();
      // A tall last child makes every dialog scroll, whatever its real content is.
      const tall = document.createElement('div');
      tall.style.cssText = 'height:2000px;flex:none';
      dialog.append(tall);
      const head = dialog.querySelector(':scope > .dialoghead');
      const place = () => {
        const d = dialog.getBoundingClientRect(), h = head.getBoundingClientRect();
        return [h.left - d.left, h.top - d.top, d.left + dialog.clientLeft + dialog.clientWidth - h.right].map(Math.round);
      };
      dialog.scrollTop = 0;
      const top = place();
      const gap = Math.round([...dialog.children].slice([...dialog.children].indexOf(head) + 1).find(e => e.offsetParent && e.offsetHeight).getBoundingClientRect().top - head.getBoundingClientRect().bottom);
      dialog.scrollTop = 400;
      const scrolled = place(), moved = dialog.scrollTop;
      tall.remove();
      dialog.close();
      return { id, top, gap, scrolled, moved };
    }));
    for (const head of heads) {
      const where = `${head.id} at ${width}: ${JSON.stringify(head)}`;
      assert.ok(head.moved > 100, `the dialog scrolls, ${where}`);
      for (const at of [head.top, head.scrolled]) assert.ok(at.every(v => Math.abs(v) <= 1), `the head reaches the dialog edges, ${where}`);
      assert.ok(head.gap >= 6, `the head does not cover the content, ${where}`);
    }
  }
  assert.deepEqual(pageErrors, []);
  console.log('dialog heads PASS');
} finally {
  await browser.close();
  await server.close?.();
}
