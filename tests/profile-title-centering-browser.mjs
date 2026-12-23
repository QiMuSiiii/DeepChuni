import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { previewServer } from './preview-server.mjs';

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright');
const server = await previewServer();
const browser = await chromium.launch({ channel: 'chrome', headless: true });

try {
  // Desktop (1024, 1440, 1920): the card is as wide as the workspace (docs/UI_DESIGN_SYSTEM.md 5.2) and every kind of title is centred in both directions.
  for (const vp of [
    { width: 1920, height: 1080 },
    { width: 1440, height: 900 },
    { width: 1024, height: 900 }
  ]) {
    const ctx = await browser.newContext({ viewport: vp });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(server.url, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => typeof demoChoice === 'function' && typeof goto === 'function' && Boolean(current && catalog && !queryBusy));

    const measure = () =>
      page.evaluate(() => {
        const pp = document.querySelector('#profilePage');
        const card = document.querySelector('.player-home.compact-profile');
        const top = card.querySelector('.profile-top');
        const leftLbl = top?.children[0];
        const rightLbl = top?.children[1];
        const trophy = card.querySelector('.top-trophy');
        const child = trophy?.querySelector('.ver-trophy-fx108, .net-title-plate, .theory-seal, img');
        const player = card.querySelector('.compact-player');
        const pR = pp.getBoundingClientRect();
        const cR = card.getBoundingClientRect();
        const lR = leftLbl.getBoundingClientRect();
        const rR = rightLbl.getBoundingClientRect();
        const chR = child.getBoundingClientRect();
        const plR = player.getBoundingClientRect();
        const cardCenterX = (cR.left + cR.right) / 2;
        const pageCenterX = (pR.left + pR.right) / 2;
        const trophyCenterX = (chR.left + chR.right) / 2;
        const gapTop = chR.top - cR.top;
        const gapBot = plR.top - chR.bottom;
        return {
          cardW: cR.width,
          pageW: pR.width,
          cardCenterOffset: Math.abs(cardCenterX - pageCenterX),
          trophyDx: Math.abs(trophyCenterX - cardCenterX),
          gapTop,
          gapBot,
          verticalDiff: Math.abs(gapTop - gapBot),
          leftGap: chR.left - lR.right,
          rightGap: rR.left - chR.right,
          overflow: document.documentElement.scrollWidth - window.innerWidth
        };
      });

    // 1. Text title plate (sample-gold)
    await page.evaluate(() => { demoChoice('sample-gold'); goto('profile'); });
    await page.waitForTimeout(150);
    const mText = await measure();
    assert.ok(Math.abs(mText.cardW - mText.pageW) <= 1, `${vp.width} text cardW=${mText.cardW} pageW=${mText.pageW}`);
    assert.ok(mText.cardCenterOffset <= 1, `${vp.width} text cardCenterOffset=${mText.cardCenterOffset}`);
    assert.ok(mText.trophyDx <= 1, `${vp.width} text trophyDx=${mText.trophyDx}`);
    assert.ok(mText.verticalDiff <= 2.5, `${vp.width} text verticalDiff=${mText.verticalDiff}`);
    assert.ok(mText.leftGap >= 16 && mText.rightGap >= 16, `${vp.width} text corner clearance L=${mText.leftGap} R=${mText.rightGap}`);
    assert.equal(mText.overflow, 0);

    // 2. Version image trophy (ver-trophy-fx108)
    await page.evaluate(async () => {
      const box = document.querySelector('.player-home .top-trophy');
      const imgUrl = '/theme/trophy-8769?v=56';
      box.innerHTML = `<span class="ver-trophy-fx108 ver-fx-tribute ver-fx-plate" data-ver-tier="tribute"><span class="ver-fx-aura108" aria-hidden="true"></span><span class="ver-fx-body108"><img class="trophy-img" src="${imgUrl}" alt="Tribute of AMAZON"><span class="ver-fx-sweep108" aria-hidden="true" style="--ver-mask:url(&quot;${imgUrl}&quot;)"></span></span><span class="ver-fx-sparks108" aria-hidden="true"><i></i><i></i><i></i></span></span>`;
      const img = box.querySelector('img');
      await new Promise((res) => { if (img.complete) res(); else { img.onload = res; img.onerror = res; } });
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    });
    const mImg = await measure();
    assert.ok(Math.abs(mImg.cardW - mImg.pageW) <= 1, `${vp.width} img cardW=${mImg.cardW} pageW=${mImg.pageW}`);
    assert.ok(mImg.cardCenterOffset <= 1, `${vp.width} img cardCenterOffset=${mImg.cardCenterOffset}`);
    assert.ok(mImg.trophyDx <= 1, `${vp.width} img trophyDx=${mImg.trophyDx}`);
    assert.ok(mImg.verticalDiff <= 2.5, `${vp.width} img verticalDiff=${mImg.verticalDiff}`);
    assert.ok(mImg.leftGap >= 16 && mImg.rightGap >= 16, `${vp.width} img corner clearance L=${mImg.leftGap} R=${mImg.rightGap}`);
    assert.equal(mImg.overflow, 0);

    // 3. Sovereign theoretical seal (theory-versex)
    await page.evaluate(() => { demoChoice('theory-versex'); goto('profile'); });
    await page.waitForTimeout(150);
    const mTheory = await measure();
    assert.ok(Math.abs(mTheory.cardW - mTheory.pageW) <= 1, `${vp.width} theory cardW=${mTheory.cardW} pageW=${mTheory.pageW}`);
    assert.ok(mTheory.cardCenterOffset <= 1, `${vp.width} theory cardCenterOffset=${mTheory.cardCenterOffset}`);
    assert.ok(mTheory.trophyDx <= 1, `${vp.width} theory trophyDx=${mTheory.trophyDx}`);
    assert.ok(mTheory.verticalDiff <= 2.5, `${vp.width} theory verticalDiff=${mTheory.verticalDiff}`);
    assert.ok(mTheory.leftGap >= 16 && mTheory.rightGap >= 16, `${vp.width} theory corner clearance L=${mTheory.leftGap} R=${mTheory.rightGap}`);
    assert.equal(mTheory.overflow, 0);

    assert.deepEqual(errors, []);
    await ctx.close();
  }

  // Verify mobile 390px preserves normal stacked profile-top + centered trophy with zero overflow
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    await page.goto(server.url, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => typeof demoChoice === 'function' && typeof goto === 'function' && Boolean(current && catalog && !queryBusy));
    await page.evaluate(() => { demoChoice('sample-gold'); goto('profile'); });
    await page.waitForTimeout(150);
    const mMob = await page.evaluate(() => {
      const card = document.querySelector('.player-home.compact-profile');
      const top = card.querySelector('.profile-top');
      const plate = card.querySelector('.top-trophy .net-title-plate');
      const cR = card.getBoundingClientRect();
      const tR = top.getBoundingClientRect();
      const pR = plate.getBoundingClientRect();
      return {
        topPos: getComputedStyle(top).position,
        trophyDx: Math.abs((pR.left + pR.right) / 2 - (cR.left + cR.right) / 2),
        stackedBelow: pR.top >= tR.bottom - 1,
        overflow: document.documentElement.scrollWidth - window.innerWidth
      };
    });
    assert.notEqual(mMob.topPos, 'absolute', 'mobile profile-top must remain stacked in normal flow');
    assert.ok(mMob.trophyDx <= 1, `mobile trophyDx=${mMob.trophyDx}`);
    assert.equal(mMob.stackedBelow, true, 'mobile trophy must sit below profile-top');
    assert.equal(mMob.overflow, 0);
    await ctx.close();
  }

  console.log('PASS profile-title-centering-browser: the card fills the workspace, text, picture and theory titles are centred at 1024/1440/1920, the phone layout stays stacked.');
} finally {
  await browser.close();
  server.close();
}
