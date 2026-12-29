import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { localDB } from '../scripts/local-db.mjs';

const src = fs.readFileSync('worker/index.js', 'utf8')
  .replace(/export default\s*\{[\s\S]*?\};\s*$/, '')
  .replace(/^export\s+(?=(?:async\s+)?function\b|const\b|let\b)/gm, '');
const sb = {
  console, URL, URLSearchParams, Response, Request, Headers, Blob, TextEncoder, TextDecoder,
  DecompressionStream, CompressionStream, ReadableStream, crypto: globalThis.crypto,
  atob: globalThis.atob, btoa: globalThis.btoa, fetch: globalThis.fetch, AbortSignal,
  setTimeout, clearTimeout, Date, Math, JSON, Intl, Map, Set, WeakMap, Promise, Error,
  TypeError, RegExp, Number, String, Boolean, Array, Object, Uint8Array, parseInt, parseFloat,
  isNaN, isFinite, encodeURIComponent, decodeURIComponent,
};
sb.globalThis = sb;
vm.createContext(sb);
vm.runInContext(src + '\nglobalThis.__qq221 = { qq132Command, qq132Parse, qq132Identities, qq195AllowBareGroup, qq152HelpKey };', sb);

for (const [text, expectedInput] of [['同步', ''], ['同步成绩', ''], ['同步 全部', '全部'], ['同步全部', '全部'], ['同步 2', '2'], ['同步2', '2'], ['同步 落雪', '落雪'], ['sync', ''], ['刷新', ''], ['刷新成绩', '']]) {
  const parsed = sb.__qq221.qq132Parse(text);
  assert.ok(parsed, 'parsed: ' + text);
  assert.equal(parsed.name, 'sync', 'command name: ' + text);
  assert.equal(parsed.input, expectedInput, 'command input: ' + text);
}
for (const [text, expectedName, expectedInput] of [
  ['切源 水鱼', 'source', '水鱼'],
  ['切源 2', 'source', '2'],
  ['选源 落雪', 'source', '落雪'],
  ['数据源', 'source', ''],
  ['合并源 1+2', 'merge_source', '1+2'],
]) {
  const parsed = sb.__qq221.qq132Parse(text);
  assert.ok(parsed, 'parsed: ' + text);
  assert.equal(parsed.name, expectedName, 'command name: ' + text);
  assert.equal(parsed.input, expectedInput, 'command input: ' + text);
}
const helpSheet = new Function(fs.readFileSync('src/qqbot-help-commands.js', 'utf8') + ';return QQ_HELP_SHEET;')();
const helpRows = helpSheet.sections.flatMap(section => section.rows);
for (const word of ['同步', '数据源', '传分']) {
  assert.ok(helpRows.some(row => row.cmds.some(cmd => cmd.split(' ')[0] === word)), 'help image lists ' + word);
}
assert.ok(helpRows.some(row => row.ex?.some(cmd => cmd.startsWith('切源 '))), 'command page lists 切源');
const helpKey = sb.__qq221.qq152HelpKey('xvx-g.jpg');
const helpCacheVersion = helpKey.match(/^qqbot-help\/v(\d+)[a-z]*\/xvx-g\.jpg$/);
assert.ok(helpCacheVersion && Number(helpCacheVersion[1]) >= 221, 'sync help uses a versioned image cache');
for (const text of ['同步', '同步成绩', '刷新', '刷新成绩', '更新成绩', 'sync', '同步 全部', '同步 2', '同步 落雪', '切源 水鱼', '切源 2', '切换数据源 水鱼', '数据源', '合并源 1+2']) {
  const parsed = sb.__qq221.qq132Parse(text);
  assert.ok(parsed, 'parse for bare group: ' + text);
  assert.ok(sb.__qq221.qq195AllowBareGroup(text, parsed), 'bare group allowed: ' + text);
}

const DB = localDB();
await DB.prepare('INSERT INTO users(id,username,display_name,password_hash,password_salt,created_at,preferences_json) VALUES(?,?,?,?,?,?,?)')
  .bind('u221', 'u221', 'u221', 'x', 'x', Date.now(), '{}').run();
await DB.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,synced_at,preferences,summary_meta,source_tag,sample_eligible) VALUES(?,?,'json','json','import','{}',?,?,'{}','{}','cn_arcade',1)")
  .bind('s221', 'u221', JSON.stringify({ player: { name: 'Audit' }, scores: [] }), Date.now() - 1000).run();
await DB.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,synced_at,preferences,summary_meta,source_tag,sample_eligible) VALUES(?,?,'lxns','oauth','123456789','{}',?,?,'{}','{}','cn_arcade',1)")
  .bind('s221-lxns', 'u221', JSON.stringify({ player: { name: 'Audit' }, scores: [] }), Date.now()).run();

const event = { group: true, recipient: 'G221', sender: 'S221', botAppId: 'test221' };
const ids = await sb.__qq221.qq132Identities(event);
await DB.prepare('INSERT INTO qq_bot_links132(qq_id,user_id,linked_at) VALUES(?,?,?)').bind(ids.legacyKey, 'u221', Date.now()).run();

const env = { DB, PUBLIC_ORIGIN: 'https://example.test' };
const out = await sb.__qq221.qq132Command(env, event, sb.__qq221.qq132Parse('同步 json'));
assert.match(String(out), /文件导入/, 'file-import source is rejected without network');
const unbound = await sb.__qq221.qq132Command(env, { ...event, sender: 'S222' }, sb.__qq221.qq132Parse('同步'));
assert.match(String(unbound), /尚未绑定/, 'unbound user gets a bind prompt');

// Exercise the real handler path with a fake refresh (no network).
sb.syncSource79 = async () => ({
  player: { name: 'Audit' },
  scores: [{ id: 3, level_index: 3, score: 1000000 }],
  meta: { jsonCatalog: 'cn' },
  jsonCatalog: 'cn',
});
sb.fetch = async () => { throw new Error('offline'); };
const synced = await sb.__qq221.qq132Command(env, event, sb.__qq221.qq132Parse('同步 落雪'));
assert.match(String(synced), /^✅ 落雪 · Audit · /, 'the one channel that can sync is done, and nothing is left to offer');
assert.doesNotMatch(String(synced), /同步 全部/);
assert.match(String(synced), /成绩 1 条/, 'sync response reports score count');
console.log('v221 QQ sync parser/file-import/success checks passed');
