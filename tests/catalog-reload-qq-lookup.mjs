import assert from 'node:assert/strict';
import fs from 'node:fs';
import zlib from 'node:zlib';
import { createHash, randomBytes } from 'node:crypto';
import { previewServer } from './preview-server.mjs';
import playerApp from '../worker/index.js';
import { adminConsole } from '../deploy/cloudflare/admin-console.mjs';

const combinedApp = {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === '/admin' || url.pathname.startsWith('/admin/') || url.pathname.startsWith('/api/admin/')) {
      const r = await adminConsole(request, env, ctx);
      if (r) return r;
    }
    return playerApp.fetch(request, env, ctx);
  }
};

const ADMIN_TOKEN = 'v223-secret-admin-token-4421';
const server = await previewServer({
  app: combinedApp,
  overrides: {
    ADMIN_TOKEN,
    ADMIN_USER_ID: 'v223-admin-uid',
    ADMIN_USERNAME: 'v223admin',
    QQ_BOT_APP_ID: '1020309988',
    QQ_BOT_SECRET: 'dummy-qq-secret',
    QQ_BOT_TEST_RENDER: '1',
    PARTNER_BOTS: JSON.stringify({
      napcat_v223: { token: 'partner-v223-tok-99', allowGroups: ['888001', '888002'] }
    })
  }
});

const DB = server.DB;
const uid = 'v223-player-uid';
const sid = 'v223-player-src';
const sessTok = randomBytes(32).toString('hex');
const sessHash = createHash('sha256').update(sessTok).digest('hex');
const now = Date.now();
const DAY = 86400_000;

await DB.batch([
  DB.prepare('INSERT INTO users(id,username,display_name,password_hash,password_salt,created_at,last_visit_at,visit_count) VALUES(?,?,?,?,?,?,?,?)')
    .bind('v223-admin-uid', 'v223admin', '站长', 'h', 's', now - 90 * DAY, now - 5_000, 99),
  DB.prepare('INSERT INTO users(id,username,display_name,password_hash,password_salt,created_at,last_visit_at,visit_count) VALUES(?,?,?,?,?,?,?,?)')
    .bind(uid, 'v223player', 'V223测试玩家', 'h', 's', now - 30 * DAY, now - 10_000, 22),
  DB.prepare('INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,?)')
    .bind(sessHash, uid, now + 3600_000),
  DB.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,synced_at) VALUES(?,?,'lxns','personal','v223fc','{}',?,?)")
    .bind(sid, uid, JSON.stringify({
      player: { name: 'V223测试玩家', rating: 17.12, rating_possession: 'rainbow', level: 77 },
      scores: [
        { id: 982, level_index: 3, score: 1008420, full_combo: 'alljustice', full_chain: 'fullchain' },
        { id: 982, level_index: 2, score: 1009650, full_combo: 'alljustice', full_chain: null },
        { id: 76, level_index: 3, score: 1010000, full_combo: 'alljusticecritical', full_chain: 'fullchain2' }
      ],
      meta: { readAt: new Date(now).toISOString(), provider: '落雪 LXNS' }
    }), now),
  DB.prepare('INSERT INTO qq_bot_links132(qq_id,user_id,linked_at) VALUES(?,?,?)').bind('u:napcat:10010', uid, now - 1800_000),
  DB.prepare('INSERT INTO qq_group_members199(group_id,qq_id,user_id,display_name,opted_out,last_seen_at) VALUES(?,?,?,?,?,?)').bind('888001', 'u:napcat:10010', uid, 'V223测试玩家', 0, now - 60_000),
  DB.prepare('INSERT INTO qq_group_members199(group_id,qq_id,user_id,display_name,opted_out,last_seen_at) VALUES(?,?,?,?,?,?)').bind('g-official-1', 'u:off-user-1', uid, '官方群友', 0, now - 300_000)
]);

const adminHdr = { Authorization: 'Bearer ' + ADMIN_TOKEN, Origin: server.url, 'Content-Type': 'application/json' };
const partnerPost = async (body) => {
  const res = await fetch(server.url + '/api/partner/v1/event', {
    method: 'POST',
    headers: { Authorization: 'Bearer partner-v223-tok-99', 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  return { status: res.status, body: await res.json() };
};

try {
  // 1. R2 Catalog Hot-Reload Test (update R2 aliases -> admin reload -> live /api/aliases reflects immediately!)
  {
    const rawAliases = JSON.parse(fs.readFileSync('src/aliases.json', 'utf8'));
    const entry982 = (rawAliases.aliases || []).find(a => Number(a.song_id || a.id) === 982);
    assert.ok(entry982, 'song 982 should exist in src/aliases.json');
    const customAlias = 'v223r2hotreloadwv';
    const nextAliases = {
      ...rawAliases,
      aliases: rawAliases.aliases.map(a =>
        Number(a.song_id || a.id) === 982
          ? { ...a, aliases: [...new Set([...(a.aliases || []), customAlias])] }
          : a
      )
    };
    const rawBuf = Buffer.from(JSON.stringify(nextAliases), 'utf8');
    const gzBuf = zlib.gzipSync(rawBuf);
    const sha256 = createHash('sha256').update(rawBuf).digest('hex');
    const manifest = {
      schemaVersion: 1,
      revision: 'v223testrev001',
      updatedAt: new Date().toISOString(),
      files: {
        aliases: { key: 'catalog-data/aliases.json.gz', encoding: 'gzip', sha256, rawBytes: rawBuf.length, gzBytes: gzBuf.length }
      }
    };
    await server.env.SOCIAL_IMAGES.put('catalog-data/aliases.json.gz', gzBuf, { httpMetadata: { contentType: 'application/json', contentEncoding: 'gzip' } });
    await server.env.SOCIAL_IMAGES.put('catalog-data/manifest.json', Buffer.from(JSON.stringify(manifest), 'utf8'), { httpMetadata: { contentType: 'application/json' } });

    const reloadRes = await fetch(server.url + '/api/admin/console/catalog/reload', { method: 'POST', headers: adminHdr, body: '{}' });
    assert.equal(reloadRes.status, 200);
    const reloadData = await reloadRes.json();
    assert.equal(reloadData.ok, true);
    assert.equal(reloadData.revision, 'v223testrev001');
    assert.ok(reloadData.changed.includes('aliases'), 'aliases dataset must hot-reload from R2');

    const aliasRes = await fetch(server.url + '/api/aliases');
    assert.equal(aliasRes.status, 200);
    const aliasData = await aliasRes.json();
    const got982 = (aliasData.aliases || []).find(a => Number(a.song_id || a.id) === 982);
    assert.ok(got982?.aliases?.includes(customAlias), 'live /api/aliases must include R2-updated alias immediately');
    console.log('1. R2 Catalog Hot-Reload PASS:', { rev: reloadData.revision, changed: reloadData.changed });
  }

  // 2. QQ Bot: `xxxx是什么歌` (bare group message no-@) + `cg` deleted song lookup!
  {
    // 2a. Bare group message `混沌是什么歌` (atMe: false!)
    const r1 = await partnerPost({
      botId: 'napcat_v223',
      messageType: 'group',
      groupId: '888001',
      userId: '10010',
      atMe: false,
      messageId: 'm-what-1',
      message: '混沌是什么歌'
    });
    assert.equal(r1.status, 200);
    assert.ok(r1.body.reply.some(seg => seg.type === 'image'), 'bare group "混沌是什么歌" must return song overview image');
    assert.ok(r1.body.reply.some(seg => seg.type === 'text' && /^(?:国服|日服|国际服) · /.test(seg.text) && !/^查歌/.test(seg.text)), 'reply should use safe catalog·version caption without 查歌 trigger');

    // 2b. Deleted song lookup via `cg` (pick first deleted song from src/deleted-songs-jp.json)
    const delData = JSON.parse(fs.readFileSync('src/deleted-songs-jp.json', 'utf8'));
    const delSong = (delData.songs || []).find(s => s.title && s.title.length >= 4 && Array.isArray(s.difficulties) && s.difficulties.length >= 3);
    assert.ok(delSong, 'should have a deleted JP song fixture');
    const r2 = await partnerPost({
      botId: 'napcat_v223',
      messageType: 'group',
      groupId: '888001',
      userId: '10010',
      atMe: true,
      messageId: 'm-del-cg-1',
      message: 'cg ' + delSong.title
    });
    assert.equal(r2.status, 200);
    assert.ok(r2.body.reply.some(seg => seg.type === 'image'), 'cg <deleted song> must find deleted song and return image');
    assert.ok(r2.body.reply.some(seg => seg.type === 'text' && seg.text.includes('削除曲 · 历史信息')), 'deleted song caption must clearly indicate 削除曲 · 历史信息');

    // 2c. Deleted song via `xxxx是什么歌` in another group `888002`
    const r3 = await partnerPost({
      botId: 'napcat_v223',
      messageType: 'group',
      groupId: '888002',
      userId: '10010',
      atMe: false,
      messageId: 'm-del-what-2',
      message: delSong.title + '是什么歌'
    });
    assert.equal(r3.status, 200);
    assert.ok(r3.body.reply.some(seg => seg.type === 'image'), '<deleted song>是什么歌 must find deleted song');

    // 2d. Extra command (`定数表 15`) so command distribution & render metrics have variety
    const r4 = await partnerPost({
      botId: 'napcat_v223',
      messageType: 'group',
      groupId: '888001',
      userId: '10010',
      atMe: true,
      messageId: 'm-const-1',
      message: '定数表 15'
    });
    assert.equal(r4.status, 200);
    assert.ok(r4.body.reply.some(seg => seg.type === 'image'), '定数表 15 must return image');
    console.log('2. QQ Bot Deleted Song + xxxx是什么歌 PASS:', { delSong: delSong.title });
  }

  // 3. Generate a few static asset + page + API hits, then verify Admin Traffic + QQ Bot + Cloudflare APIs
  {
    await fetch(server.url + '/');
    await fetch(server.url + '/app.css');
    await fetch(server.url + '/jacket/982?v=90');
    await fetch(server.url + '/api/catalog/query?region=cn&version=24527');

    const trRes = await fetch(server.url + '/api/admin/console/traffic', { headers: adminHdr });
    assert.equal(trRes.status, 200);
    const tr = await trRes.json();
    assert.ok(tr.categories?.h1?.asset >= 2, 'traffic report must explicitly count static asset requests');
    assert.ok(tr.series24h.some(x => x.asset > 0), '24h series must preserve asset counts');
    assert.ok(tr.topRoutes.some(r => r.desc && r.desc.length > 0), 'topRoutes must include Chinese descriptions');

    const qqRes = await fetch(server.url + '/api/admin/console/qqbot', { headers: adminHdr });
    assert.equal(qqRes.status, 200);
    const qq = await qqRes.json();
    assert.ok(qq.groups.totalGroups >= 3, 'should track joined/active groups across DB + calls: ' + qq.groups.totalGroups);
    const g888001 = qq.groups.list.find(g => g.groupId === '888001');
    assert.ok(g888001 && g888001.calls24h >= 3, 'group 888001 must have >=3 persisted 24h calls');
    assert.ok(qq.commands.total24h >= 4 && qq.commands.list.length >= 2, 'command breakdown must persist to D1');
    assert.ok(qq.renders.totalOut7d >= 4 && qq.renders.browser7d >= 4 && qq.renders.avgMs > 0, 'render count & avgMs must NOT be 0: ' + JSON.stringify(qq.renders));

    const cfRes = await fetch(server.url + '/api/admin/console/cloudflare', { headers: adminHdr });
    assert.equal(cfRes.status, 200);
    const cf = await cfRes.json();
    assert.equal(cf.r2Catalog?.source, 'r2');
    assert.equal(cf.r2Catalog?.revision, 'v223testrev001');
    console.log('3. Admin Traffic/QQ/CF Persistent Analytics API PASS:', {
      asset1h: tr.categories.h1.asset,
      groups: qq.groups.totalGroups,
      cmds24h: qq.commands.total24h,
      renders7d: qq.renders.totalOut7d,
      avgRenderMs: qq.renders.avgMs
    });
  }
} finally {
  await server.close();
}
console.log('PASS catalog-reload-qq-lookup: R2 catalog reload, song lookup for deleted songs, persistent bot and traffic statistics.');
