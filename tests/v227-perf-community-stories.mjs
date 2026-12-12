import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright';
import { DatabaseSync } from 'node:sqlite';
import workerApp, { refreshCommunityBucketsScheduled227 } from '../worker/index.js';
import { previewServer } from './preview-server.mjs';

const ARTIFACT_DIR = process.env.V227_SCREENSHOT_DIR || '';

// ---------------------------------------------------------------------------
// Part 1: R2 Pre-Aggregated Community Buckets — 100% Exact Parity vs Live SQL
// ---------------------------------------------------------------------------
function makeD1Adapter(sqlite) {
  return {
    prepare(sql) {
      return {
        bind(...args) {
          return {
            async first() {
              const row = sqlite.prepare(sql).get(...args);
              return row ?? null;
            },
            async all() {
              const results = sqlite.prepare(sql).all(...args);
              return { results };
            },
            async run() {
              const info = sqlite.prepare(sql).run(...args);
              return { success: true, meta: { changes: info.changes } };
            }
          };
        }
      };
    }
  };
}

function makeMemoryR2() {
  const store = new Map();
  return {
    store,
    async put(key, value, opts = {}) {
      const buf = value instanceof ArrayBuffer
        ? new Uint8Array(value.slice(0))
        : (typeof value === 'string' ? new TextEncoder().encode(value) : new Uint8Array(value));
      store.set(key, { bytes: buf, httpMetadata: opts.httpMetadata || {} });
    },
    async get(key) {
      const hit = store.get(key);
      if (!hit) return null;
      return {
        httpMetadata: hit.httpMetadata,
        body: new Blob([hit.bytes]).stream(),
        async arrayBuffer() { return hit.bytes.buffer.slice(hit.bytes.byteOffset, hit.bytes.byteOffset + hit.bytes.byteLength); },
        async json() { return JSON.parse(new TextDecoder().decode(hit.bytes)); }
      };
    }
  };
}

async function testCommunityBucketsExactness() {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec(`
    CREATE TABLE sources (id TEXT PRIMARY KEY, payload TEXT);
    CREATE TABLE samples (
      sample_key TEXT PRIMARY KEY,
      source_id TEXT,
      version INTEGER,
      rating REAL,
      rating_band INTEGER,
      submitted_at INTEGER
    );
    CREATE TABLE sample_charts (
      sample_key TEXT,
      song_id INTEGER,
      difficulty INTEGER,
      score INTEGER,
      rank TEXT,
      lamp TEXT,
      in_best INTEGER
    );
    CREATE TABLE read_cache99 (
      cache_key TEXT PRIMARY KEY,
      generation TEXT,
      payload TEXT,
      expires_at INTEGER,
      created_at INTEGER
    );
  `);

  // Edge-case player ratings covering exact boundaries 16.49, 16.50, 16.51, 16.59, 16.60, 17.00, 17.50, 17.70, 17.71
  const players = [
    ['p1', 16.49, 16, 1700000100000],
    ['p2', 16.50, 16, 1700000200000],
    ['p3', 16.50, 16, 1700000300000],
    ['p4', 16.50, 16, 1700000400000],
    ['p5', 16.51, 16, 1700000500000],
    ['p6', 16.59, 16, 1700000600000],
    ['p7', 16.60, 16, 1700000700000],
    ['p8', 17.00, 17, 1700000800000],
    ['p9', 17.50, 17, 1700000900000],
    ['p10', 17.70, 17, 1700001000000],
    ['p11', 17.71, 17, 1700001100000]
  ];
  const insS = sqlite.prepare('INSERT INTO samples(sample_key,source_id,version,rating,rating_band,submitted_at) VALUES (?,?,24000,?,?,?)');
  const insC = sqlite.prepare('INSERT INTO sample_charts(sample_key,song_id,difficulty,score,rank,lamp,in_best) VALUES (?,?,?,?,?,?,?)');
  // rating_band is floor(rating*2)/2 since v265 (0.5 wide); derive it instead of the old 1.0-wide value.
  for (const [k, r, , ts] of players) {
    insS.run(k, k, r, Math.floor(r * 2) / 2, ts);
    // Song 101 diff 3: played by everyone with varied scores/lamps
    const sc = k === 'p10' ? 1010000 : k === 'p2' ? 1009100 : k === 'p5' ? 1007800 : 1004000;
    const rank = sc >= 1009000 ? 'sssp' : sc >= 1007500 ? 'sss' : 'ssp';
    const lamp = sc === 1010000 ? 'alljusticecritical' : sc >= 1009000 ? 'alljustice' : 'fullcombo';
    insC.run(k, 101, 3, sc, rank, lamp, sc >= 1007500 ? 1 : 0);
    // Song 202 diff 4: played only by p2 (16.50), p6 (16.59), p10 (17.70) => 1 player per bucket, 3 across [16.5, 17.7]!
    if (['p2', 'p6', 'p10'].includes(k)) {
      insC.run(k, 202, 4, 1008500, 'sss', 'alljustice', 1);
    }
    // Song 303 diff 3: score < 950000 must be excluded
    insC.run(k, 303, 3, 940000, 'aaa', 'clear', 0);
  }

  const db = makeD1Adapter(sqlite);
  const r2 = makeMemoryR2();
  const buildInfo = await refreshCommunityBucketsScheduled227({ DB: db, SOCIAL_IMAGES: r2 }, 24000);
  assert.equal(buildInfo.ok, true);
  assert.equal(buildInfo.totalSamples, 11);
  assert.ok(r2.store.has('statistics/community/buckets-v227-24000.json.gz'));
  assert.ok(r2.store.has('statistics/community/buckets-v227-latest.json.gz'));

  const sortCharts = (arr, compact) => [...arr].sort((a, b) => {
    const ka = compact ? `${a[0]}:${a[1]}` : `${a.id}:${a.difficulty}`;
    const kb = compact ? `${b[0]}:${b[1]}` : `${b.id}:${b.difficulty}`;
    return ka.localeCompare(kb);
  });

  const cases = [
    { qs: 'version=24000&ratingMin=16.5&ratingMax=17.7&format=compact', compact: true, expectR2: true, expectSamples: 9, expectSongs: 2 },
    { qs: 'version=24000&ratingMin=16.5&ratingMax=17.7', compact: false, expectR2: true, expectSamples: 9, expectSongs: 2 },
    { qs: 'version=24000&ratingMin=16.5&ratingMax=16.5&format=compact', compact: true, expectR2: true, expectSamples: 3, expectSongs: 1 },
    { qs: 'version=24000&band=16.5&format=compact', compact: true, expectR2: true, expectSamples: 6, expectSongs: 1 },
    { qs: 'version=24000&format=compact', compact: true, expectR2: true, expectSamples: 11, expectSongs: 2 },
    { qs: 'version=24527&ratingMin=16.5&ratingMax=17.7&format=compact', compact: true, expectR2: true, expectSamples: 9, expectSongs: 2 },
    { qs: 'version=24000&ratingMin=16.51&ratingMax=17.70&format=compact', compact: true, expectR2: false, expectSamples: 6, expectSongs: 1 }
  ];

  for (const tc of cases) {
    const url = 'https://deepchuni.xyz/api/community?' + tc.qs;
    const resR2 = await workerApp.fetch(new Request(url), { DB: db, SOCIAL_IMAGES: r2 }, { waitUntil() {} });
    const resSql = await workerApp.fetch(new Request(url), { DB: db }, { waitUntil() {} });
    assert.equal(resR2.status, 200);
    assert.equal(resSql.status, 200);
    const src = resR2.headers.get('X-Community-Source') || '';
    if (tc.expectR2) {
      assert.ok(src.startsWith('r2-buckets'), `Expected r2-buckets for ${tc.qs}, got ${src}`);
    } else {
      assert.ok(src.startsWith('d1-'), `Expected d1 fallback for ${tc.qs}, got ${src}`);
    }
    const jR2 = await resR2.json();
    const jSql = await resSql.json();
    assert.equal(jR2.sampleCount, tc.expectSamples, `sampleCount mismatch on ${tc.qs}`);
    assert.equal(jR2.sampleCount, jSql.sampleCount, `R2 vs SQL sampleCount mismatch on ${tc.qs}`);
    assert.equal(jR2.updatedAt, jSql.updatedAt, `R2 vs SQL updatedAt mismatch on ${tc.qs}`);
    assert.equal(jR2.version, jSql.version, `R2 vs SQL version mismatch on ${tc.qs}`);
    const cR2 = sortCharts(jR2.charts, tc.compact);
    const cSql = sortCharts(jSql.charts, tc.compact);
    assert.equal(cR2.length, tc.expectSongs, `chart count mismatch on ${tc.qs}`);
    assert.deepEqual(cR2, cSql, `R2 vs SQL chart tuple mismatch on ${tc.qs}`);
  }
  console.log('PASS Part 1: R2 pre-aggregated community buckets match SQLite 100% across all 7 boundary/band/fallback cases!');
}

// ---------------------------------------------------------------------------
// Part 2 & 3: Larva 8-Chapter Story Archive + Perf/Zero-Flicker Browser Audit
// ---------------------------------------------------------------------------
async function testBrowserPerfAndStories() {
  const srv = await previewServer();
  const browser = await chromium.launch({ headless: true });
  try {
    if (ARTIFACT_DIR) await fs.mkdir(ARTIFACT_DIR, { recursive: true });

    // Verify story index API reports Larva epCount=8
    const idxRes = await fetch(srv.url + '/asset/chunithm-story-index');
    assert.equal(idxRes.status, 200);
    const storyIndex = await idxRes.json();
    const larvaIdx = storyIndex.stories.find(s => s.id === 'metaverse/Cross-the-Verse/larva');
    assert.ok(larvaIdx, 'Larva must exist in story index');
    assert.equal(larvaIdx.epCount, 8, 'Larva index epCount must be 8');

    for (const theme of ['xvx', 'luminous']) {
      for (const vp of [{ name: 'mobile390', width: 390, height: 844 }, { name: 'desktop1440', width: 1440, height: 900 }]) {
        const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
        await ctx.addInitScript((th) => {
          try { localStorage.setItem('chuni-art-theme', th); } catch {}
        }, theme);
        const page = await ctx.newPage();
        await page.goto(srv.url, { waitUntil: 'domcontentloaded' });
        await page.waitForSelector('#profilePage .player-home', { timeout: 12000 });
        await page.waitForTimeout(550);

        const audit = async (label) => page.evaluate((lbl) => {
          const els = [...document.querySelectorAll('*')];
          let bf = 0, wc = 0, blur = 0, dsRank = 0, cvAuto = 0;
          const bfList = [], wcList = [];
          for (const el of els) {
            const cs = getComputedStyle(el);
            if (cs.display === 'none' || cs.visibility === 'hidden') continue;
            const r = el.getBoundingClientRect();
            if (r.width === 0 && r.height === 0) continue;
            const id = el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/).slice(0,2).join('.') : '');
            if (cs.backdropFilter && cs.backdropFilter !== 'none') { bf++; bfList.push(id + '(' + cs.backdropFilter + ')'); }
            if (cs.willChange && cs.willChange !== 'auto') { wc++; wcList.push(id + '(' + cs.willChange + ')'); }
            if (cs.filter && cs.filter.includes('blur')) blur++;
            if (el.classList?.contains('rankimg') && cs.filter && cs.filter.includes('drop-shadow')) dsRank++;
            if (cs.contentVisibility === 'auto') cvAuto++;
          }
          const running = document.getAnimations ? document.getAnimations().filter(a => a.playState === 'running').map(a => a.animationName || 'waapi') : [];
          const badAnim = running.filter(n => /prism-flow68|prism-light68|trophyPrismFlow108|xvx205-orbit-drift/.test(n));
          return { lbl, bf, wc, blur, dsRank, cvAuto, runningCount: running.length, badAnim, bfList, wcList };
        }, label);

        const measureScroll = async () => page.evaluate(async () => {
          const frames = [];
          let last = performance.now();
          let done = false;
          let sawScrollingClass = false;
          const tick = (now) => {
            frames.push(now - last);
            last = now;
            if (document.body.classList.contains('is-scrolling227')) sawScrollingClass = true;
            if (!done) requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
          for (let i = 0; i < 24; i++) {
            window.scrollBy(0, 180);
            await new Promise(r => setTimeout(r, 16));
          }
          done = true;
          await new Promise(r => setTimeout(r, 220));
          const settledClean = !document.body.classList.contains('is-scrolling227');
          window.scrollTo(0, 0);
          await new Promise(r => setTimeout(r, 180));
          const sorted = [...frames].sort((a, b) => a - b);
          return {
            frames: frames.length,
            p50: +sorted[Math.floor(sorted.length * 0.5)].toFixed(1),
            p95: +sorted[Math.floor(sorted.length * 0.95)].toFixed(1),
            max: +sorted[sorted.length - 1].toFixed(1),
            jank: frames.filter(f => f > 24).length,
            sawScrollingClass,
            settledClean
          };
        });

        const homeStats = await audit('home');
        const homeScroll = await measureScroll();
        assert.equal(homeStats.bf, 0, `${theme}/${vp.name} home bfList=${homeStats.bfList}`);
        assert.equal(homeStats.wc, 0, `${theme}/${vp.name} home wcList=${homeStats.wcList}`);
        assert.equal(homeStats.badAnim.length, 0, `${theme}/${vp.name} home badAnim=${homeStats.badAnim}`);
        assert.equal(homeScroll.settledClean, true, `${theme}/${vp.name} is-scrolling227 must clear after idle`);

        if (ARTIFACT_DIR) {
          await page.screenshot({ path: path.join(ARTIFACT_DIR, `home_${theme}_${vp.name}.png`) });
        }

        await page.click('[data-tab="records"]');
        await page.waitForSelector('#cards .scorecard', { timeout: 10000 });
        await page.waitForTimeout(300);
        const recStats = await audit('records');
        const recScroll = await measureScroll();
        assert.equal(recStats.bf, 0, `${theme}/${vp.name} records bfList=${recStats.bfList}`);
        assert.equal(recStats.wc, 0, `${theme}/${vp.name} records wcList=${recStats.wcList}`);
        assert.equal(recStats.dsRank, 0, `${theme}/${vp.name} records must have 0 drop-shadow on rankimg`);
        assert.equal(recStats.badAnim.length, 0, `${theme}/${vp.name} records badAnim=${recStats.badAnim}`);
        assert.ok(recStats.cvAuto >= 10, `${theme}/${vp.name} records below-the-fold content-visibility:auto expected >=10, got ${recStats.cvAuto}`);
        assert.equal(recScroll.sawScrollingClass, true, `${theme}/${vp.name} records must activate is-scrolling227 during scroll`);
        assert.equal(recScroll.settledClean, true, `${theme}/${vp.name} records must clear is-scrolling227 after scroll`);

        if (ARTIFACT_DIR && theme === 'xvx') {
          await page.screenshot({ path: path.join(ARTIFACT_DIR, `records_${theme}_${vp.name}.png`) });
        }

        console.log(`PERF ${theme}/${vp.name} HOME:`, JSON.stringify(homeStats), 'SCROLL:', JSON.stringify(homeScroll));
        console.log(`PERF ${theme}/${vp.name} REC:`, JSON.stringify(recStats), 'SCROLL:', JSON.stringify(recScroll));

        // Verify Larva 8-chapter Story Archive UI on luminous mobile390 & xvx desktop1440
        if ((theme === 'luminous' && vp.name === 'mobile390') || (theme === 'xvx' && vp.name === 'desktop1440')) {
          await page.evaluate(async () => {
            if (typeof ensureChunkLoaded198 === 'function') await ensureChunkLoaded198('stories');
            if (typeof openStoryArchive139 === 'function') await openStoryArchive139('metaverse/Cross-the-Verse/larva');
          });
          await page.waitForSelector('#storyArchiveDialog139[open] .story-ep-tab139', { timeout: 12000 });
          const epTabs = await page.evaluate(() => [...document.querySelectorAll('#storyArchiveDialog139 .story-ep-tab139')].map(b => b.textContent.trim()));
          assert.equal(epTabs.length, 8, `Larva must render 8 episode tabs, got ${JSON.stringify(epTabs)}`);

          // Check Episode 5 (index 4): must NOT contain EPISODE6/7/8
          await page.click('#storyArchiveDialog139 .story-ep-tab139[data-story-ep="4"]');
          await page.waitForTimeout(150);
          const ep5 = await page.evaluate(() => ({
            head: document.querySelector('#storyArchiveDialog139 .story-ep-header139')?.textContent?.trim() || '',
            body: document.querySelector('#storyArchiveDialog139 .story-ep-body139')?.textContent?.trim() || ''
          }));
          assert.ok(ep5.head.includes('红色闪光'), `Ep5 head=${ep5.head}`);
          assert.ok(!ep5.body.includes('EPISODE6') && !ep5.body.includes('EPISODE7') && !ep5.body.includes('EPISODE8'), 'Episode 5 body must NOT contain EPISODE6/7/8!');

          // Check Episode 6 (index 5)
          await page.click('#storyArchiveDialog139 .story-ep-tab139[data-story-ep="5"]');
          await page.waitForTimeout(150);
          const ep6 = await page.evaluate(() => ({
            head: document.querySelector('#storyArchiveDialog139 .story-ep-header139')?.textContent?.trim() || '',
            body: document.querySelector('#storyArchiveDialog139 .story-ep-body139')?.textContent?.trim() || ''
          }));
          assert.ok(ep6.head.includes('EPISODE6') && ep6.head.includes('胜利的突破口'), `Ep6 head=${ep6.head}`);
          assert.ok(ep6.body.includes('海伯里昂') && !ep6.body.includes('EPISODE7'), 'Ep6 body invalid');

          if (ARTIFACT_DIR) {
            await page.screenshot({ path: path.join(ARTIFACT_DIR, `story_larva_ep6_${theme}_${vp.name}.png`) });
          }

          // Check Episode 7 (index 6) and Episode 8 (index 7)
          await page.click('#storyArchiveDialog139 .story-ep-tab139[data-story-ep="6"]');
          await page.waitForTimeout(120);
          const ep7Head = await page.textContent('#storyArchiveDialog139 .story-ep-header139');
          assert.ok(ep7Head.includes('EPISODE7') && ep7Head.includes('最糟糕，却也是最好的时机'), `Ep7 head=${ep7Head}`);

          await page.click('#storyArchiveDialog139 .story-ep-tab139[data-story-ep="7"]');
          await page.waitForTimeout(120);
          const ep8Head = await page.textContent('#storyArchiveDialog139 .story-ep-header139');
          const ep8Body = await page.textContent('#storyArchiveDialog139 .story-ep-body139');
          assert.ok(ep8Head.includes('EPISODE8') && ep8Head.includes('少女的梦坠入大地'), `Ep8 head=${ep8Head}`);
          assert.ok(ep8Body.includes('摧毁了海伯利安号一个浮游装置后'), 'Ep8 body invalid');

          console.log(`PASS Larva 8-chapter UI verified on ${theme}/${vp.name}: tabs=${epTabs.length} (${epTabs.join(' | ')})`);
        }
        await ctx.close();
      }
    }
  } finally {
    await browser.close();
    await srv.close();
  }
}

await testCommunityBucketsExactness();
await testBrowserPerfAndStories();
console.log('ALL v227 VERIFICATION CHECKS PASSED!');
