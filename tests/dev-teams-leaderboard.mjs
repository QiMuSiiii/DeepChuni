import assert from 'node:assert/strict';
import path from 'node:path';
import os from 'node:os';
import { mkdtempSync, rmSync } from 'node:fs';
import cfApp from '../deploy/cloudflare/app.mjs';
import { localDB } from '../scripts/local-db.mjs';
import {
  TEAM_ACTIVITY_RULES,
  resolveTeamEmblemTier,
  computeMemberActivityContribution,
  computeTeamActivityScore,
  rankTeamsByActivity,
  summarizeTeamActivityRules
} from '../src/team-activity-rules.js';

const tmpDir = mkdtempSync(path.join(os.tmpdir(), 'dc-teams-test-'));

function makeEnv(name, extra = {}) {
  const dbPath = path.join(tmpDir, name + '.sqlite');
  const DB = localDB(dbPath);
  return {
    DB,
    env: {
      DB,
      DATA_KEY: '67'.repeat(32),
      ADMIN_TOKEN: 'dev-admin-test-token-24chars-min-9999',
      ...extra
    }
  };
}

async function req(env, method, reqPath, { body, cookie, headers = {} } = {}) {
  const h = new Headers(headers);
  if (cookie) h.set('Cookie', cookie);
  h.set('Origin', 'https://dev.deepchuni.xyz');
  let payload;
  if (body !== undefined) {
    h.set('Content-Type', 'application/json');
    payload = JSON.stringify(body);
  }
  const request = new Request('https://dev.deepchuni.xyz' + reqPath, { method, headers: h, body: payload });
  const response = await cfApp.fetch(request, env, { waitUntil() {}, passThroughOnException() {} });
  const text = await response.text();
  let json = null;
  try { json = JSON.parse(text); } catch {}
  const setCookie = response.headers.get('set-cookie') || '';
  return { status: response.status, headers: response.headers, text, json, cookie: setCookie.split(';')[0] || '' };
}

async function registerUser(env, username, displayName = username) {
  const r = await req(env, 'POST', '/api/auth/register', {
    body: { username, password: 'TestPass1234!', displayName }
  });
  assert.ok([200, 201].includes(r.status), 'register ' + username + ' failed: ' + r.text);
  const me = await req(env, 'GET', '/api/session', { cookie: r.cookie });
  return { user: me.json.user, cookie: r.cookie };
}

try {
  // -------------------------------------------------------------------------
  // 1. Unit Tests: Single Configurable Activity Scoring Module
  // -------------------------------------------------------------------------
  {
    const summary = summarizeTeamActivityRules();
    assert.equal(summary.version, TEAM_ACTIVITY_RULES.version);
    assert.equal(summary.windowDays, 14);
    assert.ok(summary.notice.includes('测试站预览规则'));

    const idle = computeMemberActivityContribution({});
    assert.equal(idle.score, 0);
    assert.equal(idle.isActive, false);

    // Fallback recentSourceSynced counts as 1 sync when snapshot count is 0
    const fallbackSync = computeMemberActivityContribution({ recentSourceSynced: true });
    assert.equal(fallbackSync.isActive, true);
    assert.equal(
      fallbackSync.score,
      TEAM_ACTIVITY_RULES.signals.activeMemberBonus + TEAM_ACTIVITY_RULES.signals.syncWeight
    );

    // Per-member caps clamp extreme counts
    const capped = computeMemberActivityContribution({
      recentVisit: true,
      recentSyncCount: 999,
      recentChallengeTiers: 999,
      recentDailyActivities: 999,
      recentCheckins: 999
    });
    const expectedMaxMember =
      TEAM_ACTIVITY_RULES.signals.activeMemberBonus +
      TEAM_ACTIVITY_RULES.signals.syncCapPerMember * TEAM_ACTIVITY_RULES.signals.syncWeight +
      TEAM_ACTIVITY_RULES.signals.challengeTierCapPerMember * TEAM_ACTIVITY_RULES.signals.challengeTierWeight +
      TEAM_ACTIVITY_RULES.signals.dailyActivityCapPerMember * TEAM_ACTIVITY_RULES.signals.dailyActivityWeight +
      TEAM_ACTIVITY_RULES.signals.checkinCapPerMember * TEAM_ACTIVITY_RULES.signals.checkinWeight;
    assert.equal(capped.score, expectedMaxMember);

    // Cohesion bonus triggers when >= 2 active members and respects custom rules override
    const teamAct = computeTeamActivityScore([
      { userId: 'u1', recentVisit: true, recentCheckins: 1 },
      { userId: 'u2', recentVisit: true, recentSyncCount: 2 },
      { userId: 'u3' } // inactive
    ]);
    assert.equal(teamAct.activeMemberCount, 2);
    assert.equal(teamAct.cohesionBonus, TEAM_ACTIVITY_RULES.cohesion.bonusPerExtraActiveMember);
    assert.equal(teamAct.totalScore, teamAct.memberScoreSum + teamAct.cohesionBonus);

    const customAct = computeTeamActivityScore(
      [{ userId: 'u1', recentCheckins: 3 }],
      {
        version: 'v-custom',
        windowDays: 7,
        signals: { activeMemberBonus: 10, syncWeight: 0, syncCapPerMember: 0, challengeTierWeight: 0, challengeTierCapPerMember: 0, dailyActivityWeight: 0, dailyActivityCapPerMember: 0, checkinWeight: 5, checkinCapPerMember: 2 },
        cohesion: { minActiveMembers: 2, bonusPerExtraActiveMember: 0, maxCohesionBonus: 0 }
      }
    );
    assert.equal(customAct.totalScore, 20); // 10 + min(3,2)*5
    assert.equal(customAct.ruleVersion, 'v-custom');

    // Ranking & ties (standard competition 1, 2, 2, 4)
    const ranked = rankTeamsByActivity([
      { id: 't4', activityScore: 50, activeMemberCount: 1, memberCount: 1, createdAt: 4 },
      { id: 't2', activityScore: 100, activeMemberCount: 2, memberCount: 2, createdAt: 2 },
      { id: 't1', activityScore: 200, activeMemberCount: 3, memberCount: 3, createdAt: 1 },
      { id: 't3', activityScore: 100, activeMemberCount: 1, memberCount: 2, createdAt: 3 }
    ]);
    assert.deepEqual(
      ranked.map(r => [r.id, r.rank, r.tied]),
      [
        ['t1', 1, false],
        ['t2', 2, true],
        ['t3', 2, true],
        ['t4', 4, false]
      ]
    );
    console.log('✓ 1. Activity rules module unit tests passed');
  }

  // -------------------------------------------------------------------------
  // 2. Production Isolation Gate (DEV_SITE omitted OR ENVIRONMENT=production -> 404)
  // -------------------------------------------------------------------------
  {
    const { DB, env: prodEnv } = makeEnv('prod-gate');
    const endpoints = [
      ['GET', '/api/teams/leaderboard'],
      ['GET', '/api/teams'],
      ['GET', '/api/teams/me'],
      ['POST', '/api/teams'],
      ['POST', '/api/teams/join'],
      ['POST', '/api/teams/leave'],
      ['POST', '/api/teams/checkin'],
      ['GET', '/api/teams/team_demo'],
      ['PATCH', '/api/teams/team_demo'],
      ['DELETE', '/api/teams/team_demo']
    ];
    for (const cfg of [prodEnv, { ...prodEnv, DEV_SITE: '1', ENVIRONMENT: 'production' }]) {
      for (const [m, p] of endpoints) {
        const res = await req(cfg, m, p, m === 'GET' ? {} : { body: {} });
        assert.equal(res.status, 404, `${cfg.ENVIRONMENT || 'prod'} must block ${m} ${p}`);
      }
    }
    DB.close();
    console.log('✓ 2. Production isolation gate verified (all /api/teams* return 404 outside dev)');
  }

  // -------------------------------------------------------------------------
  // 3. Full Team Lifecycle, RBAC, 1-Team Limit, Privacy & Activity Leaderboard
  // -------------------------------------------------------------------------
  {
    const { DB, env } = makeEnv('dev-teams', { DEV_SITE: '1' });

    // Guest checks
    const guestLb = await req(env, 'GET', '/api/teams/leaderboard');
    assert.equal(guestLb.status, 200);
    assert.equal(guestLb.json.loggedIn, false);
    assert.deepEqual(guestLb.json.rows, []);

    const guestMe = await req(env, 'GET', '/api/teams/me');
    assert.equal(guestMe.status, 401);
    const guestCreate = await req(env, 'POST', '/api/teams', { body: { name: 'GuestTeam', tag: 'GST' } });
    assert.equal(guestCreate.status, 401);

    // Register test players
    const alice = await registerUser(env, 'team_alice', 'Alice队长');
    const bob = await registerUser(env, 'team_bob', 'Bob成员');
    const charlie = await registerUser(env, 'team_charlie', 'Charlie成员');
    const dave = await registerUser(env, 'team_dave', 'Dave匿名');
    const eve = await registerUser(env, 'team_eve', 'Eve不上榜');
    const frank = await registerUser(env, 'team_frank', 'Frank对照');

    // Validation errors
    assert.equal((await req(env, 'POST', '/api/teams', { cookie: alice.cookie, body: { name: 'A', tag: 'AB' } })).status, 400);
    assert.equal((await req(env, 'POST', '/api/teams', { cookie: alice.cookie, body: { name: 'Valid Team', tag: '<script>' } })).status, 400);
    assert.equal((await req(env, 'POST', '/api/teams', { cookie: alice.cookie, body: { name: 'Valid Team', tag: 'A B' } })).status, 400);
    assert.equal((await req(env, 'POST', '/api/teams', { cookie: alice.cookie, body: { name: 'Valid Team', tag: 'OK', themeColor: 'javascript:1' } })).status, 400);
    assert.equal((await req(env, 'POST', '/api/teams', { cookie: alice.cookie, body: { name: 'Valid Team', tag: 'OK', bio: 'x'.repeat(161) } })).status, 400);

    // Alice creates Team Alpha (public)
    const createA = await req(env, 'POST', '/api/teams', {
      cookie: alice.cookie,
      body: {
        name: 'Starlight Squad',
        tag: 'STAR',
        bio: '一起刷 OP & <img src=x onerror=alert(1)>',
        themeColor: '#6366f1',
        isPublic: true
      }
    });
    assert.equal(createA.status, 201, createA.text);
    const teamA = createA.json.team;
    assert.ok(teamA.id.startsWith('team_'));
    assert.equal(teamA.name, 'Starlight Squad');
    assert.equal(teamA.tag, 'STAR');
    assert.equal(teamA.themeColor, '#6366f1');
    assert.equal(teamA.isPublic, true);
    assert.equal(teamA.viewerRole, 'leader');
    assert.match(teamA.inviteCode, /^[A-Z0-9]{8}$/);

    // Duplicate name / tag (case-insensitive) rejected
    const dupName = await req(env, 'POST', '/api/teams', {
      cookie: bob.cookie,
      body: { name: 'starlight squad', tag: 'NEW2' }
    });
    assert.equal(dupName.status, 409);
    assert.equal(dupName.json.code, 'TEAM_NAME_TAKEN');

    const dupTag = await req(env, 'POST', '/api/teams', {
      cookie: bob.cookie,
      body: { name: 'Other Team', tag: 'star' }
    });
    assert.equal(dupTag.status, 409);
    assert.equal(dupTag.json.code, 'TEAM_TAG_TAKEN');

    // Alice cannot create a 2nd team (1 team per user)
    const secondTeam = await req(env, 'POST', '/api/teams', {
      cookie: alice.cookie,
      body: { name: 'Alice Second', tag: 'ALC2' }
    });
    assert.equal(secondTeam.status, 409);
    assert.equal(secondTeam.json.code, 'ALREADY_IN_TEAM');

    // Bob joins via inviteCode (case-insensitive input accepted)
    const bobJoin = await req(env, 'POST', '/api/teams/join', {
      cookie: bob.cookie,
      body: { inviteCode: teamA.inviteCode.toLowerCase() }
    });
    assert.equal(bobJoin.status, 200, bobJoin.text);
    assert.equal(bobJoin.json.team.viewerRole, 'member');
    assert.equal(bobJoin.json.team.inviteCode, undefined, 'Non-leader must not see inviteCode');
    assert.equal(bobJoin.json.team.memberCount, 2);

    // Bob cannot join or create another team while in Team A
    const bobCreateFail = await req(env, 'POST', '/api/teams', {
      cookie: bob.cookie,
      body: { name: 'Bob Own', tag: 'BOB1' }
    });
    assert.equal(bobCreateFail.status, 409);
    assert.equal(bobCreateFail.json.code, 'ALREADY_IN_TEAM');

    // Charlie joins Team A directly from public directory via teamId
    const charlieJoin = await req(env, 'POST', '/api/teams/join', {
      cookie: charlie.cookie,
      body: { teamId: teamA.id }
    });
    assert.equal(charlieJoin.status, 200, charlieJoin.text);
    assert.equal(charlieJoin.json.team.memberCount, 3);

    // Non-leader RBAC checks: Bob cannot edit, regenerate invite, kick, transfer, or disband
    assert.equal((await req(env, 'PATCH', `/api/teams/${teamA.id}`, { cookie: bob.cookie, body: { bio: 'hacked' } })).status, 403);
    assert.equal((await req(env, 'POST', `/api/teams/${teamA.id}/invite-code/regenerate`, { cookie: bob.cookie, body: {} })).status, 403);
    assert.equal((await req(env, 'DELETE', `/api/teams/${teamA.id}/members/${charlie.user.id}`, { cookie: bob.cookie })).status, 403);
    assert.equal((await req(env, 'POST', `/api/teams/${teamA.id}/transfer-leader`, { cookie: bob.cookie, body: { targetUserId: bob.user.id } })).status, 403);
    assert.equal((await req(env, 'DELETE', `/api/teams/${teamA.id}`, { cookie: bob.cookie })).status, 403);

    // Leader edits team info & switches to invite-only
    const editA = await req(env, 'PATCH', `/api/teams/${teamA.id}`, {
      cookie: alice.cookie,
      body: { name: 'Starlight X', tag: 'STX', bio: '冲刺 17.50', themeColor: '#10b981', isPublic: false }
    });
    assert.equal(editA.status, 200, editA.text);
    assert.equal(editA.json.team.name, 'Starlight X');
    assert.equal(editA.json.team.tag, 'STX');
    assert.equal(editA.json.team.isPublic, false);
    assert.equal(editA.json.team.themeColor, '#10b981');

    // Direct join blocked when invite-only
    const daveDirectFail = await req(env, 'POST', '/api/teams/join', {
      cookie: dave.cookie,
      body: { teamId: teamA.id }
    });
    assert.equal(daveDirectFail.status, 403);
    assert.equal(daveDirectFail.json.code, 'INVITE_ONLY');

    // Leader regenerates invite code -> old code invalidated, new code works
    const oldCode = teamA.inviteCode;
    const regen = await req(env, 'POST', `/api/teams/${teamA.id}/invite-code/regenerate`, { cookie: alice.cookie, body: {} });
    assert.equal(regen.status, 200);
    assert.match(regen.json.inviteCode, /^[A-Z0-9]{8}$/);
    assert.notEqual(regen.json.inviteCode, oldCode);

    const oldCodeFail = await req(env, 'POST', '/api/teams/join', { cookie: dave.cookie, body: { inviteCode: oldCode } });
    assert.equal(oldCodeFail.status, 404);

    // Leader kicks Charlie (cannot kick self)
    assert.equal((await req(env, 'DELETE', `/api/teams/${teamA.id}/members/${alice.user.id}`, { cookie: alice.cookie })).status, 400);
    const kickCharlie = await req(env, 'DELETE', `/api/teams/${teamA.id}/members/${charlie.user.id}`, { cookie: alice.cookie });
    assert.equal(kickCharlie.status, 200);
    assert.equal(kickCharlie.json.team.memberCount, 2);

    // Leader cannot leave while other members exist
    const leaderLeaveFail = await req(env, 'POST', '/api/teams/leave', { cookie: alice.cookie, body: {} });
    assert.equal(leaderLeaveFail.status, 409);
    assert.equal(leaderLeaveFail.json.code, 'LEADER_MUST_TRANSFER');

    // Transfer leader Alice -> Bob
    const transfer = await req(env, 'POST', `/api/teams/${teamA.id}/transfer-leader`, {
      cookie: alice.cookie,
      body: { targetUserId: bob.user.id }
    });
    assert.equal(transfer.status, 200, transfer.text);
    assert.equal(transfer.json.team.viewerRole, 'member');
    assert.equal(transfer.json.team.inviteCode, undefined);

    // Alice can no longer edit; Bob is now leader and CAN edit
    assert.equal((await req(env, 'PATCH', `/api/teams/${teamA.id}`, { cookie: alice.cookie, body: { bio: 'no longer leader' } })).status, 403);
    const bobMe = await req(env, 'GET', '/api/teams/me', { cookie: bob.cookie });
    assert.equal(bobMe.json.team.viewerRole, 'leader');
    assert.equal(bobMe.json.team.inviteCode, regen.json.inviteCode);

    // Alice leaves Team A cleanly
    const aliceLeave = await req(env, 'POST', '/api/teams/leave', { cookie: alice.cookie, body: {} });
    assert.equal(aliceLeave.status, 200);
    assert.equal(aliceLeave.json.left, true);
    assert.equal(aliceLeave.json.disbanded, false);

    // Privacy Compliance Tests:
    // Set Dave = anonymous, Eve = off (opt-out), Frank = public + hideLevel
    await req(env, 'PATCH', '/api/leaderboard/preferences', {
      cookie: dave.cookie,
      body: { mode: 'anonymous', avatarId: 'avatar-blue-whale-reference' }
    });
    await req(env, 'PATCH', '/api/leaderboard/preferences', {
      cookie: eve.cookie,
      body: { mode: 'off' }
    });
    await req(env, 'PATCH', '/api/leaderboard/preferences', {
      cookie: frank.cookie,
      body: { mode: 'public', hideLevel: true }
    });

    // Seed verified source records with rating/OP/level for Dave, Eve, Frank
    const now = Date.now();
    const seedSource = async (uid, srcId, playerName, rating, op, opMax, level, syncedAt) => {
      const meta = JSON.stringify({
        cnRating: rating,
        cnOp: op,
        cnOpMax: opMax,
        cnOpPct: Number(((op / opMax) * 100).toFixed(2)),
        player: { name: playerName, rating, level, rating_possession: 'gold' }
      });
      await DB.prepare(
        `INSERT INTO sources(id, user_id, provider, mode, friend_code, credentials, payload, summary_meta, preferences, synced_at)
         VALUES(?, ?, 'fish', 'personal', ?, '{}', '{}', ?, '{}', ?)`
      ).bind(srcId, uid, 'fc_' + srcId, meta, syncedAt).run();
    };

    const oldTs = now - 30 * 24 * 3600 * 1000; // 30 days ago (outside 14d window)
    await seedSource(dave.user.id, 'src_dave', 'DaveSecretIGN', 16.55, 12345.67, 20000, 88, oldTs);
    await seedSource(eve.user.id, 'src_eve', 'EveOptOutIGN', 17.12, 18000.5, 20000, 99, oldTs);
    await seedSource(frank.user.id, 'src_frank', 'FrankPublicIGN', 16.88, 15000.25, 20000, 77, oldTs);

    // Dave (anonymous) creates Team Privacy; Eve & Frank join
    const createPriv = await req(env, 'POST', '/api/teams', {
      cookie: dave.cookie,
      body: { name: 'Privacy Squad', tag: 'PRIV', isPublic: true }
    });
    assert.equal(createPriv.status, 201);
    const teamPriv = createPriv.json.team;
    await req(env, 'POST', '/api/teams/join', { cookie: eve.cookie, body: { teamId: teamPriv.id } });
    await req(env, 'POST', '/api/teams/join', { cookie: frank.cookie, body: { teamId: teamPriv.id } });

    // Guest views Team Privacy detail -> verify strict privacy rules
    const privDetail = await req(env, 'GET', `/api/teams/${teamPriv.id}`);
    assert.equal(privDetail.status, 200);
    // Leader name must be masked as anonymous (must NOT leak Dave匿名 or DaveSecretIGN)
    assert.ok(privDetail.json.team.leader.name.includes('【匿名】'), 'Anonymous leader must be masked: ' + privDetail.json.team.leader.name);
    assert.ok(!privDetail.json.team.leader.name.includes('Dave'));
    assert.equal(privDetail.json.team.inviteCode, undefined);

    const members = privDetail.json.team.members;
    const daveRow = members.find(m => m.role === 'leader');
    assert.ok(daveRow.isAnonymous);
    assert.ok(!daveRow.displayName.includes('Dave'));
    assert.equal(daveRow.level, null, 'Anonymous member level must be hidden');
    assert.equal(daveRow.userId, undefined, 'Non-leader viewer must not receive userId');

    const eveRow = members.find(m => m.statsHidden === true);
    assert.ok(eveRow, 'Opted-out member must have statsHidden=true');
    assert.equal(eveRow.rating, null, 'Opted-out member rating must be hidden');
    assert.equal(eveRow.op, null, 'Opted-out member OP must be hidden');
    assert.equal(eveRow.opPct, null);
    assert.equal(eveRow.level, null);
    assert.equal(eveRow.board, 'none');

    const frankRow = members.find(m => m.displayName === 'FrankPublicIGN');
    assert.ok(frankRow, 'Public member should show display name');
    assert.equal(frankRow.rating, 16.88);
    assert.equal(frankRow.op, 15000.25);
    assert.equal(frankRow.level, null, 'Public member with hideLevel=true must hide level');

    // Activity Leaderboard Ranking, Real Signals & Ties:
    // Create two more teams: Charlie (Solo) & Alice (Solo) to verify exact scores & tie rank
    const createC = await req(env, 'POST', '/api/teams', {
      cookie: charlie.cookie,
      body: { name: 'Tie Squad C', tag: 'TIEC', isPublic: true }
    });
    assert.equal(createC.status, 201);
    const teamC = createC.json.team;

    const createD = await req(env, 'POST', '/api/teams', {
      cookie: alice.cookie,
      body: { name: 'Tie Squad A', tag: 'TIEA', isPublic: true }
    });
    assert.equal(createD.status, 201);
    const teamD = createD.json.team;

    // Reset last_visit_at to outside window for everyone so we control exact signals cleanly
    await DB.prepare('UPDATE users SET last_visit_at = ?').bind(oldTs).run();

    // Give Team Privacy (3 members) strong real signals:
    // - Dave: 2 recent source_snapshots + 1 checkin
    // - Frank: 1 recent source_snapshot (and old snapshot outside window which must NOT count)
    await DB.prepare(
      `INSERT INTO source_snapshots(source_id, recorded_at, fingerprint, summary, changes, records)
       VALUES('src_dave', ?, 'fp1', '{}', '[]', '[]'),
             ('src_dave', ?, 'fp2', '{}', '[]', '[]'),
             ('src_frank', ?, 'fp3', '{}', '[]', '[]'),
             ('src_frank', ?, 'fp_old', '{}', '[]', '[]')`
    ).bind(now - 3600_000, now - 7200_000, now - 3600_000, oldTs).run();

    // Dave checks in twice -> second check-in is idempotent (alreadyCheckedIn: true)
    const ck1 = await req(env, 'POST', '/api/teams/checkin', { cookie: dave.cookie, body: {} });
    assert.equal(ck1.status, 200);
    assert.equal(ck1.json.alreadyCheckedIn, false);
    const ck2 = await req(env, 'POST', '/api/teams/checkin', { cookie: dave.cookie, body: {} });
    assert.equal(ck2.status, 200);
    assert.equal(ck2.json.alreadyCheckedIn, true);

    // Charlie (Team C) and Alice (Team D) each do 1 check-in -> exact tie!
    await req(env, 'POST', '/api/teams/checkin', { cookie: charlie.cookie, body: {} });
    await req(env, 'POST', '/api/teams/checkin', { cookie: alice.cookie, body: {} });

    // Bob (Team A) has 0 signals inside the 14-day window -> score 0
    const lb = await req(env, 'GET', '/api/teams/leaderboard', { cookie: dave.cookie });
    assert.equal(lb.status, 200);
    assert.equal(lb.json.totalTeams, 4);
    assert.ok(lb.json.rules.notice.includes('测试站预览规则'));

    const rows = lb.json.rows;
    // Expected scores:
    // - teamPriv:
    //   Dave: active(25) + 2 syncs(24) + 1 checkin(10) = 59
    //   Frank: active(25) + 1 sync(12) = 37 (old snapshot ignored!)
    //   Eve: 0
    //   Cohesion (2 active): +15 -> total = 111
    // - teamC: Charlie: active(25) + 1 checkin(10) = 35
    // - teamD: Alice: active(25) + 1 checkin(10) = 35
    // - teamA: Bob: 0
    assert.equal(rows[0].id, teamPriv.id);
    assert.equal(rows[0].rank, 1);
    assert.equal(rows[0].tied, false);
    assert.equal(rows[0].activityScore, 111);
    assert.equal(rows[0].activeMemberCount, 2);
    assert.equal(rows[0].isMyTeam, true);

    // Tied #2 teams
    assert.equal(rows[1].rank, 2);
    assert.equal(rows[1].tied, true);
    assert.equal(rows[1].activityScore, 35);
    assert.equal(rows[2].rank, 2);
    assert.equal(rows[2].tied, true);
    assert.equal(rows[2].activityScore, 35);

    // #4 team (0 pts)
    assert.equal(rows[3].id, teamA.id);
    assert.equal(rows[3].rank, 4);
    assert.equal(rows[3].tied, false);
    assert.equal(rows[3].activityScore, 0);

    // Official 8-tier Team Emblem resolution check
    assert.equal(rows[0].emblem?.id, 'rainbow', '#1 team with >=100 score earns Rainbow emblem');
    assert.equal(rows[3].emblem?.id, 'normal', '0-point team starts at Normal emblem');
    assert.equal(resolveTeamEmblemTier(12, 520, 80).id, 'gold');
    assert.equal(resolveTeamEmblemTier(80, 520, 100).id, 'purple');
    assert.equal(resolveTeamEmblemTier(80, 320, 100).id, 'red');
    assert.equal(resolveTeamEmblemTier(80, 180, 100).id, 'yellow');
    assert.equal(resolveTeamEmblemTier(80, 80, 100).id, 'green');
    assert.equal(resolveTeamEmblemTier(80, 10, 100).id, 'normal');

    // Session carries lightweight devTeam summary for Home Passport banner on dev
    const daveSession = await req(env, 'GET', '/api/session', { cookie: dave.cookie });
    assert.equal(daveSession.status, 200);
    assert.equal(daveSession.json.devTeam?.id, teamPriv.id);
    assert.equal(daveSession.json.devTeam?.emblem?.id, 'rainbow');
    assert.equal(daveSession.json.devTeam?.checkedInToday, true);

    // Notice & maxMembers update
    const patchMeta = await req(env, 'PATCH', `/api/teams/${teamPriv.id}`, {
      cookie: dave.cookie,
      body: { notice: '本周队内课题冲分！\n记得每日打卡', maxMembers: 20 }
    });
    assert.equal(patchMeta.status, 200);
    assert.equal(patchMeta.json.team.notice, '本周队内课题冲分！\n记得每日打卡');
    assert.equal(patchMeta.json.team.maxMembers, 20);
    // Outsider cannot see internal team notice
    const outsiderDetail = await req(env, 'GET', `/api/teams/${teamPriv.id}`, { cookie: charlie.cookie });
    assert.equal(outsiderDetail.json.team.notice, '');

    // Team Original Course (PUT -> live member scoreboard respecting privacy -> DELETE)
    const nonLeaderCourse = await req(env, 'PUT', `/api/teams/${teamPriv.id}/course`, {
      cookie: frank.cookie,
      body: { title: '非法修改', songs: [{ id: 2652, difficulty: 3 }] }
    });
    assert.equal(nonLeaderCourse.status, 403);
    const setCourse = await req(env, 'PUT', `/api/teams/${teamPriv.id}/course`, {
      cookie: dave.cookie,
      body: {
        title: '每周三连热身课题',
        note: '全员冲 SSS+',
        songs: [{ id: 2652, difficulty: 3 }]
      }
    });
    assert.equal(setCourse.status, 200, setCourse.text);
    assert.equal(setCourse.json.team.course?.title, '每周三连热身课题');
    assert.equal(setCourse.json.team.course?.songs?.length, 1);
    assert.ok(Array.isArray(setCourse.json.team.courseBoard) && setCourse.json.team.courseBoard.length === 3);
    // Eve is privacy='off' -> course score must stay hidden
    const eveCourseRow = setCourse.json.team.courseBoard.find(r => r.statsHidden);
    assert.ok(eveCourseRow && eveCourseRow.totalScore === null, 'privacy=off member score hidden on Team Course board');

    // Team Bulletin Board (members-only: outsider 403, member post 201, leader pin 200, author/leader delete 200)
    const outsiderPosts = await req(env, 'GET', `/api/teams/${teamPriv.id}/posts`, { cookie: charlie.cookie });
    assert.equal(outsiderPosts.status, 403);
    const frankPost = await req(env, 'POST', `/api/teams/${teamPriv.id}/posts`, {
      cookie: frank.cookie,
      body: { content: '今晚 8 点一起推课题！' }
    });
    assert.equal(frankPost.status, 201, frankPost.text);
    const postId = frankPost.json.id;
    assert.equal(frankPost.json.posts.length, 1);
    const frankPinTry = await req(env, 'PATCH', `/api/teams/${teamPriv.id}/posts/${postId}`, {
      cookie: frank.cookie,
      body: { isPinned: true }
    });
    assert.equal(frankPinTry.status, 403, 'only leader can pin team posts');
    const leaderPin = await req(env, 'PATCH', `/api/teams/${teamPriv.id}/posts/${postId}`, {
      cookie: dave.cookie,
      body: { isPinned: true }
    });
    assert.equal(leaderPin.status, 200);
    assert.equal(leaderPin.json.posts[0].isPinned, true);
    const delPost = await req(env, 'DELETE', `/api/teams/${teamPriv.id}/posts/${postId}`, { cookie: frank.cookie });
    assert.equal(delPost.status, 200);
    assert.equal(delPost.json.posts.length, 0);

    // Clear Team Course
    const clearCourse = await req(env, 'DELETE', `/api/teams/${teamPriv.id}/course`, { cookie: dave.cookie });
    assert.equal(clearCourse.status, 200);
    assert.equal(clearCourse.json.team.course, null);

    // Solo leader Bob leaves Team A -> auto-disbands Team A
    const bobSoloLeave = await req(env, 'POST', '/api/teams/leave', { cookie: bob.cookie, body: {} });
    assert.equal(bobSoloLeave.status, 200);
    assert.equal(bobSoloLeave.json.disbanded, true);
    assert.equal((await req(env, 'GET', `/api/teams/${teamA.id}`)).status, 404);

    // Leader Dave explicitly disbands Team Privacy -> Eve & Frank freed too
    const disbandPriv = await req(env, 'DELETE', `/api/teams/${teamPriv.id}`, { cookie: dave.cookie });
    assert.equal(disbandPriv.status, 200);
    assert.equal(disbandPriv.json.disbanded, true);
    assert.equal((await req(env, 'GET', `/api/teams/${teamPriv.id}`)).status, 404);
    const eveMeAfter = await req(env, 'GET', '/api/teams/me', { cookie: eve.cookie });
    assert.equal(eveMeAfter.json.team, null);

    DB.close();
    console.log('✓ 3. Full Team CRUD, RBAC, 1-team limit, privacy & leaderboard ranking/tie tests passed');
  }

  console.log('PASS: dev-teams-leaderboard');
} finally {
  rmSync(tmpDir, { recursive: true, force: true });
}
