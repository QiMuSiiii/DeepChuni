import assert from 'node:assert/strict';
import { setTimeout as sleep } from 'node:timers/promises';

const sha = process.env.GITHUB_SHA;
assert.match(sha, /^[0-9a-f]{40}$/);

async function check(path, status = 200, { method = 'GET', body, headers: reqHeaders = {}, text = false } = {}) {
  const response = await fetch('https://dev.deepchuni.xyz' + path, {
    method,
    headers: reqHeaders,
    body,
    cache: 'no-store',
    redirect: 'error',
    signal: AbortSignal.timeout(12000)
  });
  assert.equal(response.status, status, path + ' HTTP ' + response.status);
  assert.equal(response.headers.get('x-deepchuni-dev'), sha, path + ' pending deploy');
  assert.equal(response.headers.get('x-robots-tag'), 'noindex, nofollow', path + ' missing noindex');
  return text ? response.text() : response.json();
}

for (let attempt = 1; ; attempt++) {
  try {
    assert.equal((await check('/healthz')).status, 'ok');
    const home = await check('/', 200, { text: true });
    assert.match(home, /<title>【测试站】/);
    assert.match(home, /name="robots" content="noindex, nofollow"/);
    const robots = await check('/robots.txt', 200, { text: true });
    assert.match(robots, /Disallow:\s*\//);
    const info = await check('/api/build');
    assert.ok(info.version);
    const sess = await check('/api/session');
    assert.equal(sess.user, null);
    assert.equal(sess.devSite, true);
    assert.equal(sess.devHandoffEnabled, true);

    // Real public mirror + supplementary synthetic seed checks
    const lb = await check('/api/leaderboard?type=op');
    assert.ok(Array.isArray(lb.rows) && lb.rows.length > 0, 'Expected populated dev leaderboard');
    const fitted = await check('/api/fitted-constants');
    assert.ok(fitted?.m && Object.keys(fitted.m).length > 0, 'Expected fitted constants');
    const showcase = await check('/u/dev-rival-ace', 200, { text: true });
    assert.match(showcase, /DevRivalAce/);

    // Blocked production integrations must remain 403
    await check('/api/qq-bot/connection', 403);
    await check('/api/partner/v1/event', 403);
    await check('/api/internal/render-assets/a', 403);
    await check('/api/direct-sync/cloud-ticket', 403, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
    await check('/api/sources', 403, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mode: 'rinnet', token: '123456' }) });

    console.log('Verified dev.deepchuni.xyz', info.version, sha, 'lbRows=' + lb.rows.length);
    break;
  } catch (error) {
    if (attempt >= 24) throw error;
    console.log('Waiting for DNS, TLS and the development Worker', attempt, error.message);
    await sleep(5000);
  }
}
