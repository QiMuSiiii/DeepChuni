// QQ commands that take a constant range: "op 14.5-15.2" and "fs 14.5-15.2 op".
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const srcDomain = fs.readFileSync('src/domain.js', 'utf8');
const srcQq149 = fs.readFileSync('src/qqbot149.js', 'utf8').replace(/\bexport\s+/g, '');
const srcQq132 = fs.readFileSync('src/qqbot132.js', 'utf8');
const qctx = {
  console, URL, URLSearchParams, TextEncoder, TextDecoder, crypto: globalThis.crypto, btoa, atob, Date, Math, Number, String, Array, Object, Set, Map, RegExp, Error, Promise, JSON,
  FITTED_CONSTANTS188: JSON.parse(fs.readFileSync('src/fitted-constants188.json', 'utf8')),
  CATALOG: JSON.parse(fs.readFileSync('src/catalog-24000.json', 'utf8')),
  DELETED_SONGS_JP: JSON.parse(fs.readFileSync('src/deleted-songs-jp.json', 'utf8')),
  REGION_AVAILABILITY164: JSON.parse(fs.readFileSync('src/region-availability164.json', 'utf8')),
  BUILD_INFO: { version: 'v213' }, BUILTIN_ALIASES: { aliases: [] }, PINYIN: {}, AppError: class AppError extends Error {}
};
qctx.globalThis = qctx;
vm.createContext(qctx);
vm.runInContext(srcDomain + '\n' + srcQq149 + '\n' + srcQq132, qctx);
qctx.qq132Player = async () => ({ id: 'src-1', provider: 'lxns', mergeStrategy: '', pref: {}, data: { player: { name: 'Tester' }, scores: [] } });
const ev = { group: true, recipient: 'g1', sender: 'u1', unionOpenid: 'uu1', messageId: 'm1' };
const fakeEnv = { DB: { prepare: () => ({ bind: () => ({ first: async () => null, run: async () => ({ meta: { changes: 1 } }) }) }) } };

assert.ok(qctx.qq195ParseGroupFull({ content: 'op 14.5-15.2' }).command, 'Passive group accepts op 14.5-15.2');
const rOp = await qctx.qq132Command(fakeEnv, ev, qctx.qq132Parse('op 14.5-15.2'));
assert.equal(rOp.spec.kind, 'op');
assert.equal(rOp.spec.constRange.tag, '14.5–15.2');
const rFsOp = await qctx.qq132Command(fakeEnv, ev, qctx.qq132Parse('fs 14.5-15.2 op'));
assert.equal(rFsOp.spec.kind, 'level');
assert.equal(rFsOp.spec.constRange.tag, '14.5–15.2');
assert.equal(rFsOp.spec.opContribOnly, true);
console.log('PASS qqbot-constant-range: ranges for the OP report and the score list.');
