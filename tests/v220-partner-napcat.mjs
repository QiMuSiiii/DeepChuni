import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { previewServer } from './preview-server.mjs';

const token = 'v220-partner-test-token';
const store = new Map();
const mockR2 = {
  async put(key, value, opts = {}) {
    const bytes = value instanceof Uint8Array ? value : new Uint8Array(value);
    store.set(key, { bytes, type: opts?.httpMetadata?.contentType || 'application/octet-stream' });
    return { key, size: bytes.byteLength };
  },
  async get(key) {
    const item = store.get(key);
    if (!item) return null;
    return { body: new Blob([item.bytes]).stream(), size: item.bytes.byteLength, httpMetadata: { contentType: item.type } };
  },
  async head(key) {
    const item = store.get(key);
    return item ? { size: item.bytes.byteLength, httpMetadata: { contentType: item.type } } : null;
  }
};
const server = await previewServer({ overrides: {
  PARTNER_BOTS: JSON.stringify({ testbot: { token } }),
  QQ_BOT_TEST_RENDER: '1',
  SOCIAL_IMAGES: mockR2
} });
server.env.PUBLIC_ORIGIN = server.url;
const call = async (body, auth = 'Bearer ' + token) => {
  const res = await fetch(server.url + '/api/partner/v1/event', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(auth ? { Authorization: auth } : {}) },
    body: JSON.stringify(body)
  });
  const json = await res.json().catch(() => null);
  return { status: res.status, json };
};
const base = (extra) => ({ botId: 'testbot', ...extra });
try {
  // Auth and payload guards.
  assert.equal((await call(base({ userId: '10001', message: '帮助', messageId: 'a1' }), '')).status, 401);
  assert.equal((await call(base({ userId: '10001', message: '帮助', messageId: 'a2' }), 'Bearer wrong')).status, 401);
  assert.equal((await call({ botId: 'unknown', userId: '10001', message: '帮助', messageId: 'a3' })).status, 401);
  assert.equal((await call(base({ userId: '', message: '帮助' }))).status, 400);

  // Text + help image + dedupe.
  const status = await call(base({ userId: '10001', message: '状态', messageId: 's1' }));
  assert.equal(status.status, 200);
  assert.match(status.json.reply?.[0]?.text || '', /大肥鹅已连接/);

  const help = await call(base({ userId: '10001', message: '帮助', messageId: 'h1' }));
  assert.equal(help.status, 200);
  const helpImage = help.json.reply?.find(x => x.type === 'image');
  assert.ok(helpImage?.url, 'help must return an image URL: ' + JSON.stringify(help.json));
  const imgRes = await fetch(helpImage.url);
  assert.equal(imgRes.status, 200);
  assert.match(imgRes.headers.get('content-type') || '', /^image\//);
  const bytes = Buffer.from(await imgRes.arrayBuffer());
  assert.ok(bytes.length > 0 && bytes[0] === 137, 'rendered image must be a real PNG');

  const dedupe = await call(base({ userId: '10001', message: '帮助', messageId: 'h1' }));
  assert.deepEqual(dedupe.json.reply, [], 'same OneBot message id must be deduped');

  const groupHelp = await call(base({ groupId: '20001', userId: '10002', messageType: 'group', atMe: true, role: 'member', message: '帮助', messageId: 'g1' }));
  assert.ok(groupHelp.json.reply?.some(x => x.type === 'image'), 'group @ help must return image');

  // Bind via the existing website 8-digit code, then B50 image from the bound account.
  const uid = 'v220-partner-user', sid = 'v220-partner-source', code = 'ABCD2345';
  const hash = s => createHash('sha256').update(s).digest('hex');
  await server.DB.batch([
    server.DB.prepare('INSERT INTO users(id,username,display_name,password_hash,password_salt,created_at) VALUES(?,?,?,?,?,?)').bind(uid, uid, 'Partner User', 'h', 's', Date.now()),
    server.DB.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,synced_at) VALUES(?,?,'lxns','personal','v220-fc','{}',?,?)").bind(sid, uid, JSON.stringify({ player: { name: 'Partner User', rating: 16.0 }, scores: [{ id: 982, level_index: 3, score: 1009000, full_combo: 'alljustice' }] }), Date.now()),
    server.DB.prepare('UPDATE users SET active_source_id=? WHERE id=?').bind(sid, uid),
    server.DB.prepare("INSERT INTO qq_bot_challenges132(qq_id,code_hash,user_id,confirm_hash,expires_at) VALUES(?,?,?,'web1step',?)").bind('web:' + uid, hash('webbind:' + code), uid, Date.now() + 600000)
  ]);

  const bound = await call(base({ userId: '10001', message: '绑定 ' + code, messageId: 'b1' }));
  assert.match(bound.json.reply?.[0]?.text || '', /绑定成功/);
  const link = await call(base({ userId: '10001', message: '绑定状态', messageId: 'b2' }));
  assert.match(link.json.reply?.[0]?.text || '', /已绑定/);

  const b50 = await call(base({ userId: '10001', message: 'b50', messageId: 'b3' }));
  assert.equal(b50.status, 200);
  const b50Text = b50.json.reply?.find(x => x.type === 'text')?.text || '';
  assert.equal(b50Text, '国服 · 中二节奏2027', 'partner b50 caption must only output catalog & version to avoid cross-bot triggers');
  const b50Image = b50.json.reply?.find(x => x.type === 'image');
  assert.ok(b50Image?.url, 'bound b50 must return image: ' + JSON.stringify(b50.json));
  const fb = await call(base({ userId: '10001', message: 'fb 1j200', messageId: 'b4' }));
  assert.ok((fb.json.reply || []).length > 0, 'fb 1j200 must return a reply: ' + JSON.stringify(fb.json));
  assert.doesNotMatch(fb.json.reply?.find(x => x.type === 'text')?.text || '', /^(?:b\d+|分表|定数表)/i, 'partner combo reply must not start with cross-bot trigger');
  for (const [mid, txt] of [['b5', 'fb sskr30'], ['b6', 'fb 100号30'], ['b7', 'fbsskr30']]) {
    const r = await call(base({ groupId: '20001', userId: '10001', messageType: 'group', atMe: false, message: txt, messageId: mid }));
    assert.ok(r.json.reply?.some(x => x.type === 'image'), 'partner passive group ' + txt + ' must return image: ' + JSON.stringify(r.json));
  }
  const delOn = await call(base({ userId: '10001', message: '默认含删除曲 开', messageId: 'b8' }));
  assert.match(delOn.json.reply?.[0]?.text || '', /已开启「默认包含删除曲」/);
  const b50Del = await call(base({ userId: '10001', message: 'b50', messageId: 'b9' }));
  assert.equal(b50Del.json.reply?.find(x => x.type === 'text')?.text, '国服（含删除曲） · 中二节奏2027');
  await call(base({ userId: '10001', message: '默认含删除曲 关', messageId: 'b10' }));

  // Group settings reuse the official role gates.
  const cfg = await call(base({ groupId: '20001', userId: '10002', messageType: 'group', atMe: true, role: 'owner', message: '群设置 猜歌 关', messageId: 'c1' }));
  assert.match(cfg.json.reply?.[0]?.text || '', /猜歌小游戏已关闭/);
  const cfgView = await call(base({ groupId: '20001', userId: '10002', messageType: 'group', atMe: true, role: 'member', message: '群设置', messageId: 'c2' }));
  assert.match(cfgView.json.reply?.[0]?.text || '', /猜歌[\s\S]*关/);

  await server.DB.batch([
    server.DB.prepare('DELETE FROM qq_bot_links132 WHERE user_id=?').bind(uid),
    server.DB.prepare('DELETE FROM qq_bot_challenges132 WHERE user_id=?').bind(uid),
    server.DB.prepare('DELETE FROM qq_bot_receipts132'),
    server.DB.prepare('DELETE FROM qq_bot_contexts149 WHERE qq_id LIKE ?').bind('%20001%'),
    server.DB.prepare('DELETE FROM sources WHERE id=?').bind(sid),
    server.DB.prepare('DELETE FROM users WHERE id=?').bind(uid)
  ]);
  console.log('PASS v220-partner-napcat: auth, text/help image, dedupe, group @, web bind, bound B50 image and group settings via partner gateway.');
} finally {
  await server.close();
}
