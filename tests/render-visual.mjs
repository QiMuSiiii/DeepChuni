// Phase 1 Deterministic Visual Regression Test:
// Compares baseline production `/qq-bot/render` (full app.js + qqbot-render.js)
// against the new lean render shell (`dist/render/app/render-shell.html` + `render-bundle.js`)
// under IDENTICAL fixed Date, seeded PRNG Math.random, fixed fonts, and fixed inputs.
import assert from 'node:assert/strict';
import fsp from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright';
import { previewServer } from './preview-server.mjs';
import { AssetSyncer } from '../services/render-node/asset-sync.mjs';
import { LocalAssetServer } from '../services/render-node/local-assets.mjs';

const DETERMINISTIC_INIT_SCRIPT = `
(() => {
  const FIXED_NOW = 1765252800000; // 2026-12-09T04:00:00.000Z
  const OrigDate = Date;
  class FixedDate extends OrigDate {
    constructor(...args) {
      if (args.length === 0) super(FIXED_NOW);
      else super(...args);
    }
    static now() { return FIXED_NOW; }
  }
  FixedDate.UTC = OrigDate.UTC;
  FixedDate.parse = OrigDate.parse;
  window.Date = FixedDate;

  let seed = 1337249;
  window.__dcResetSeed = (s = 1337249) => { seed = s >>> 0; };
  Math.random = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
})();
`;

const tmpDir = await fsp.mkdtemp(path.join(os.tmpdir(), 'dc-render-visual-'));
const preview = await previewServer();
const syncer = new AssetSyncer({ dataDir: tmpDir, seedSrcDir: path.resolve('src') });
await syncer.init();
const localAssets = new LocalAssetServer({
  renderAppDir: path.resolve('dist/render/app'),
  renderStaticDir: path.resolve('dist/render/static-assets'),
  assetSyncer: syncer,
  originBaseUrl: preview.url,
  jacketsDir: path.resolve('src/assets/jackets90'),
  jacketManifestPath: path.resolve('src/jacket-thumbs90.json')
});
const leanUrl = await localAssets.start();

const browser = await chromium.launch({
  channel: process.env.CHROMIUM_CHANNEL || (process.platform === 'win32' ? 'chrome' : undefined),
  headless: true,
  args: ['--disable-gpu', '--force-color-profile=srgb', '--font-render-hinting=none']
});

try {
  const ctxOpts = { viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1, locale: 'zh-CN' };
  const baseCtx = await browser.newContext(ctxOpts);
  const leanCtx = await browser.newContext(ctxOpts);
  await baseCtx.addInitScript(DETERMINISTIC_INIT_SCRIPT);
  await leanCtx.addInitScript(DETERMINISTIC_INIT_SCRIPT);

  const basePage = await baseCtx.newPage();
  const leanPage = await leanCtx.newPage();
  const baseErrors = [];
  const leanErrors = [];
  basePage.on('pageerror', e => baseErrors.push(e.message));
  leanPage.on('pageerror', e => leanErrors.push(e.message));

  await Promise.all([
    basePage.goto(`${preview.url}/qq-bot/render`, { waitUntil: 'domcontentloaded' }),
    leanPage.goto(`${leanUrl}/render`, { waitUntil: 'domcontentloaded' })
  ]);
  await Promise.all([
    basePage.waitForFunction(() => window.__qq232RenderLoaded === true && typeof window.qq150BrowserRender === 'function'),
    leanPage.waitForFunction(() => window.__qq232RenderLoaded === true && typeof window.qq150BrowserRender === 'function')
  ]);
  await leanPage.evaluate(() => window.__dcRenderSyncAssets({ snapshotRev: '', fittedRev: 'local-seed' }));
  // Warm identical fonts on both pages
  await Promise.all([
    basePage.evaluate(async () => {
      if (document.fonts) {
        await Promise.allSettled(['500 24px XVerse', '900 24px XVerse', '500 24px Hind', '900 24px Hind', '600 24px "Noto Sans CJK JP"', '900 24px "Noto Sans CJK JP"'].map(f => document.fonts.load(f, 'DeepChuni 1010000 鳥の詩 虹極')));
        await document.fonts.ready;
      }
    }),
    leanPage.evaluate(() => window.__dcRenderWarmFonts())
  ]);

  // Build deterministic fixture
  const jpCat = await (await fetch(`${preview.url}/api/catalog/query?region=jp&constantVersion=25000`)).json();
  const mas = [];
  for (const s of jpCat.songs) {
    if (s.disabled) continue;
    const d = (s.difficulties || []).find(x => x.difficulty === 3 && !x.disabled && !x.opLocked);
    if (d) mas.push({ s, d });
  }
  const scores = [
    ...mas.filter(x => x.s.version === 25000).slice(0, 60),
    ...mas.filter(x => x.s.version < 24000).slice(0, 150)
  ].map(({ s, d }, idx) => ({
    id: s.id,
    level_index: d.difficulty,
    score: idx % 5 === 0 ? 1010000 : 1009400 - (idx % 12) * 150,
    full_combo: idx % 5 === 0 ? 'alljusticecritical' : 'alljustice'
  }));
  const account = {
    key: 'visual-baseline-player',
    player: { name: '祈☆Λzure鳥の詩', friend_code: '0000000000000', level: 99, reborn_count: 2, rating_possession: 'rainbow', class_emblem: { base: 5, medal: 5 } },
    preferences: { displayName: '祈☆Λzure鳥の詩', board: 'rainbow', avatar: 'avatar-blue-whale-reference', trophyId: null, hideFriendCode: true },
    scores,
    time: 1765252800000
  };
  const complexSong = jpCat.songs.find(s => /祈|創造|鳥の詩/.test(s.title)) || jpCat.songs[0];
  const songInfo = {
    song: complexSong,
    versionTitle: 'CHUNITHM X-VERSE-X',
    releaseDate: complexSong.release_date || '2025-07-17',
    recentVersions: [24000, 24500, 25000],
    recentConstants: { 0: [4.0, 4.0, 4.0], 1: [8.0, 8.0, 8.0], 2: [12.5, 12.5, 12.6], 3: [14.9, 14.9, 15.0], 4: [null, null, null] }
  };

  const challengeBoard = {
    no: 1, title: '祈りの課題 Set', startsAt: 1765252800000, endsAt: null, pickCount: 1, total: 2, own: null,
    songs: [{ id: complexSong.id, difficulty: 3, title: complexSong.title, level: '15', constant: 15 }],
    rows: [
      { rank: 1, name: '祈☆鳥の詩', avatar: '/theme/avatar-blue-whale-reference?head=1', frame: '', board: 'rainbow', score: 1009900, tier: 'SSS+', trophy: { id: 'xmas-crimson-holly-6', type: 'site_trophy', name: 'Holy Illumination', plateTone: 'xmas-crimson-holly-6' }, isMe: true },
      { rank: 2, name: '大肥鹅【匿名】', avatar: '/theme/avatar-blue-whale-reference?head=1', frame: '', board: 'none', score: null, tier: 'S', trophy: null, isMe: false }
    ]
  };

  const visualCases = [
    { name: 'b50-xvx', data: { spec: { kind: 'b50', region: 'jp', version: 25000, theme: 'xvx' }, account } },
    { name: 'b50-mystery', data: { spec: { kind: 'b50', region: 'jp', version: 25000, theme: 'mystery' }, account } },
    { name: 'combo-b200', data: { spec: { kind: 'combo', command: 'b200', sheetCount: 200, customLimit: 200, region: 'jp', version: 25000, theme: 'mate' }, account } },
    { name: 'op-paradiselost', data: { spec: { kind: 'op', level: '13+', region: 'jp', version: 25000, theme: 'paradiselost' }, account } },
    { name: 'level-mate', data: { spec: { kind: 'level', level: '14+', region: 'jp', version: 25000, difficulty: 3, theme: 'mate' }, account } },
    { name: 'constants-sun', data: { spec: { kind: 'constants', level: '14+', region: 'jp', version: 25000, difficulty: 3, theme: 'sun' }, account } },
    { name: 'help-mystery', data: { spec: { kind: 'help', group: true, region: 'cn', version: 24527, theme: 'mystery' }, account } },
    { name: 'song-cjk-symbols', data: { spec: { kind: 'song', songId: complexSong.id, songTitle: complexSong.title, region: 'jp', version: 25000, theme: 'crystal' }, account, songInfo } },
    { name: 'challenge-board-xvx', data: { spec: { kind: 'challenge-board', running: 1, detail: false, region: 'cn', version: 24527, theme: 'xvx' }, challengeBoards: [challengeBoard] } }
  ];

  // Compare decoded pixels inside browser canvas (no native sharp/pngjs dependency needed)
  async function compareJpegs(page, b64A, b64B) {
    return page.evaluate(async ({ a, b }) => {
      const decode = (b64) => new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error('Image decode failed'));
        img.src = 'data:image/jpeg;base64,' + b64;
      });
      const [ia, ib] = await Promise.all([decode(a), decode(b)]);
      if (ia.naturalWidth !== ib.naturalWidth || ia.naturalHeight !== ib.naturalHeight) {
        return { sameSize: false, wA: ia.naturalWidth, hA: ia.naturalHeight, wB: ib.naturalWidth, hB: ib.naturalHeight };
      }
      const w = ia.naturalWidth, h = ia.naturalHeight;
      const ca = document.createElement('canvas'); ca.width = w; ca.height = h;
      const cb = document.createElement('canvas'); cb.width = w; cb.height = h;
      const xa = ca.getContext('2d'); xa.drawImage(ia, 0, 0);
      const xb = cb.getContext('2d'); xb.drawImage(ib, 0, 0);
      const da = xa.getImageData(0, 0, w, h).data;
      const db = xb.getImageData(0, 0, w, h).data;
      let sumAbs = 0;
      let diffPx = 0;
      const totalPx = w * h;
      for (let i = 0; i < da.length; i += 4) {
        const dr = Math.abs(da[i] - db[i]);
        const dg = Math.abs(da[i + 1] - db[i + 1]);
        const db_ = Math.abs(da[i + 2] - db[i + 2]);
        sumAbs += dr + dg + db_;
        if (dr > 2 || dg > 2 || db_ > 2) diffPx += 1;
      }
      ca.width = 1; cb.width = 1;
      return {
        sameSize: true,
        width: w,
        height: h,
        mae: Number((sumAbs / (totalPx * 3)).toFixed(4)),
        diffRatioPct: Number(((diffPx / totalPx) * 100).toFixed(4))
      };
    }, { a: b64A, b: b64B });
  }

  const comparisons = [];
  for (const tc of visualCases) {
    await Promise.all([
      basePage.evaluate(() => window.__dcResetSeed(1337249)),
      leanPage.evaluate(() => window.__dcResetSeed(1337249))
    ]);
    const [baseOut, leanOut] = await Promise.all([
      basePage.evaluate(d => window.qq150BrowserRender({ preloadedData: d }), tc.data),
      leanPage.evaluate(d => window.qq150BrowserRender({ preloadedData: d }), tc.data)
    ]);
    const diff = await compareJpegs(leanPage, baseOut.base64, leanOut.base64);
    assert.equal(diff.sameSize, true, `${tc.name} dimensions diverged: ${JSON.stringify(diff)}`);
    assert.ok(diff.mae <= 1.0, `${tc.name} visual MAE too high (${diff.mae} > 1.0, diffRatio=${diff.diffRatioPct}%)`);
    comparisons.push({
      case: tc.name,
      width: diff.width,
      height: diff.height,
      baseBytes: Math.floor(baseOut.base64.length * 0.75),
      leanBytes: Math.floor(leanOut.base64.length * 0.75),
      mae: diff.mae,
      diffRatioPct: diff.diffRatioPct
    });
  }

  assert.deepEqual(baseErrors, [], `Baseline page errors: ${baseErrors.join('; ')}`);
  assert.deepEqual(leanErrors, [], `Lean shell page errors: ${leanErrors.join('; ')}`);
  console.log('PASS render-visual (baseline vs lean shell):', JSON.stringify(comparisons, null, 2));
} finally {
  await browser.close();
  await localAssets.stop();
  await preview.close();
  await fsp.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
}
