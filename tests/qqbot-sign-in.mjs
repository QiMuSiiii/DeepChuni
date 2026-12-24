// 「签到」/「打卡」 in a group or private chat claims the website's daily check-in for the bound account.
// The reply gives the status, today's position, the coins received and the balance; the website API has no position.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { previewServer } from './preview-server.mjs';

const token = 'qq-sign-in-token';
const server = await previewServer({ overrides: { PARTNER_BOTS: JSON.stringify({ signbot: { token } }) } });
server.env.PUBLIC_ORIGIN = server.url;
const hash = (s) => createHash('sha256').update(s).digest('hex');
let seq = 0;
const send = async (userId, message, group = true, extra = {}) => {
  const res = await fetch(server.url + '/api/partner/v1/event', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
    body: JSON.stringify({
      botId: 'signbot', messageId: 'm' + ++seq, userId, message,
      ...(group ? { messageType: 'group', groupId: '87654321' } : { messageType: 'private' }), ...extra
    })
  });
  assert.equal(res.status, 200);
  return (await res.json()).reply.map((x) => x.text).join('');
};
const site = (path, cookie, init = {}) => fetch(server.url + path, {
  ...init, headers: { Origin: server.url, Cookie: cookie, 'Content-Type': 'application/json' }
});
const player = async (name, qq, code) => {
  const reg = await site('/api/auth/register', '', { method: 'POST', body: JSON.stringify({ username: name, password: name + '-password-1' }) });
  assert.ok(reg.ok, 'register ' + name);
  const cookie = reg.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');
  const { id } = (await (await site('/api/session', cookie)).json()).user;
  await server.DB.prepare("INSERT INTO qq_bot_challenges132(qq_id,code_hash,user_id,confirm_hash,expires_at) VALUES(?,?,?,'web1step',?)")
    .bind('web:' + id, hash('webbind:' + code), id, Date.now() + 600000).run();
  assert.match(await send(qq, '绑定 ' + code, false), /绑定成功/);
  return { id, qq, cookie };
};
const siteStatus = async (p) => (await site('/api/collectibles/daily-checkin', p.cookie)).json();
const claims = async (p) => (await server.DB.prepare("SELECT COUNT(*) AS n FROM dev_currency_ledger WHERE user_id=? AND reason='daily_checkin' AND ref_id<>'2020-01-01'").bind(p.id).first()).n;

// Keep the whole run inside one Beijing day.
const untilMidnight = 86400000 - (Date.now() + 28800000) % 86400000;
if (untilMidnight < 60000) await new Promise((resolve) => setTimeout(resolve, untilMidnight + 1000));

try {
  const a = await player('signalice', '10000001', 'SGNAAA22');
  const b = await player('signbob', '10000002', 'SGNBBB33');
  const c = await player('signcarol', '10000003', 'SGNCCC44');
  await siteStatus(a);
  // A check-in of another day does not move today's positions, but counts in the balance.
  await server.DB.prepare("INSERT INTO dev_currency_ledger(user_id,delta,reason,ref_id,idem_key,created_at) VALUES(?,10,'daily_checkin','2020-01-01',?,1577836800000)")
    .bind(b.id, 'daily:' + b.id + ':2020-01-01:daily_checkin').run();

  // Group message without @: first today.
  const first = await send(a.qq, '签到');
  assert.match(first, /签到成功喵/);
  assert.match(first, /今日全站第 1 位/);
  const got = Number(first.match(/获得企鹅币：\+(\d+)（.+喵！）/)?.[1]);
  assert.ok(got >= 2 && got <= 6, first);
  assert.ok(first.includes(`当前企鹅币：${got}\n`), first);
  const seen = await siteStatus(a);
  assert.deepEqual([seen.checkedIn, seen.reward], [true, got], 'the website shows the same check-in');

  // Private chat, the other word, two messages at once: one claim, one position.
  const both = await Promise.all([send(b.qq, '打卡', false), send(b.qq, '打卡', false)]);
  assert.equal(both.filter((t) => /签到成功喵/.test(t)).length, 1);
  assert.equal(both.filter((t) => /已经签到过啦/.test(t)).length, 1);
  const balance = 10 + (await siteStatus(b)).reward;
  for (const text of both) assert.ok(text.includes('今日全站第 2 位') && text.includes(`当前企鹅币：${balance}\n`), text);
  assert.equal(await claims(b), 1);

  // Checked in on the website first: the bot reports it and gives nothing more. The website has no position.
  const web = await (await site('/api/collectibles/daily-checkin', c.cookie, { method: 'POST', body: '{}' })).json();
  assert.equal(web.claimed, true);
  assert.ok(!('rank' in web) && !('rank' in await siteStatus(c)));
  const again = await send(c.qq, '@大肥鹅 签到', true, { atMe: true });
  assert.match(again, /已经签到过啦[\s\S]*今日全站第 3 位[\s\S]*获得企鹅币：\+0/);
  assert.ok(again.includes(`今天的 ${web.awarded} 枚已经领过了`) && again.includes(`当前企鹅币：${web.awarded}\n`), again);
  assert.equal(await claims(c), 1);

  // A later message keeps the original position.
  assert.match(await send(a.qq, '打卡'), /已经签到过啦[\s\S]*今日全站第 1 位/);

  // Seventh day in a row: the bonus is listed separately and does not change the position.
  assert.match(first, /连续签到：1 天（再签 6 天多领 6 枚喵）/);
  const d = await player('signdave', '10000004', 'SGNDDD55');
  for (let back = 1; back <= 6; back++) {
    const day = new Date(Date.now() + 28800000 - back * 86400000).toISOString().slice(0, 10);
    await server.DB.prepare("INSERT INTO dev_currency_ledger(user_id,delta,reason,ref_id,idem_key,created_at) VALUES(?,2,'daily_checkin',?,?,?)")
      .bind(d.id, day, 'daily:' + d.id + ':' + day + ':daily_checkin', Date.now() - back * 86400000).run();
  }
  const seventh = await send(d.qq, '签到');
  const paid = (await siteStatus(d)).reward;
  assert.ok(seventh.includes('第 4 位') && seventh.includes('连续签到：7 天，达成喵！'), seventh);
  assert.ok(seventh.includes(`获得企鹅币：+${paid + 6}（签到 ${paid} + 连签 6）`) && seventh.includes(`当前企鹅币：${12 + paid + 6}\n`), seventh);
  assert.ok((await send(d.qq, '签到')).includes(`今天的 ${paid + 6} 枚已经领过了`));

  // Only the whole message counts.
  for (const text of ['签到了吗', '今天打卡', '打卡 机厅', '签到怎么用']) assert.equal(await send(a.qq, text), '', text);

  // Not bound, and check-in switched off.
  const guest = await send('10000009', '签到');
  assert.match(guest, /签到失败喵/);
  assert.match(guest, /绑定 XXXXXXXX/);
  server.env.ACTIVITY_ECONOMY = '0';
  assert.match(await send(a.qq, '签到'), /暂时没有开放喵/);

  console.log('PASS qqbot-sign-in: group and private check-in, position, coins, balance, single claim shared with the website.');
} finally {
  await server.close();
}
