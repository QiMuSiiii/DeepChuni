// The account's QQ number comes only from a code binding through the bot: the binding records what it linked,
// old bindings without that record are described from a matching typed QQ number or the owner's next message,
// /qq-bot lists each binding and can remove one, and PATCH /api/account cannot write the number.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { previewServer } from './preview-server.mjs';

const token = 'qq-link-details-token';
const server = await previewServer({ overrides: { PARTNER_BOTS: JSON.stringify({ linkbot: { token, label: '测试合作机器人' } }) } });
server.env.PUBLIC_ORIGIN = server.url;
const hash = (s) => createHash('sha256').update(s).digest('hex');
const partner = async (extra) => {
  const res = await fetch(server.url + '/api/partner/v1/event', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
    body: JSON.stringify({ botId: 'linkbot', messageId: 'm' + Math.random(), ...extra })
  });
  return (await res.json()).reply?.[0]?.text || '';
};
let cookie = '';
const site = async (path, init = {}) => {
  const res = await fetch(server.url + path, { ...init, headers: { Origin: server.url, Cookie: cookie, ...(init.headers || {}) } });
  const set = res.headers.getSetCookie?.() || [];
  if (set.length) cookie = set.map((c) => c.split(';')[0]).join('; ');
  return res;
};
const session = async () => (await (await site('/api/session')).json()).user;
const page = async () => (await site('/qq-bot')).text();
const linkRows = (html) => [...html.matchAll(/<li class="qb-link">([\s\S]*?)<\/li>/g)].map((m) => m[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());

try {
  const reg = await site('/api/auth/register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: 'qqlinkuser', password: 'qq-link-password-1' }) });
  assert.ok(reg.ok, "register");
  const uid = (await session()).id;
  const issue = async (code) => server.DB.prepare("INSERT INTO qq_bot_challenges132(qq_id,code_hash,user_id,confirm_hash,expires_at) VALUES(?,?,?,'web1step',?) ON CONFLICT(qq_id) DO UPDATE SET code_hash=excluded.code_hash,expires_at=excluded.expires_at")
    .bind('web:' + uid, hash('webbind:' + code), uid, Date.now() + 600000).run();
  const stripMeta = async (typedQQ) => {
    const row = await server.DB.prepare('SELECT preferences_json FROM users WHERE id=?').bind(uid).first();
    const prefs = JSON.parse(row?.preferences_json || '{}');
    delete prefs.qqBotLinks;
    await server.DB.prepare('UPDATE users SET preferences_json=?,qq=? WHERE id=?').bind(JSON.stringify(prefs), typedQQ, uid).run();
  };

  // Not editable from the website, empty until bound.
  const patch = await site('/api/account', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ displayName: 'QQ Link', qq: '123456789' }) });
  assert.equal(patch.status, 200);
  let user = await session();
  assert.equal(user.qq, null, 'PATCH must not write the QQ number');
  assert.deepEqual(user.qq_bot, { linked: false, qqs: [] });
  assert.match(await page(), /未绑定 QQ/);

  // Code binding in a group records the bot, the group and the sender's QQ number.
  await issue('QQLNK234');
  assert.match(await partner({ messageType: 'group', groupId: '87654321', userId: '3057887752', atMe: true, message: '绑定 QQLNK234' }), /绑定成功/);
  user = await session();
  assert.deepEqual(user.qq_bot, { linked: true, qqs: ['3057887752'] });
  let rows = linkRows(await page());
  assert.equal(rows.length, 1);
  assert.match(rows[0], /QQ 3057887752 合作机器人 · 测试合作机器人 · 群 87654321/);

  // A binding made before details were kept is described from the QQ number typed in the old account form ...
  await stripMeta('3057887752');
  assert.deepEqual((await session()).qq_bot.qqs, ['3057887752'], 'typed number that hashes to the binding is shown at once');
  // ... a typed number that does not match a binding is not shown ...
  await stripMeta('1234567');
  assert.deepEqual((await session()).qq_bot, { linked: true, qqs: [] });
  rows = linkRows(await page());
  assert.equal(rows.length, 1);
  assert.match(rows[0], /早期绑定/);
  // ... and otherwise from the owner's next message, without binding again.
  assert.match(await partner({ messageType: 'private', userId: '3057887752', message: '绑定状态' }), /已绑定/);
  assert.deepEqual((await session()).qq_bot.qqs, ['3057887752']);
  rows = linkRows(await page());
  assert.equal(rows.length, 1);
  assert.match(rows[0], /QQ 3057887752 合作机器人 · 测试合作机器人/);

  // Removing one binding from /qq-bot removes its link rows and the number.
  const key = (await page()).match(/name="link_key" value="([^"]+)"/)[1];
  const del = await site('/qq-bot', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ action: 'unlink', link_key: key }).toString() });
  assert.match(await del.text(), /已解除这条 QQ 绑定/);
  assert.equal((await server.DB.prepare('SELECT COUNT(*) AS n FROM qq_bot_links132 WHERE user_id=?').bind(uid).first()).n, 0);
  assert.deepEqual((await session()).qq_bot, { linked: false, qqs: [] });
  assert.match(await partner({ messageType: 'private', userId: '3057887752', message: '绑定状态' }), /尚未绑定/);

  console.log('PASS qq-bot-link-details: read-only QQ number, binding details, typed-number and next-message backfill, single unlink.');
} finally {
  await server.close();
}
