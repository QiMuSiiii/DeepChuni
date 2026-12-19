// Regression tests for W-S6 (security hardening), W-C1 (hot-path DDL removal),
// X-1 (partner allowGroups:[] & empty-reply reason), and B-SEC-2 (5m web bind code TTL).
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import worker from '../worker/index.js';
import { localDB } from '../scripts/local-db.mjs';

const rawDb = localDB();
const executedSql = [];
const DB = {
  prepare(sql) {
    executedSql.push(String(sql));
    const st = rawDb.prepare(sql);
    return st;
  },
  async batch(stmts) {
    return rawDb.batch(stmts);
  }
};

const env = {
  DB,
  DATA_KEY: '78'.repeat(32),
  SESSION_SECRET: 's'.repeat(48),
  ADMIN_TOKEN: 'admin-tok-hardening-324',
  QQ_BOT_DIAG_TOKEN: 'diag-secret-324',
  QQ_BOT_APP_ID: '102030405',
  QQ_BOT_SECRET: 'qq-bot-secret-324',
  PARTNER_BOTS: JSON.stringify({
    open_bot: { token: 'partner-open-secret-324', allowGroups: [], allowPrivate: true }
  })
};

try {
  // 1. W-C1: Drizzle migration 0021 creates both hot-path leaderboard indexes
  const idxs = (await rawDb.prepare("SELECT name FROM sqlite_master WHERE type='index' AND name IN ('idx_lb_charts139','idx_sources_provider139')").all()).results.map(r => r.name).sort();
  assert.deepEqual(idxs, ['idx_lb_charts139', 'idx_sources_provider139'], 'Migration 0021 must create leaderboard indexes');

  // 2. W-S6: CSP connect-src must not contain wildcard `wss:`
  const homeRes = await worker.fetch(new Request('https://deepchuni.xyz/'), env);
  const csp = homeRes.headers.get('Content-Security-Policy') || '';
  assert.ok(!/connect-src[^;]*\bwss:(\s|;|$)/.test(csp), 'CSP connect-src must not allow wildcard wss:: ' + csp);
  assert.match(csp, /connect-src 'self' wss:\/\/deepchuni\.xyz wss:\/\/\*\.workers\.dev/);

  // 3. W-S6: /api/qq-bot/diag rejects bad/missing token (404) and passes auth with exact token (non-404)
  assert.equal((await worker.fetch(new Request('https://deepchuni.xyz/api/qq-bot/diag'), env)).status, 404);
  assert.equal((await worker.fetch(new Request('https://deepchuni.xyz/api/qq-bot/diag', { headers: { 'X-Diag-Token': 'wrong' } }), env)).status, 404);
  const okDiag = await worker.fetch(new Request('https://deepchuni.xyz/api/qq-bot/diag', { headers: { 'X-Diag-Token': env.QQ_BOT_DIAG_TOKEN } }), env);
  assert.notEqual(okDiag.status, 404, 'Valid X-Diag-Token must pass authentication guard');

  // 4. W-S6: Unauthenticated spoofed QQ webhook MUST NOT write trace rows into D1
  const badWebhook = await worker.fetch(new Request('https://deepchuni.xyz/api/qq-bot/webhook', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Bot-Appid': env.QQ_BOT_APP_ID, 'X-Signature-Timestamp': String(Math.floor(Date.now() / 1000)), 'X-Signature-Ed25519': '0'.repeat(128) },
    body: JSON.stringify({ op: 0, t: 'GROUP_AT_MESSAGE_CREATE', d: { content: 'help' } })
  }), env);
  assert.equal(badWebhook.status, 401);
  const traceRow = await rawDb.prepare("SELECT * FROM qq_bot_contexts149 WHERE qq_id LIKE 'diag:webhook%'").first();
  assert.equal(traceRow, null, 'Spoofed webhook must not write D1 trace before signature verification');

  // 5. W-S6: Dead chuni_admin plaintext-cookie compare removed on /api/admin/feedbacks & resync-rinnet
  const cookieOnlyFb = await worker.fetch(new Request('https://deepchuni.xyz/api/admin/feedbacks', {
    headers: { Cookie: 'chuni_admin=' + env.ADMIN_TOKEN }
  }), env);
  assert.equal(cookieOnlyFb.status, 401, 'Plaintext chuni_admin cookie must not authenticate /api/admin/feedbacks');
  const headerFb = await worker.fetch(new Request('https://deepchuni.xyz/api/admin/feedbacks', {
    headers: { 'x-admin-token': env.ADMIN_TOKEN }
  }), env);
  assert.equal(headerFb.status, 200, 'x-admin-token header must still authenticate /api/admin/feedbacks');

  // 6. W-S6: Cloud proxy allowlist must not permit wildcard .qq.com or .wechat.com
  const proxyGo = await fs.readFile('tools/deepchuni-cloud-proxy/proxy.go', 'utf8');
  assert.ok(!proxyGo.includes('".qq.com"') && !proxyGo.includes('".wechat.com"'), 'proxy.go must not allow wildcard .qq.com or .wechat.com');

  // 7. W-C1: Register + visit heartbeat runs zero ALTER TABLE / CREATE TABLE / CREATE INDEX DDL
  executedSql.length = 0;
  const reg = await worker.fetch(new Request('https://deepchuni.xyz/api/auth/register', {
    method: 'POST',
    headers: { Origin: 'https://deepchuni.xyz', 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'hardening324', password: 'strong-password-324' })
  }), env);
  assert.equal(reg.status, 201);
  const sessCookie = reg.headers.get('Set-Cookie').split(';')[0];
  const visit = await worker.fetch(new Request('https://deepchuni.xyz/api/account/visit', {
    method: 'POST',
    headers: { Origin: 'https://deepchuni.xyz', Cookie: sessCookie }
  }), env);
  assert.equal(visit.status, 200);
  const ddlRan = executedSql.filter(s => /^\s*(?:ALTER\s+TABLE|CREATE\s+(?:TABLE|INDEX))/i.test(s));
  assert.deepEqual(ddlRan, [], 'No hot-path DDL may execute during auth/visit: ' + ddlRan.join('; '));

  // 8. B-SEC-2: Web bind code TTL is 5 minutes (300,000 ms) and /qq-bot copy says 5 分钟
  const beforeCode = Date.now();
  const qqPageRes = await worker.fetch(new Request('https://deepchuni.xyz/qq-bot', {
    headers: { Cookie: sessCookie }
  }), env);
  assert.equal(qqPageRes.status, 200);
  const qqPage = await qqPageRes.text();
  assert.match(qqPage, /5 分钟内有效/);
  assert.doesNotMatch(qqPage, /10 分钟/);
  const chal = await rawDb.prepare("SELECT expires_at FROM qq_bot_challenges132 WHERE confirm_hash='web1step'").first();
  assert.ok(chal, 'Web bind challenge row must exist');
  const ttlMs = Number(chal.expires_at) - beforeCode;
  assert.ok(ttlMs >= 290000 && ttlMs <= 310000, `Web bind code TTL must be ~5 minutes (300s), got ${ttlMs}ms`);

  // 9. X-1 (INT-1 + INT-4): allowGroups:[] means unrestricted; empty replies carry `reason`
  const ignoredRes = await worker.fetch(new Request('https://deepchuni.xyz/api/partner/v1/event', {
    method: 'POST',
    headers: { Authorization: 'Bearer partner-open-secret-324', 'Content-Type': 'application/json' },
    body: JSON.stringify({ botId: 'open_bot', scene: 'group', groupId: '999888777', userId: 'u1', messageId: 'm-ign-1', atMe: false, message: '今天吃什么' })
  }), env);
  assert.equal(ignoredRes.status, 200, 'allowGroups:[] must permit group messages (not 403)');
  const ignoredJson = await ignoredRes.json();
  assert.deepEqual(ignoredJson.reply, []);
  assert.equal(ignoredJson.reason, 'ignored');

  const cmdPayload = { botId: 'open_bot', scene: 'group', groupId: '999888777', userId: 'u1', messageId: 'm-dup-1', atMe: true, message: '随机' };
  const firstCmd = await worker.fetch(new Request('https://deepchuni.xyz/api/partner/v1/event', {
    method: 'POST',
    headers: { Authorization: 'Bearer partner-open-secret-324', 'Content-Type': 'application/json' },
    body: JSON.stringify(cmdPayload)
  }), env);
  assert.equal(firstCmd.status, 200);
  const dupCmd = await worker.fetch(new Request('https://deepchuni.xyz/api/partner/v1/event', {
    method: 'POST',
    headers: { Authorization: 'Bearer partner-open-secret-324', 'Content-Type': 'application/json' },
    body: JSON.stringify(cmdPayload)
  }), env);
  assert.equal(dupCmd.status, 200);
  const dupJson = await dupCmd.json();
  assert.deepEqual(dupJson.reply, []);
  assert.equal(dupJson.cached, true);
  assert.equal(dupJson.reason, 'deduped');

  console.log('PASS backend-p1-hardening: W-S6 security, W-C1 zero hot-path DDL + migration 0021, X-1 allowGroups:[]/reason, B-SEC-2 5m bind TTL.');
} finally {
  rawDb.close();
}
