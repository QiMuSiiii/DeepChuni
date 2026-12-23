import assert from 'node:assert/strict';
import { previewServer } from './preview-server.mjs';
import playerApp from '../worker/index.js';
import { adminConsole } from '../deploy/cloudflare/admin-console.mjs';

// 1. Test Plan B cloud-ticket -> single-use cloud-redeem -> direct-cloud226 push + reborn_count + Admin direct badge + duplicate-source 950k reason
const srv = await previewServer({
  app: {
    async fetch(req, env, ctx) {
      const adminRes = await adminConsole(req, env, ctx);
      if (adminRes) return adminRes;
      return playerApp.fetch(req, env, ctx);
    }
  },
  overrides: { ADMIN_TOKEN: 'test-admin-token-v226' }
});

try {
  // Register User A & push via Plan B cloud-ticket flow
  const regA = await fetch(srv.url + '/api/auth/register', {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: srv.url },
    body: JSON.stringify({ username: 'v226usera', password: 'DirectCloudTest226!', displayName: 'V226 Direct Player' })
  });
  assert.ok(regA.status === 200 || regA.status === 201, 'register A status ' + regA.status);
  const cookieA = (regA.headers.get('set-cookie') || '').match(/chuni_session=([^;]+)/)?.[1];
  assert.ok(cookieA);

  const tktRes = await fetch(srv.url + '/api/direct-sync/cloud-ticket', {
    method: 'POST',
    headers: { cookie: 'chuni_session=' + cookieA, origin: srv.url, 'content-type': 'application/json' },
    body: '{}'
  });
  const tkt = await tktRes.json();
  assert.equal(tktRes.status, 200);
  assert.ok(tkt.ticket && tkt.wechatUrl.includes('http://tgk-wcaime.wahlap.com/dc?k=' + tkt.ticket));
  assert.equal(tkt.proxyHost, 'proxy.deepchuni.xyz');
  assert.equal(tkt.proxyPort, 8080);

  const redeem1 = await fetch(srv.url + '/api/direct-sync/cloud-redeem', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ ticket: tkt.ticket })
  });
  const rd1 = await redeem1.json();
  assert.equal(redeem1.status, 200, JSON.stringify(rd1));
  assert.ok(rd1.pushToken?.startsWith('dc_cloud_'));

  // Ticket must be single-use
  const redeem2 = await fetch(srv.url + '/api/direct-sync/cloud-redeem', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ ticket: tkt.ticket })
  });
  assert.equal(redeem2.status, 401, 'ticket must be consumed after first redeem');

  // Push direct-cloud226 payload with reborn_count, 15.68 rating, ULT & Platina & Gold & Rainbow trophies
  const sampleTrophies = [
    { name: 'おいでよ！高須らいむランド', color: 'ultima' },
    { name: 'CHUNITHM PLATINA TEST', color: 'platina' },
    { name: 'CHUNITHM GOLD TEST', color: 'gold' },
    { name: 'CHUNITHM RAINBOW TEST', color: 'rainbow' },
    { name: 'CHUNITHM SILVER TEST', color: 'silver' },
    { name: 'CHUNITHM NORMAL TEST', color: 'normal' },
    { name: 'B.B.K.K.B.K.K. ALL JUSTICE', color: 'gold' },
    { name: 'CLASS V TEST', color: 'platina' }
  ];
  const pushA = await fetch(srv.url + '/api/direct-sync/push', {
    method: 'POST',
    headers: { authorization: 'Bearer ' + rd1.pushToken, 'content-type': 'application/json' },
    body: JSON.stringify({
      mode: 'direct-cloud226',
      region: 'cn',
      player: {
        name: 'AOI☆V226',
        rating: 15.68,
        level: 60,
        reborn_count: 3,
        friend_code: '9988776655443',
        rating_possession: 'gold',
        trophy: { name: 'おいでよ！高須らいむランド', color: 'ultima' }
      },
      scores: [
        { id: 3, title: 'B.B.K.K.B.K.K.', score: 1008500, level_index: 3, full_combo: 'alljustice' },
        { id: 232, title: 'Elemental Creation', score: 1007500, level_index: 3, full_combo: 'fullcombo' }
      ],
      characters: [
        { id: 1001, name: 'Alpha', level: 88, equipped: true },
        { id: 1002, name: 'Beta', level: 135 }
      ],
      trophies: sampleTrophies,
      pages: [
        { kind: 'home', status: 200, rows: 1, read: 1, errors: 0 },
        { kind: 'basic', status: 200, rows: 0, read: 0, errors: 0 },
        { kind: 'advanced', status: 200, rows: 0, read: 0, errors: 0 },
        { kind: 'expert', status: 200, rows: 0, read: 0, errors: 0 },
        { kind: 'master', status: 200, rows: 2, read: 2, errors: 0 },
        { kind: 'ultima', status: 200, rows: 0, read: 0, errors: 0 },
        { kind: 'worldsEnd', status: 200, rows: 0, read: 0, errors: 0 },
        { kind: 'characters', status: 200, rows: 2, read: 2, errors: 0 },
        { kind: 'trophies', status: 200, rows: sampleTrophies.length, read: sampleTrophies.length, errors: 0 }
      ]
    })
  });
  const pushedA = await pushA.json();
  assert.equal(pushA.status, 200, JSON.stringify(pushedA));
  const srcA = await (await fetch(srv.url + '/api/sources/' + pushedA.sourceId, {
    headers: { cookie: 'chuni_session=' + cookieA }
  })).json();
  assert.equal(srcA.player?.reborn_count, 3, 'reborn_count must persist: ' + JSON.stringify(srcA.player));
  assert.equal(srcA.player?.trophy?.color, 'ultima', 'ultima trophy color must persist');

  // Register User B with the EXACT SAME friend_code to trigger duplicate-source sample dedup
  const regB = await fetch(srv.url + '/api/auth/register', {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: srv.url },
    body: JSON.stringify({ username: 'v226userb', password: 'DirectCloudTest226!', displayName: 'V226 Dup Player' })
  });
  const cookieB = (regB.headers.get('set-cookie') || '').match(/chuni_session=([^;]+)/)?.[1];
  const tktB = await (await fetch(srv.url + '/api/direct-sync/cloud-ticket', {
    method: 'POST',
    headers: { cookie: 'chuni_session=' + cookieB, origin: srv.url, 'content-type': 'application/json' },
    body: '{}'
  })).json();
  const rdB = await (await fetch(srv.url + '/api/direct-sync/cloud-redeem', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ ticket: tktB.ticket })
  })).json();
  // Push User B with same friend_code 9988776655443 — now one of A/B owns the sample and the other is deduplicated!
  const pushB = await fetch(srv.url + '/api/direct-sync/push', {
    method: 'POST',
    headers: { authorization: 'Bearer ' + rdB.pushToken, 'content-type': 'application/json' },
    body: JSON.stringify({
      mode: 'direct-cloud226',
      region: 'cn',
      player: { name: 'AOI☆V226', rating: 15.68, level: 60, reborn_count: 3, friend_code: '9988776655443' },
      scores: [{ id: 3, title: 'B.B.K.K.B.K.K.', score: 1008500, level_index: 3, full_combo: 'alljustice' }],
      characters: [{ id: 1001, name: 'Alpha', level: 88, equipped: true }],
      trophies: [{ name: 'CHUNITHM GOLD TEST', color: 'gold' }]
    })
  });
  assert.equal(pushB.status, 200);

  // Check Admin API: direct providerCount + direct_users + non-sample duplicate reason (NOT "无 ≥950,000")!
  const adminHeaders = { authorization: 'Bearer test-admin-token-v226' };
  const ov = await (await fetch(srv.url + '/api/admin/console/overview', { headers: adminHeaders })).json();
  assert.equal(ov.stats.direct_users, 2, 'overview direct_users must be 2: ' + JSON.stringify(ov.stats));

  const usrDirect = await (await fetch(srv.url + '/api/admin/users?provider=direct', { headers: adminHeaders })).json();
  assert.equal(usrDirect.total, 2, 'provider=direct filter must return both users');
  assert.equal(usrDirect.users[0].activeProvider, 'direct');

  const samplesRes = await (await fetch(srv.url + '/api/admin/samples', { headers: adminHeaders })).json();
  const dupRow = (samplesRes.unjoinable || []).find(r => r.username === 'v226usera' || r.username === 'v226userb');
  assert.ok(dupRow, 'deduplicated user must appear in unjoinable list: ' + JSON.stringify(samplesRes.unjoinable));
  assert.ok(/数据源已计入|数据源冲突/.test(dupRow.reason), 'reason must explain duplicate/conflict, got: ' + dupRow.reason);
  assert.ok(!dupRow.reason.includes('950,000'), 'must NOT falsely say 无 >=950,000: ' + dupRow.reason);
  console.log('PASS Backend API (cloud-ticket/redeem/push, admin direct badge, dup reason):', dupRow.reason);
} finally {
  await srv.close();
}
