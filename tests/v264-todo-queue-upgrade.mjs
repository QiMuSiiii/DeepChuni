import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { localDB } from '../scripts/local-db.mjs';
import app from '../worker/index.js';

// ---- 1. Pure client helpers (note meta, lamp-aware target check, upgrade ladder) ----
const src = fs.readFileSync('src/features105.js', 'utf8');
const grab = name => {
  const start = src.indexOf(`function ${name}(`);
  assert.ok(start >= 0, `missing ${name}`);
  let i = src.indexOf('){', start) + 1, depth = 0;
  for (; i < src.length; i++) {
    if (src[i] === '{') depth++;
    else if (src[i] === '}' && --depth === 0) break;
  }
  return src.slice(start, i + 1);
};
const ctx = {};
vm.createContext(ctx);
vm.runInContext(['parseTodoMeta264', 'serializeTodoMeta264', 'isTodoMetByRow264', 'nextTodoTargetAfter264'].map(grab).join('\n'), ctx);

const meta = ctx.parseTodoMeta264('[!] #推分 #出勤 尾杀换手');
assert.equal(meta.pinned, true);
assert.deepEqual([...meta.tags], ['推分', '出勤']);
assert.equal(meta.text, '尾杀换手');
assert.equal(ctx.serializeTodoMeta264({ pinned: true, tags: ['推分', '推分', '#出勤'], text: ' 尾杀  换手 ' }), '[!] #推分 #出勤 尾杀 换手');
assert.equal(ctx.parseTodoMeta264('宾果: 5×5 第 3 格').sourceTag, '宾果');
assert.equal(ctx.parseTodoMeta264('劲敌复仇 vs foo').sourceTag, '劲敌');
assert.equal(ctx.parseTodoMeta264('').pinned, false);

// AJ target: 1,008,500 without the AJ lamp is NOT met; FC requires a lamp too.
assert.equal(ctx.isTodoMetByRow264({ targetType: 'aj' }, { played: true, score: 1008500, full_combo: 'fullcombo' }), false);
assert.equal(ctx.isTodoMetByRow264({ targetType: 'aj' }, { played: true, score: 1008500, full_combo: 'alljustice' }), true);
assert.equal(ctx.isTodoMetByRow264({ targetType: 'fc' }, { played: true, score: 1009000, full_combo: '' }), false);
assert.equal(ctx.isTodoMetByRow264({ targetType: 'score', targetValue: 1007500 }, { played: true, score: 1007500 }), true);
assert.equal(ctx.isTodoMetByRow264({ targetType: 'score', targetValue: 1007500 }, { played: false, score: 1009000 }), false);

assert.equal(ctx.nextTodoTargetAfter264(1006000, '').label, 'SSS');
assert.equal(ctx.nextTodoTargetAfter264(1008000, '').label, 'SSS+');
assert.equal(ctx.nextTodoTargetAfter264(1009300, 'fullcombo').label, 'AJ');
assert.equal(ctx.nextTodoTargetAfter264(1009300, 'alljustice').label, 'AJC');
assert.equal(ctx.nextTodoTargetAfter264(1010000, 'alljusticecritical'), null);

// ---- 2. Server: batch add 25 (bingo 5×5), bulk ops, upgrade rebase, caps ----
const DB = localDB();
for (const sql of fs.readFileSync('deploy/cloudflare/migrations/0008_v105.sql', 'utf8').split(/;\s*(?:\r?\n|$)/)) {
  const q = sql.trim();
  if (!q || q.startsWith('--')) continue;
  try { await DB.prepare(q).run(); } catch (e) { if (!/duplicate column/i.test(e.message)) throw e; }
}
const env = { DB, DATA_KEY: '26'.repeat(32), ADMIN_TOKEN: 'secret-token-v264' };
const base = 'https://v264.test';
let seq = 0;
async function call(path, method = 'GET', body = undefined, cookie = '') {
  const res = await app.fetch(new Request(base + path, {
    method,
    headers: { Origin: base, Cookie: cookie, 'Content-Type': 'application/json', 'CF-Connecting-IP': 'v264-' + (++seq) },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {})
  }), env);
  const text = await res.text();
  let data = null;
  try { data = JSON.parse(text); } catch {}
  return { status: res.status, data, cookie: res.headers.get('Set-Cookie')?.split(';')[0] || '' };
}
const reg = await call('/api/auth/register', 'POST', { username: 'todo264', password: 'strong-password-264' });
assert.equal(reg.status, 201);
const ck = reg.cookie;

const items = Array.from({ length: 25 }, (_, i) => ({ songId: 100 + i, difficulty: 3, targetType: 'score', targetValue: 1007500, note: '#出勤', baselineScore: 1004000 }));
const batch = await call('/api/todos', 'POST', { items }, ck);
assert.equal(batch.status, 201);
assert.equal(batch.data.todos.length, 25, 'batch add must keep all 25 bingo items (old cap was 12)');
const ids = batch.data.todos.map(t => t.id);

assert.equal((await call('/api/todos/bulk', 'POST', { action: 'target', ids: ids.slice(0, 5), targetType: 'aj', targetValue: 1000000 }, ck)).data.updated, 5);
assert.equal((await call('/api/todos/bulk', 'POST', { action: 'note', updates: [{ id: ids[0], note: '[!] #推分 尾杀' }] }, ck)).data.updated, 1);
assert.equal((await call('/api/todos/bulk', 'POST', { action: 'status', status: 'done', ids: ids.slice(0, 3), resolvedScores: { [ids[0]]: 1008200 } }, ck)).data.updated, 3);

let list = (await call('/api/todos', 'GET', undefined, ck)).data.todos;
const first = list.find(t => t.id === ids[0]);
assert.equal(first.targetType, 'aj');
assert.equal(first.note, '[!] #推分 尾杀');
assert.equal(first.status, 'done');
assert.equal(first.resolvedScore, 1008200);

// Upgrade: reopen with harder target and baseline rebased to the cleared score in one PATCH.
const up = await call('/api/todos/' + ids[0], 'PATCH', { status: 'pending', targetType: 'ajc', targetValue: 1010000, baselineScore: 1008200 }, ck);
assert.equal(up.status, 200);
list = (await call('/api/todos', 'GET', undefined, ck)).data.todos;
const upgraded = list.find(t => t.id === ids[0]);
assert.equal(upgraded.status, 'pending');
assert.equal(upgraded.targetType, 'ajc');
assert.equal(upgraded.baselineScore, 1008200);
assert.equal(upgraded.resolvedScore, null);
assert.equal((await call('/api/todos/' + ids[0], 'PATCH', { status: 'pending', baselineScore: 2000000 }, ck)).status, 400);

assert.equal((await call('/api/todos/bulk', 'POST', { action: 'clearDone' }, ck)).data.deleted, 2);
assert.equal((await call('/api/todos/bulk', 'POST', { action: 'delete', ids: ids.slice(20) }, ck)).data.deleted, 5);
list = (await call('/api/todos', 'GET', undefined, ck)).data.todos;
assert.equal(list.length, 18);
assert.equal((await call('/api/todos/bulk', 'POST', { action: 'nope' }, ck)).status, 400);

// Caps: 100 pending; finished items no longer eat into the pending quota (total cap 200).
const fill = async (from, n) => {
  for (let off = 0; off < n; off += 30) {
    const chunk = Array.from({ length: Math.min(30, n - off) }, (_, i) => ({ songId: from + off + i, difficulty: 2, targetType: 'score', targetValue: 1007500 }));
    const r = await call('/api/todos', 'POST', { items: chunk }, ck);
    if (r.status !== 201) return r;
  }
  return { status: 201 };
};
assert.equal((await fill(1000, 82)).status, 201); // 18 + 82 = 100 pending
const over = await call('/api/todos', 'POST', { songId: 5000, difficulty: 3 }, ck);
assert.equal(over.status, 400, 'pending cap must stop the 101st pending item');
list = (await call('/api/todos', 'GET', undefined, ck)).data.todos;
await call('/api/todos/bulk', 'POST', { action: 'status', status: 'done', ids: list.slice(0, 40).map(t => t.id) }, ck);
assert.equal((await call('/api/todos', 'POST', { songId: 5000, difficulty: 3 }, ck)).status, 201, 'finished items must not block new pending items');

// Cross-user isolation on bulk ops.
const other = await call('/api/auth/register', 'POST', { username: 'todo264b', password: 'strong-password-264' });
await call('/api/todos/bulk', 'POST', { action: 'delete', ids: list.map(t => t.id) }, other.cookie);
assert.ok((await call('/api/todos', 'GET', undefined, ck)).data.todos.length > 90, 'bulk delete must not touch another user');

console.log('PASS v264 todo queue: note meta/tags/pin, lamp-aware targets, upgrade ladder, 25-item batch, bulk target/note/status/delete/clearDone, upgrade rebase, pending/total caps, user isolation.');
