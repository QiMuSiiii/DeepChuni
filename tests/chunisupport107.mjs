import assert from 'node:assert/strict';
import worker from '../worker/index.js';

const band = (label, players) => ({
  rating_band: label,
  rank: {aaal: 1, s: 2, sp: 3, ss: 4, ssp: 5, sss: 6, sssp: 7, max: 8},
  combo: {none: 9, fc: 8, aj: 7, ajc: 6},
  clear: {failed: 0, clear: 1, hard: 2, brave: 3, absolute: 4, catastrophy: 5},
  average_score: 1000000,
  median_score: 1000001,
  player_count: players
});
const fixture = {stats: [band('ALL', 36), band('17.0', 12)]};
const originalFetch = globalThis.fetch;
const calls = [];
globalThis.fetch = async (url, init = {}) => {
  calls.push({url: String(url), headers: init.headers || {}});
  return new Response(JSON.stringify(fixture), {status: 200, headers: {'Content-Type': 'application/json'}});
};

const endpoint = 'https://chunisupport.test/api/community/chunisupport';
const call = (query, env = {}) => worker.fetch(new Request(endpoint + query), env);

try {
  const response = await call('?songId=1091&difficulty=3');
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('cache-control'), 'public,max-age=3600');
  const body = await response.json();
  assert.equal(body.songId, '1091');
  assert.equal(body.difficulty, 3);
  assert.equal(body.source, 'chunisupport');
  assert.equal(body.bands.length, 2);
  assert.equal(body.bands[0].rating_band, 'ALL');
  assert.match(body.sourceUrl, /chunisupport\.net\/songs\/1091\/chart-detail/);
  assert.equal(calls.length, 1, 'cold request hits the public stats endpoint once');
  assert.match(calls[0].url, /^https:\/\/api\.chunisupport\.net\/internal\/songs\/[0-9a-f]{16}\/stats\/master$/);
  assert.equal(calls[0].headers.Authorization, undefined);

  const cached = await call('?songId=1091&difficulty=3');
  assert.equal(cached.status, 200);
  assert.equal(calls.length, 1, 'second request is served from the in-memory cache');

  const invalid = await call('?songId=1091&difficulty=9');
  assert.equal(invalid.status, 400);
  const missing = await call('?songId=999999&difficulty=3');
  assert.equal(missing.status, 404);

  const withToken = await call('?songId=2652&difficulty=2', {CHUNISUPPORT_TOKEN: 'fixture-token'});
  assert.equal(withToken.status, 200);
  assert.equal(calls.length, 2);
  assert.match(calls[1].url, /^https:\/\/api\.chunisupport\.net\/v1\/songs\/[0-9a-f]{16}\/stats\/expert$/);
  assert.equal(calls[1].headers.Authorization, 'Bearer fixture-token');

  const bandResponse = await call('?band=16.5');
  assert.equal(bandResponse.status, 200);
  const bandBody = await bandResponse.json();
  assert.equal(bandBody.band, '16.5');
  assert.ok(bandBody.updatedAt, 'snapshot timestamp exposed');
  assert.ok(bandBody.charts.length > 100, 'snapshot band rows');
  assert.ok(bandBody.charts.every(c => c.players > 0 && Number.isFinite(c.avg)));
  const allResponse = await call('?band=all');
  assert.equal(allResponse.status, 200);
  const allBody = await allResponse.json();
  assert.equal(allBody.band, 'all');
  assert.equal(allBody.charts.length, bandBody.charts.length, 'all bands keep the same chart pool');
  assert.ok(allBody.charts.every(c => c.players >= 0 && Number.isFinite(c.avg)), 'all-band aggregate is normalized');
  const widest = allBody.charts.map(c => c.players).sort((x, y) => y - x)[0];
  assert.ok(widest > bandBody.charts.map(c => c.players).sort((x, y) => y - x)[0], 'all bands cover more players than a single band');
  assert.equal((await call('?band=16.55')).status, 400);

  console.log('PASS chunisupport107: id/difficulty mapping, normalized stats, cache and token branch');
} finally {
  globalThis.fetch = originalFetch;
}
