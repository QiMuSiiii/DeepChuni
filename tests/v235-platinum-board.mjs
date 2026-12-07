import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { previewServer } from './preview-server.mjs';

const srv = await previewServer();
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  await page.goto(srv.url, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#profilePage .player-home', { timeout: 15000 });
  const result = await page.evaluate(() => {
    const specPlatina = shareBoardSpec108('platina', 'xvx');
    const specSilver = shareBoardSpec108('silver', 'xvx');
    const sample = board => {
      const canvas = document.createElement('canvas');
      canvas.width = 600;
      canvas.height = 240;
      const ctx = canvas.getContext('2d');
      shareCanvasBoard(ctx, { board, theme: 'xvx' }, 0, 0, 600, 240, 24);
      const points = [[300, 120], [150, 80], [450, 160], [300, 60], [300, 180], [120, 140], [480, 100]];
      const pixels = points.map(([x, y]) => Array.from(ctx.getImageData(x, y, 1, 1).data));
      const avg = pixels.reduce((acc, px) => [acc[0] + px[0], acc[1] + px[1], acc[2] + px[2]], [0, 0, 0]).map(v => v / pixels.length);
      return { pixels, avg };
    };
    return {
      platina: sample('platina'),
      silver: sample('silver'),
      platinaStops: specPlatina.stops,
      silverStops: specSilver.stops,
      platinaBorder: specPlatina.border,
      silverBorder: specSilver.border
    };
  });

  const [pr, pg, pb] = result.platina.avg;
  const [sr, sg, sb] = result.silver.avg;
  assert.ok(pr > pb + 4, `platinum must be warm champagne, not silver/blue: ${JSON.stringify(result.platina.avg)}`);
  assert.ok(pg > pb, `platinum green channel should exceed blue: ${JSON.stringify(result.platina.avg)}`);
  assert.ok(sb > sr + 8, `silver must stay cool blue: ${JSON.stringify(result.silver.avg)}`);
  const distance = Math.hypot(pr - sr, pg - sg, pb - sb);
  assert.ok(distance >= 18, `platinum and silver are visually too close: distance=${distance.toFixed(1)}`);
  assert.notDeepEqual(result.platinaStops, result.silverStops);
  assert.equal(result.platinaBorder, '#d4b970');
  assert.equal(result.silverBorder, '#6eb9dc');

  console.log('PASS v235 platinum export board', {
    platinaAvg: result.platina.avg.map(n => Math.round(n)),
    silverAvg: result.silver.avg.map(n => Math.round(n)),
    distance: Number(distance.toFixed(1)),
    platinaStops: result.platinaStops,
    silverStops: result.silverStops
  });
} finally {
  await browser.close();
  await srv.close();
}
