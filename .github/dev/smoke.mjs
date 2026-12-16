import assert from 'node:assert/strict';
import { setTimeout as sleep } from 'node:timers/promises';

const sha = process.env.GITHUB_SHA;
assert.match(sha, /^[0-9a-f]{40}$/);
async function check(path, status = 200) {
  const response = await fetch('https://dev.deepchuni.xyz' + path, {
    cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(10000)
  });
  assert.equal(response.status, status, path + ' HTTP ' + response.status);
  assert.equal(response.headers.get('x-deepchuni-dev'), sha, path + ' pending deploy');
  return path === '/' ? response.text() : response.json();
}

for (let attempt = 1; ; attempt++) {
  try {
    assert.equal((await check('/healthz')).status, 'ok');
    assert.match(await check('/'), /<title>【测试站】/);
    const info = await check('/api/build');
    assert.ok(info.version);
    assert.equal((await check('/api/session')).user, null);
    await check('/api/qq-bot/connection', 403);
    await check('/api/oauth/lxns/start', 403);
    console.log('Verified dev.deepchuni.xyz', info.version, sha);
    break;
  } catch (error) {
    if (attempt >= 24) throw error;
    console.log('Waiting for DNS, TLS and the development Worker', attempt, error.message);
    await sleep(5000);
  }
}
