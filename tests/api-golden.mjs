// Tests for scripts/api-golden.mjs: comparison and determinism helpers, plus real runs of the worker.
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { REPO_ROOT, composeInMemory } from '../scripts/dx-runtime.mjs';
import { compareTranscripts, installDeterminism, maskRelease, parseArgs, releaseMasks, runScenario, statusDrift } from '../scripts/api-golden.mjs';
import { SCENARIO } from '../scripts/api-golden-scenario.mjs';
import { localDB } from '../scripts/local-db.mjs';
import { jacketAssets90 } from '../scripts/jacket-assets90.mjs';

// compareTranscripts: identical, changed field, changed status, missing step.
const t = (status, json, outbound = []) => [{ name: 'a', request: 'GET /a', status, headers: {}, body: { json }, outbound }];
assert.equal(compareTranscripts(t(200, { x: 1 }), t(200, { x: 1 })).identical, true);
const changed = compareTranscripts(t(200, { x: 1, y: [1, 2] }), t(200, { x: 2, y: [1] }));
assert.equal(changed.identical, false);
assert.deepEqual(changed.diffs[0].changes.map((c) => c.at), ['.body.json.x', '.body.json.y[1]']);
assert.deepEqual(compareTranscripts(t(200, {}), t(404, {})).diffs[0].changes, [{ at: '.status', before: '200', after: '404' }]);
assert.equal(compareTranscripts(t(200, {}, ['GET https://a']), t(200, {}, ['GET https://b'])).diffs.length, 1, 'outbound calls are compared');
assert.equal(compareTranscripts(t(200, {}), []).diffs.length, 1, 'a missing step is a difference');
assert.equal(compareTranscripts(t(200, { a: 1, b: 2 }), t(200, { b: 2, a: 1 })).identical, true, 'JSON key order is not a difference');
assert.equal(compareTranscripts(t(200, [1, 2]), t(200, [2, 1])).identical, false, 'array order is');
const many = compareTranscripts(t(200, Object.fromEntries([...Array(30).keys()].map((k) => [k, k]))), t(200, {}));
assert.equal(many.diffs[0].total, 30, 'every change is counted');
assert.equal(many.diffs[0].changes.length, 12, 'only the first ones are listed');

// releaseMasks: version and build hashes masked anywhere, date only as a whole string.
{
  const masks = releaseMasks({ version: 'v7', date: '2030-01-01' }, { appRevision: '0123456789abcdef', chunkJsRevs: { mp: 'fedcba9876543210' }, renderProtocolVersion: 1, note: 'not-a-hash' });
  assert.deepEqual(masks.map((m) => m.label), ['version', 'date', 'appRevision', 'chunkJsRevs.mp']);
  assert.deepEqual(
    maskRelease({ etag: '"0123456789abcdef-x"', url: '/mp.js?v=fedcba9876543210', v: 'build v7', d: '2030-01-01', since: 'on 2030-01-01', n: [1] }, masks),
    { etag: '"<appRevision>-x"', url: '/mp.js?v=<chunkJsRevs.mp>', v: 'build <version>', d: '<date>', since: 'on 2030-01-01', n: [1] },
  );
}

// statusDrift: a step that returns something other than its expected status is reported.
assert.deepEqual(statusDrift([{ name: 'a', status: 404 }], [{ name: 'a', expect: 200 }]), [{ name: 'a', expect: 200, got: 404 }]);
assert.deepEqual(statusDrift([{ name: 'a', status: 200 }], [{ name: 'a', expect: 200 }]), []);
assert.ok(SCENARIO.every((s) => Number.isInteger(s.expect)), 'every step states its expected status');

// installDeterminism: frozen time and seeded randomness, fully restored afterwards.
{
  const realDate = Date, realRandom = Math.random;
  let restore = installDeterminism(7);
  const first = [Date.now(), new Date().toISOString(), Math.random(), crypto.randomUUID(), [...crypto.getRandomValues(new Uint8Array(4))]];
  assert.ok(new Date() instanceof realDate);
  assert.equal(new Date(0).toISOString(), '1970-01-01T00:00:00.000Z', 'explicit dates are untouched');
  assert.equal(typeof Date(), 'string');
  assert.equal(performance.now(), 0);
  restore();
  restore = installDeterminism(7);
  const second = [Date.now(), new Date().toISOString(), Math.random(), crypto.randomUUID(), [...crypto.getRandomValues(new Uint8Array(4))]];
  restore();
  assert.deepEqual(first, second, 'same seed, same values');
  assert.equal(Date, realDate); assert.equal(Math.random, realRandom);
  assert.notEqual(Date.now(), first[0]);
  assert.match(crypto.randomUUID(), /^[0-9a-f-]{36}$/);
}

// parseArgs: missing values and --print with --base are errors.
assert.deepEqual(parseArgs(['--base', 'origin/main']), { base: 'origin/main', head: null, print: false, json: false, help: false });
assert.throws(() => parseArgs(['--head']), /--head/);
assert.throws(() => parseArgs(['--print', '--base', 'HEAD']), /--print/);
assert.throws(() => parseArgs(['--nope']), /未知参数/);

// Scenario names are unique, so reports point at exactly one step.
assert.equal(new Set(SCENARIO.map((s) => s.name)).size, SCENARIO.length);

// Real runs: the working tree twice in one process is identical; a behavior change is caught.
mkdirSync(path.join(REPO_ROOT, '.work'), { recursive: true });
const tmp = mkdtempSync(path.join(REPO_ROOT, '.work', 'api-golden-test-'));
try {
  const composed = await composeInMemory();
  const write = (name, code) => { const dir = path.join(tmp, name); mkdirSync(dir, { recursive: true }); const f = path.join(dir, 'app.mjs'); writeFileSync(f, code); return f; };
  const side = (appFile) => ({ appFile, release: releaseMasks({ version: composed.buildInfo.version, date: composed.buildInfo.date, baseline: composed.buildInfo.baseline }, composed.buildInfo), localDB, jacketAssets90, root: REPO_ROOT });
  const a = side(write('a', composed.workerCode));
  const first = await runScenario(a);
  const again = await runScenario(a);
  assert.equal(compareTranscripts(first, again).identical, true, 'two runs of the same build are identical');
  assert.equal(first.length, SCENARIO.length);
  // Every step still reaches what it was written for: statuses match, ids and sessions carried over.
  assert.deepEqual(statusDrift(first), [], 'statuses match scripts/api-golden-scenario.mjs');
  const byName = Object.fromEntries(first.map((s) => [s.name, s]));
  assert.ok(!first.some((s) => s.request.includes('missing-source')), 'the source id from "add lxns source" is used by later steps');
  assert.ok(byName['add lxns source'].outbound.length > 0, 'outbound calls are recorded');
  assert.ok(byName['leaderboard'].body.json.rows.length > 0, 'the leaderboard has the synced player');
  assert.ok(byName['page /'].headers['content-security-policy'], 'security headers are recorded');
  assert.ok(!first.some((s) => s.backgroundErrors), 'no background task failed');

  const changedCode = composed.workerCode.replaceAll('请先登录账号', '请先登录（改动）');
  assert.notEqual(changedCode, composed.workerCode);
  // A few steps are enough here (npm test gives each file 60 s): the changed message and an unrelated route.
  const subset = SCENARIO.filter((s) => ['catalog', 'sources anon', 'sync anon'].includes(s.name));
  const diff = compareTranscripts(first.filter((s) => subset.some((x) => x.name === s.name)), await runScenario(side(write('b', changedCode)), { scenario: subset }));
  assert.equal(diff.identical, false);
  assert.ok(diff.diffs.some((d) => d.name === 'sources anon'), 'the changed message is reported on the step that hits it');
  assert.ok(!diff.diffs.some((d) => d.name === 'catalog'), 'unrelated steps stay identical');
} finally {
  rmSync(tmp, { recursive: true, force: true });
}

console.log('api-golden tests passed');
