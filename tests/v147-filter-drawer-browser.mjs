import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { pathToFileURL } from 'node:url';
import { previewServer } from './preview-server.mjs';

const target = process.env.FILTER_TEST_URL;
let app;
if (process.env.FILTER_TEST_COMPOSE) {
  const { buildIsolatedRuntime } = await import('../scripts/dx-runtime.mjs');
  const { app: builtApp } = await buildIsolatedRuntime({ outDir: '.work/v147-filter-runtime' });
  app = builtApp;
}
const server = target ? null : await previewServer({ app });
const referencePath = process.env.FILTER_TEST_REFERENCE;
const reference = referencePath ? await previewServer({ app: (await import(pathToFileURL(referencePath).href)).default }) : null;
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const themes = ['xvx', 'mate', 'luminous', 'sun', 'new', 'paradiselost', 'crystal', 'amazon', 'star', 'air', 'origin'];

try {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(target || server.url, { waitUntil: 'domcontentloaded' });
  async function openRecords(view) {
    await view.waitForFunction(() => typeof goto === 'function' && current && queryCatalog && !queryBusy);
    await view.evaluate(() => { demoChoice('sample-gold'); goto('records'); });
  }
  await openRecords(page);
  let original;
  if (reference) {
    const baselineContext = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    original = await baselineContext.newPage();
    await original.goto(reference.url, { waitUntil: 'domcontentloaded' });
    await openRecords(original);
  }

  async function selectTheme(view, theme) {
    await view.evaluate(async theme => {
      localStorage.setItem('chuni-art-theme', theme);
      applyVisualTheme();
      await window.ensureThemeCss198?.(theme);
    }, theme);
    if (theme === 'luminous' || theme === 'star') {
      const href = await view.evaluate(() => document.getElementById('artThemeCss198')?.getAttribute('href'));
      assert.ok(href?.startsWith('/theme-css/' + theme + '.css'), `missing stylesheet on return to ${theme}`);
    }
  }

  function layout(view) {
    return view.locator('#filterPanel').evaluate(panel => {
      const nodes = [panel, ...panel.querySelectorAll('.filterheading, #closeFilters, #resetBtn, .filtergroup, .filtersummary')];
      return nodes.map(node => {
        const { x, y, width, height } = node.getBoundingClientRect();
        const style = getComputedStyle(node);
        return {
          x, y, width, height: node === panel ? null : height,
          backgroundImage: style.backgroundImage, color: style.color,
          padding: style.padding, border: style.border, borderRadius: style.borderRadius,
          font: style.font, boxShadow: style.boxShadow,
        };
      });
    });
  }

  const toggle = page.locator('#mobileFilterBtn');
  const panel = page.locator('#filterPanel');
  const finish = page.locator('#closeFilters');
  const scrollTop = () => panel.evaluate(el => el.scrollTop);
  const rootScroll = () => page.evaluate(() => scrollY);
  const isLocked = () => page.locator('html').evaluate(el => getComputedStyle(el).overflowY === 'hidden');
  const client = await context.newCDPSession(page);
  async function swipe(x, y, distance) {
    await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    for (let step = 1; step <= 12; step++) {
      await client.send('Input.dispatchTouchEvent', {
        type: 'touchMove', touchPoints: [{ x, y: y + distance * step / 12 }],
      });
    }
    await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  }

  for (const [width, height] of [[320, 640], [390, 844]]) {
    await page.setViewportSize({ width, height });
    await original?.setViewportSize({ width, height });
    for (const theme of themes) {
      await selectTheme(page, theme);
      await toggle.tap();
      const state = await panel.evaluate(sheet => {
        const box = sheet.getBoundingClientRect();
        const group = sheet.querySelector('.op-mode-group .statechoices');
        const [left, right] = [...group.querySelectorAll('label')].map(el => el.getBoundingClientRect());
        const actions = [...sheet.querySelectorAll('#resetBtn,#closeFilters,[data-all],[data-invert]')];
        const done = sheet.querySelector('#closeFilters');
        return {
          opFull: Math.abs(group.getBoundingClientRect().width - sheet.querySelector('#diffFilters').getBoundingClientRect().width) < 1,
          symmetric: left.width > 0 && Math.abs(left.width - right.width) < 1 && Math.abs(left.left + right.right - box.left - box.right) < 1,
          distinct: getComputedStyle(group.firstElementChild).background !== getComputedStyle(group.lastElementChild).background,
          bordered: actions.length === 10 && actions.every(el => {
            const style = getComputedStyle(el);
            return parseFloat(style.borderTopWidth) > 0 && style.borderTopColor !== 'rgba(0, 0, 0, 0)';
          }),
          visibleCTA: done.getBoundingClientRect().top >= document.querySelector('header').getBoundingClientRect().bottom
            && getComputedStyle(done).backgroundColor !== 'rgba(0, 0, 0, 0)',
          bottomGap: innerHeight - box.bottom,
          width: box.width,
          underlay: getComputedStyle(sheet).backgroundColor,
          rootOverflow: getComputedStyle(document.documentElement).overflowY,
          scrollBoundary: getComputedStyle(sheet).overscrollBehaviorY,
          pointerReachesBackground: !document.elementFromPoint(innerWidth / 2, innerHeight - 1)?.closest('#filterPanel'),
        };
      });
      assert.match(state.underlay, /^rgb\(\d+, \d+, \d+\)$/, `${theme} at ${width}: ${JSON.stringify(state)}`);
      assert.equal(state.pointerReachesBackground, false, `${theme} at ${width}: ${JSON.stringify(state)}`);
      assert.ok(Math.abs(state.bottomGap) <= 1, `${theme} at ${width}: panel leaves a gap of ${state.bottomGap}px`);
      assert.ok(width - state.width <= 2 && state.width <= width, `${theme} at ${width}: ${JSON.stringify(state)}`);
      assert.equal(state.rootOverflow, 'hidden');
      assert.equal(state.scrollBoundary, 'contain');
      assert.ok(state.opFull && state.symmetric && state.distinct && state.bordered && state.visibleCTA, `${theme} at ${width}: ${JSON.stringify(state)}`);
      if (original) {
        await selectTheme(original, theme);
        await original.locator('#mobileFilterBtn').tap();
        assert.deepEqual(await layout(page), await layout(original), `${theme} at ${width}: filter layout differs from v146`);
        await original.locator('#closeFilters').tap();
      }
      await finish.tap();
      assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
      assert.ok(await toggle.evaluate(el => el === document.activeElement));
    }
  }

  for (const view of ['records', 'op']) {
    await page.evaluate(view => goto(view), view);
    await toggle.tap();
    await panel.evaluate(el => {
      el.querySelectorAll('.filter-fold223,.extraFilters').forEach(d => { d.open = true; });
    });
    await page.waitForTimeout(320);
    assert.ok(await panel.evaluate(el => el.scrollHeight - el.clientHeight > 50));
    const before = await rootScroll();
    assert.equal(await scrollTop(), 0);
    await swipe(210, 630, -255);
    await page.waitForFunction(() => document.querySelector('#filterPanel').scrollTop > 50, null, { timeout: 2500 });
    const y = (await panel.boundingBox()).y;
    await panel.evaluate(el => { el.scrollTop = el.scrollHeight; });
    const bottom = await scrollTop();
    await swipe(205, 600, -255);
    assert.ok(Math.abs(await scrollTop() - bottom) <= 1, `${view}: the panel moved away from the bottom`);
    assert.equal(await rootScroll(), before, `${view}: swiping at the bottom scrolled the page`);
    await panel.evaluate(el => { el.scrollTop = 0; });
    await swipe(205, 220, 255);
    assert.equal(await scrollTop(), 0);
    assert.equal(await rootScroll(), before, `${view}: swiping at the top scrolled the page`);
    await page.mouse.move(195, y / 2);
    await page.mouse.wheel(0, 350);
    assert.equal(await rootScroll(), before);
    assert.ok(await isLocked());
    await page.keyboard.press('Escape');
    assert.equal(await panel.isVisible(), false);
    assert.equal(await rootScroll(), before);
    assert.equal(await isLocked(), false);
    assert.ok(await toggle.evaluate(el => el === document.activeElement));
    await page.evaluate(() => scrollBy({ top: 175, behavior: 'instant' }));
    assert.ok(await rootScroll() > before, 'the page should be scrollable after closing');
  }

  await toggle.tap();
  await page.locator('[data-group=level][value="13+"]').check();
  assert.ok(await isLocked(), 'a filter update must keep the drawer open');
  await page.locator('#resetBtn').tap();
  assert.ok(await isLocked(), 'resetting filters must keep the drawer open');
  assert.equal(await page.locator('[data-group=level][value="13+"]').isChecked(), false);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.waitForFunction(() => !document.body.classList.contains('filter-open'));
  assert.equal(await isLocked(), false);
  assert.ok(await panel.isVisible(), 'desktop inline filters should remain visible');
  await page.setViewportSize({ width: 390, height: 844 });
  await toggle.tap();
  await page.evaluate(() => goto('profile'));
  assert.equal(await panel.isVisible(), false);
  assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
  assert.equal(await isLocked(), false);
  assert.deepEqual(errors, []);
  console.log(`PASS: ${themes.length} themes at 320px/390px, touch isolation on records and OP, focus, reset, resize and navigation.` +
    (original ? ' Layout and theme styles match v146.' : ''));
} finally {
  await browser.close();
  await server?.close();
  await reference?.close();
}
