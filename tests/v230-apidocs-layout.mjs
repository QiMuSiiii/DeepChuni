import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright';
import { previewServer } from './preview-server.mjs';

const ARTIFACT_DIR = process.env.V230_SCREENSHOT_DIR || '';

async function main() {
  const srv = await previewServer();
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  try {
    if (ARTIFACT_DIR) await fs.mkdir(ARTIFACT_DIR, { recursive: true });

    for (const vp of [
      { name: 'desktop1440', width: 1440, height: 900 },
      { name: 'mobile390', width: 390, height: 844 }
    ]) {
      const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: 2 });
      const page = await ctx.newPage();
      const pageErrors = [];
      page.on('pageerror', e => pageErrors.push(e.message));

      // 1. /api-docs typography, container-query responsive tables, zero overflow & zero ellipsis
      const docsResp = await page.goto(srv.url + '/api-docs', { waitUntil: 'networkidle' });
      assert.equal(docsResp.status(), 200);
      const html = await docsResp.text();
      assert.equal(/<script(?![^>]*\bsrc=)/i.test(html), false, '/api-docs must have zero inline script');
      assert.equal(/\bonclick=/i.test(html), false, '/api-docs must have zero inline onclick');

      const docs = await page.evaluate(() => {
        const docOverflow = document.documentElement.scrollWidth - document.documentElement.clientWidth;
        const brandTitle = document.querySelector('.brand-title');
        const brandClipped = brandTitle ? (brandTitle.scrollWidth > brandTitle.clientWidth + 1) : true;
        const topbarH = Math.round(document.querySelector('.topbar')?.getBoundingClientRect().height || 0);
        const wrappedToc = [...document.querySelectorAll('.toc a')].filter(a => a.getBoundingClientRect().height > 36).length;
        const maxTableOverflow = Math.max(0, ...[...document.querySelectorAll('.table-wrap')].map(w => Math.round(w.scrollWidth - w.clientWidth)));
        const narrowPaths = [...document.querySelectorAll('.ep-path')].filter(el => el.getBoundingClientRect().width < 110).length;
        return { docOverflow, brandClipped, topbarH, wrappedToc, maxTableOverflow, narrowPaths };
      });
      assert.equal(docs.docOverflow, 0, `/api-docs docOverflow on ${vp.name}: ${docs.docOverflow}`);
      assert.equal(docs.brandClipped, false, `/api-docs brand truncated on ${vp.name}`);
      assert.ok(docs.topbarH <= 64, `/api-docs topbar too tall on ${vp.name}: ${docs.topbarH}`);
      assert.equal(docs.wrappedToc, 0, `/api-docs wrapped TOC links on ${vp.name}: ${docs.wrappedToc}`);
      assert.equal(docs.maxTableOverflow, 0, `/api-docs table horizontal overflow on ${vp.name}: ${docs.maxTableOverflow}`);
      assert.equal(docs.narrowPaths, 0, `/api-docs crushed narrow .ep-path on ${vp.name}: ${docs.narrowPaths}`);

      if (ARTIFACT_DIR) {
        await page.screenshot({ path: path.join(ARTIFACT_DIR, `01_apidocs_top_${vp.name}.png`) });
      }

      // 2. Main site: Footer entry point & Account Center #openApiCard228 entry point
      await page.goto(srv.url, { waitUntil: 'networkidle' });
      await page.evaluate(async (u) => {
        let r = await fetch('/api/auth/register', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ username: u, password: 'Password12345!', displayName: 'LayoutUser' }) });
        if (!r.ok) await fetch('/api/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ username: u, password: 'Password12345!' }) });
      }, 'v230_' + vp.name);
      await page.reload({ waitUntil: 'networkidle' });
      await page.waitForSelector('.footer-actions a[href="/api-docs"]', { timeout: 10000 });

      const footer = await page.evaluate(() => {
        const fa = document.querySelector('.footer-actions');
        const items = [...document.querySelectorAll('.footer-actions a, .footer-actions button')];
        const clipped = items.filter(el => {
          const r = el.getBoundingClientRect();
          return r.right > window.innerWidth + 1 || r.left < -1;
        }).length;
        const wrappedItem = items.filter(el => el.getBoundingClientRect().height > 44).length;
        return { overflow: Math.round(fa.scrollWidth - fa.clientWidth), clipped, wrappedItem, count: items.length };
      });
      assert.equal(footer.overflow, 0, `footer overflow on ${vp.name}: ${footer.overflow}`);
      assert.equal(footer.clipped, 0, `footer link clipped off viewport on ${vp.name}`);
      assert.equal(footer.wrappedItem, 0, `footer link text wrapped vertically on ${vp.name}`);

      await page.click('#siteAccountBtn');
      await page.waitForSelector('#openApiCard228', { timeout: 10000 });
      await page.waitForTimeout(250);
      await page.click('#openApiIssueBtn228');
      await page.waitForSelector('#openApiRevokeBtn228:not([hidden])', { timeout: 10000 });
      await page.waitForTimeout(150);

      const card = await page.evaluate(() => {
        const c = document.querySelector('#openApiCard228');
        const h4 = c.querySelector('.openapi-head228 h4')?.getBoundingClientRect();
        const docBtn = c.querySelector('.openapi-doc-link228')?.getBoundingClientRect();
        const ci = c.querySelector('.openapi-scope-chk228 input')?.getBoundingClientRect();
        const cs = c.querySelector('.openapi-scope-chk228 span')?.getBoundingClientRect();
        const b1 = c.querySelector('#openApiIssueBtn228')?.getBoundingClientRect();
        const b2 = c.querySelector('#openApiRevokeBtn228')?.getBoundingClientRect();
        return {
          h4SingleLine: h4 ? h4.height <= 26 : false,
          docBtnCompact: docBtn ? (docBtn.width <= 120 && docBtn.height <= 36) : false,
          chkInline: ci && cs ? (ci.width <= 20 && ci.x < cs.x && Math.abs(ci.y - cs.y) < 18) : false,
          sameRowBtns: b1 && b2 ? Math.abs(b1.y - b2.y) < 4 : false,
          cardOverflow: Math.round(c.scrollWidth - c.clientWidth)
        };
      });
      assert.equal(card.h4SingleLine, true, `Account API card title wrapped on ${vp.name}`);
      assert.equal(card.docBtnCompact, true, `Account API doc link bloated on ${vp.name}`);
      assert.equal(card.chkInline, true, `Account API checkbox not inline on ${vp.name}`);
      assert.equal(card.sameRowBtns, true, `Account API action buttons stacked on ${vp.name}`);
      assert.equal(card.cardOverflow, 0, `Account API card overflow on ${vp.name}`);
      assert.equal(pageErrors.length, 0, `Page errors on ${vp.name}: ${pageErrors}`);

      await ctx.close();
    }
    console.log('PASS v230 API docs & entry points layout test (1440x900 + 390x844)');
  } finally {
    await browser.close();
    await srv.close();
  }
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
