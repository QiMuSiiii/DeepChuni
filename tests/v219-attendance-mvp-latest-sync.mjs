import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash, randomBytes } from 'node:crypto';
import { chromium } from 'playwright';
import { previewServer } from './preview-server.mjs';

const OUT = '.work/validation/v219';
fs.mkdirSync(OUT, { recursive: true });
const server = await previewServer();

// Server contract: kind=latest must return the newest snapshot's complete changes array.
{
  const DB = server.DB;
  const uid = 'v218-att-user', sid = 'v218-att-source', token = randomBytes(32).toString('hex');
  const tokenHash = createHash('sha256').update(token).digest('hex');
  const now = Date.now();
  await DB.batch([
    DB.prepare('INSERT INTO users(id,username,display_name,password_hash,password_salt,created_at) VALUES(?,?,?,?,?,?)').bind(uid, uid, 'v218 attendance', 'h', 's', now),
    DB.prepare('INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,?)').bind(tokenHash, uid, now + 3600000),
    DB.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,synced_at) VALUES(?,?,'lxns','personal','v218-fc','{}','{}',?)").bind(sid, uid, now),
    DB.prepare('INSERT INTO source_snapshots(source_id,recorded_at,fingerprint,summary,changes,records) VALUES(?,?,?,?,?,?)').bind(sid, now - 60000, 'fp1', JSON.stringify({ rating: 17.0, op: 114000, played: 1000, fc: 10, aj: 5, ajc: 1, baseline: true }), '[]', '[]'),
    DB.prepare('INSERT INTO source_snapshots(source_id,recorded_at,fingerprint,summary,changes,records) VALUES(?,?,?,?,?,?)').bind(sid, now, 'fp2', JSON.stringify({ rating: 17.13, op: 115106.05, max: 120000, played: 1005, fc: 12, aj: 6, ajc: 2, baseline: false }), JSON.stringify([
      { id: 982, level_index: 3, before: 1005000, after: 1007000, beforeMark: null, afterMark: 'fullcombo', kind: 'changed' },
      { id: 76, level_index: 4, before: null, after: 1009000, beforeMark: null, afterMark: 'alljustice', kind: 'added' }
    ]), '[]')
  ]);
  const res = await fetch(server.url + '/api/sources/' + sid + '/growth?kind=latest', { headers: { Cookie: 'chuni_session=' + token } });
  assert.equal(res.status, 200, 'kind=latest status');
  const latest = await res.json();
  assert.equal(latest.snapshot?.rating, 17.13);
  assert.equal(latest.snapshot?.max, 120000);
  assert.equal(latest.previous?.rating, 17.0);
  assert.equal(latest.total, 2);
  assert.equal(latest.changes.length, 2);
  assert.equal(latest.changes[1].kind, 'added');
  assert.equal(latest.changes[1].after, 1009000);
  await DB.batch([
    DB.prepare('DELETE FROM source_snapshots WHERE source_id=?').bind(sid),
    DB.prepare('DELETE FROM sources WHERE id=?').bind(sid),
    DB.prepare('DELETE FROM sessions WHERE token_hash=?').bind(tokenHash),
    DB.prepare('DELETE FROM users WHERE id=?').bind(uid)
  ]);
  console.log('1. kind=latest contract PASS:', { snapshot: latest.snapshot.id, total: latest.total, changes: latest.changes.length });
}

const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(server.url, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => typeof current !== 'undefined' && Array.isArray(rows) && rows.length > 100 && typeof window.openAttendanceReport198 === 'function');

  const picks = await page.evaluate(() => rows
    .filter(r => r.level_index === 3 && Number.isFinite(r.constant) && Number.isFinite(r.originalScore ?? r.score ?? 0))
    .slice(0, 8)
    .map(r => ({ id: r.id, title: r.title, constant: r.constant, score: 1008000 + (r.id % 700) })));

  const changes = picks.map((r, i) => ({
    id: r.id,
    level_index: 3,
    before: r.score - (1200 + i * 60),
    after: r.score,
    beforeMark: i % 3 === 0 ? 'fullcombo' : null,
    afterMark: i < 2 ? 'alljustice' : (i % 3 === 0 ? 'fullcombo' : null),
    kind: 'changed'
  }));
  const payload = {
    snapshot: { id: 8888, time: Date.now(), rating: 17.13, op: 115106.05, max: 120000, played: 1495, fc: 100, aj: 50, ajc: 10, baseline: false, partial: false },
    previous: { rating: 17.10, op: 115000.00 },
    changes,
    total: changes.length
  };

  await page.route('**/api/sources/mock-att-218/growth?kind=latest*', route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(payload) }));
  await page.evaluate(() => { current = { ...current, sourceId: 'mock-att-218', key: 'mock-att-218', meta: { ...(current.meta || {}), provider: 'Mock 云端' } }; });

  await page.evaluate(() => window.openAttendanceReport198());
  await page.waitForSelector('#attendanceDialog198[open] .att198-item', { timeout: 15000 });
  await page.waitForSelector('#attPreviewHost198 img.insight198-preview-img', { timeout: 15000 });

  const report = await page.evaluate(() => {
    const dlg = document.querySelector('#attendanceDialog198');
    const items = [...dlg.querySelectorAll('.att198-item')];
    return {
      titles: items.map(x => x.querySelector('.att198-item-main b')?.textContent.trim()),
      ids: items.map(x => x.dataset.attOpen),
      count: items.length,
      title: dlg.querySelector('.dialoghead h2')?.textContent || '',
      kpis: [...dlg.querySelectorAll('.gr-strip > div')].map(x => x.textContent.replace(/\s+/g, ' ').trim()),
      img: (() => { const img = dlg.querySelector('#attPreviewHost198 img'); return img ? { w: img.naturalWidth, h: img.naturalHeight } : null; })(),
      toolboxTrophy: null,
      toolboxIntel: null
    };
  });

  assert.equal(report.count, 8, 'attendance list must contain exactly the 8 charts of the latest snapshot');
  assert.deepEqual(report.ids.map(x => x.split(':')[0]).sort(), picks.map(p => String(p.id)).sort(), 'attendance list must not include charts outside the latest snapshot');
  const expectedMvp = await page.evaluate(({ picks }) => picks
    .map(p => ({ id: p.id, rating: rating(p.constant, p.score, constantVersion) }))
    .sort((a, b) => b.rating - a.rating)[0].id, { picks });
  const starredId = await page.evaluate(() => {
    const star = [...document.querySelectorAll('#attendanceDialog198 .att198-item')].find(x => x.querySelector('.att198-item-main b')?.textContent.trim().startsWith('★'));
    return star?.dataset.attOpen?.split(':')[0] || null;
  });
  assert.equal(starredId, String(expectedMvp), 'MVP must be the chart with the highest single-chart rating');
  assert.match(report.title, /^\d+月\d+日 周. \d\d:\d\d$/, 'the title says when the sync was: ' + report.title);
  assert.ok(report.kpis.some(t => /^更新谱面\s*8/.test(t)), 'KPI must show latest record chart count: ' + JSON.stringify(report.kpis));
  assert.ok(report.img && report.img.w === 1080 && report.img.h >= 1000, '1080px attendance card generated');

  await page.screenshot({ path: `${OUT}/attendance-latest-sync-1440.png` });

  // Duplicate toolbox entries must be gone even after the encyclopedia lazy chunk registers its fallback entries.
  await page.evaluate(() => { document.querySelector('#attendanceDialog198')?.close(); });
  await page.evaluate(async () => { if (typeof ensureChunk198 === 'function') await ensureChunk198('encyclopedia'); });
  const toolbox = await page.evaluate(() => ({
    trophy: HOME_TOOL_LIST.filter(t => t.label === '称号查询').map(t => t.id),
    intel: HOME_TOOL_LIST.filter(t => t.label === '乐曲情报').map(t => t.id)
  }));
  assert.deepEqual(toolbox.trophy, ['trophyGuide158'], '称号查询 must appear exactly once in HOME_TOOL_LIST: ' + JSON.stringify(toolbox.trophy));
  assert.deepEqual(toolbox.intel, ['songIntel158'], '乐曲情报 must appear exactly once in HOME_TOOL_LIST: ' + JSON.stringify(toolbox.intel));

  // Opening the toolbox must render one card per feature.
  await page.evaluate(() => { if (typeof openToolboxDialog === 'function') openToolboxDialog(); });
  await page.waitForSelector('#toolboxDialog[open] [data-toolbox-id="trophyGuide158"]', { timeout: 8000 });
  const cards = await page.evaluate(() => ({
    trophy: document.querySelectorAll('#toolboxDialog [data-toolbox-id="trophyGuide158"]').length,
    intel: document.querySelectorAll('#toolboxDialog [data-toolbox-id="songIntel158"]').length,
    legacyTrophy: document.querySelectorAll('#toolboxDialog [data-toolbox-id="trophy-guide"]').length,
    legacyIntel: document.querySelectorAll('#toolboxDialog [data-toolbox-id="song-intel"]').length
  }));
  assert.deepEqual(cards, { trophy: 1, intel: 1, legacyTrophy: 0, legacyIntel: 0 }, 'toolbox duplicate cards must be removed: ' + JSON.stringify(cards));
  await page.screenshot({ path: `${OUT}/toolbox-dedup-1440.png` });

  assert.deepEqual(errors, [], 'no page errors');
  console.log('PASS v219-attendance-mvp-latest-sync: latest snapshot charts only, highest-rating MVP, 1080px card, toolbox trophy/intel dedup verified.');
} finally {
  await browser.close();
  await server.close();
}
