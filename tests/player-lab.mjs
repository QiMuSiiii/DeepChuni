// Player lab (tools/player-lab): the simulated players are reproducible, legal and on target, and a
// real Worker accepts them through its own registration, connect and sync routes.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { REPO_ROOT } from '../scripts/dx-runtime.mjs';
import { loadDomainVm } from '../scripts/dx-cli.mjs';
import { GOALS, PRESETS, SOURCE_KINDS, buildCareer, normalizePlayer, sourceView } from '../tools/player-lab/players.mjs';
import { feedbackText } from '../tools/player-lab/lab.mjs';

const ctx = await loadDomainVm();
const catalog = JSON.parse(readFileSync(path.join(REPO_ROOT, 'src/catalog-24000.json'), 'utf8'));
const summaryOf = (p) => { const c = buildCareer(p, catalog, ctx), best = c.at(p.step).best; return { career: c, best, shown: c.summary(best) }; };

// Same definition, same player; another seed, another player.
const climber = normalizePlayer(PRESETS.find((p) => p.id === 'climber'));
const a = summaryOf(climber), again = summaryOf(normalizePlayer(JSON.parse(JSON.stringify(climber))));
const plain = (best) => best.map((b) => [b.chart.key, b.score, b.full_combo, b.time]);
assert.deepEqual(plain(a.best), plain(again.best), '同一档案两次生成的成绩不同');
assert.notDeepEqual(plain(a.best), plain(summaryOf({ ...climber, seed: 'other' }).best), '不同种子生成了相同的成绩');

// The product's own formula puts the generated player near the requested Rating, for every goal.
for (const goal of Object.keys(GOALS)) for (const [rating, charts] of [[13, 200], [16.5, 900]]) {
  const { shown, best } = summaryOf(normalizePlayer({ id: `t${goal}${charts}`, goal, rating, charts, region: 'cn', sources: [] }));
  assert.ok(Math.abs(shown.rating - rating) <= 0.12, `${goal} 目标 ${rating}，生成 ${shown.rating}`);
  assert.ok(Math.abs(best.length - charts) <= 25, `${goal} 目标 ${charts} 张，生成 ${best.length} 张`);
}

// Every score can be produced by the chart's note count, and lamps agree with it.
for (const b of a.best) {
  assert.ok(ctx.chartScoreReachable(b.chart.notes, b.score), `${b.chart.key} ${b.score} 在物量 ${b.chart.notes} 下打不出来`);
  assert.equal(b.score === 1010000, b.full_combo === 'alljusticecritical', b.chart.key + ' 理论值与点灯不符');
}

// More sessions never lower a best, and add recent plays; an older source lags behind.
const later = new Map(a.career.at(5).best.map((b) => [b.chart.key, b.score]));
for (const b of a.best) assert.ok(later.get(b.chart.key) >= b.score, b.chart.key + ' 之后的最好成绩变低了');
const lagging = sourceView({ ...a.career, player: climber }, 1);
assert.ok(lagging.best.length < a.best.length && lagging.recents[0].time < a.career.at(0).recents[0].time, '落后的数据源没有落后');

// Saved files and form input are cleaned.
const odd = normalizePlayer({ id: '../X y', rating: 99, charts: 1e9, goal: 'constructor', region: '__proto__', sources: [{ kind: 'toString' }, { kind: 'fish', coverage: 7, fault: 'nope' }], merge: 'x' });
assert.deepEqual([odd.id, odd.rating, odd.charts, odd.goal, odd.region, odd.merge], ['xy', 17.9, 6000, 'rating', 'cn', 'single']);
assert.deepEqual(odd.sources, [{ kind: 'fish', lag: 0, coverage: 1, noLamps: false, fault: 'none' }]);
for (const p of PRESETS) for (const s of p.sources) assert.ok(Object.hasOwn(SOURCE_KINDS, s.kind));
assert.match(feedbackText({ id: 'f1', text: '字太小', at: 'now', context: { side: 'next', player: climber, page: { tab: '个人主页', dialogs: [] }, link: 'http://x/#a=1' } }), /候选 · 个人主页[\s\S]*climber[\s\S]*#a=1&fb=f1/);

// A real Worker: register, connect LXNS and Diving-Fish, then a failing upstream keeps the scores.
const dir = (mkdirSync(path.join(REPO_ROOT, '.work'), { recursive: true }), mkdtempSync(path.join(REPO_ROOT, '.work/player-lab-')));
let child;
try {
  const players = [climber];
  const save = () => writeFileSync(path.join(dir, 'players.json'), JSON.stringify(players));
  save();
  writeFileSync(path.join(dir, 'catalog-cn.json'), JSON.stringify(catalog));
  child = spawn(process.execPath, ['--optimize-for-size', path.join(REPO_ROOT, 'tools/player-lab/site.mjs'), path.join(REPO_ROOT, 'worker/index.js'), REPO_ROOT, path.join(dir, 'site.sqlite'), dir], { stdio: ['pipe', 'pipe', 'inherit'] });
  const port = await new Promise((resolve, reject) => { let out = ''; child.stdout.on('data', (d) => { out += d; const l = out.split('\n').find((x) => x.startsWith('{"port"')); if (l) resolve(JSON.parse(l).port); }); child.on('exit', (c) => reject(new Error('站点进程退出 ' + c))); });
  const base = `http://127.0.0.1:${port}`;
  const site = async (name, body) => (await fetch(`${base}/__site/${name}`, { method: 'POST', body: JSON.stringify(body) })).json();
  const entered = await site('ensure', { id: 'climber' });
  assert.deepEqual([entered.notes, entered.created], [[], true]);
  const get = async (p, init = {}) => { const r = await fetch(base + p, { ...init, headers: { cookie: entered.cookie, origin: base, ...init.headers } }); return { status: r.status, data: await r.json() }; };
  const { sources } = (await get('/api/sources')).data;
  assert.deepEqual(sources.map((s) => s.provider).sort(), ['fish', 'lxns']);
  const lxns = sources.find((s) => s.provider === 'lxns'), stored = (await get('/api/sources/' + lxns.id)).data;
  assert.equal(stored.scores.length, sourceView({ ...a.career, player: climber }, 0).best.length);
  assert.equal((await site('ensure', { id: 'climber' })).created, false, '再次进入不应重建账号');
  climber.sources[0].fault = 'forbidden';
  await new Promise((r) => setTimeout(r, 20));
  save();
  assert.equal((await get(`/api/sources/${lxns.id}/sync`, { method: 'POST' })).status, 403);
  assert.equal((await get('/api/sources/' + lxns.id)).data.scores.length, stored.scores.length, '上游故障后成绩丢失');
} finally {
  if (child) { const gone = new Promise((r) => child.once('exit', r)); child.kill(); await gone; }
  rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
}
console.log('player-lab: ok');
