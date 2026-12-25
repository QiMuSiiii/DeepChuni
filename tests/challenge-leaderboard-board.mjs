// 当期课题榜必须按与 OP / Rating 榜相同的口径发布玩家底板。
import assert from 'node:assert/strict';
import { localDB } from '../scripts/local-db.mjs';
import worker from '../worker/index.js';

const DB = localDB();
const base = 'https://challenge-board.test';
const env = { DB, DATA_KEY: '43'.repeat(32) };
let seq = 0;

async function call(url, method = 'GET', data, cookie = '') {
  const req = new Request(base + url, {
    method,
    headers: { Origin: base, Cookie: cookie, 'CF-Connecting-IP': '127.0.4.' + (++seq), ...(data !== undefined ? { 'Content-Type': 'application/json' } : {}) },
    ...(data !== undefined ? { body: JSON.stringify(data) } : {})
  });
  const r = await worker.fetch(req, env, { waitUntil: p => p.catch(() => {}) });
  const text = await r.text();
  return { status: r.status, cookie: r.headers.get('Set-Cookie')?.split(';')[0] || '', data: (r.headers.get('Content-Type') || '').includes('json') ? JSON.parse(text) : text, text };
}

async function player(username, displayName, { board, rating, cnOp, prefBoard = 'silver' } = {}) {
  const reg = await call('/api/auth/register', 'POST', { username, password: username + '-password', displayName });
  assert.equal(reg.status, 201, 'register ' + username + ': ' + JSON.stringify(reg.data));
  if (board == null) return { cookie: reg.cookie, user: reg.data.user };
  const id = username + '-src', now = Date.now();
  const payload = {
    player: { name: displayName, level: 70, rating, rating_possession: board, trophy: { name: 'BOARD_TROPHY', color: 'gold' }, character: { id: 480, name: '明坂 芹菜', level: 80 } },
    scores: [{ id: 2652, level_index: 3, score: 1009000, full_combo: 'alljustice' }],
    meta: { version: 24500 }
  };
  const summary = { player: payload.player, cnOp, cnOpMax: 200000, cnOpPct: (cnOp / 200000) * 100, cnRating: rating, partial: false, scoreCount: 1 };
  await DB.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,preferences,summary_meta,synced_at,sample_eligible,source_tag) VALUES(?,?,'lxns','oauth',?,'',?,?,?,?,1,'cn_arcade')")
    .bind(id, reg.data.user.id, String(400000000000 + seq), JSON.stringify(payload), JSON.stringify({ avatar: 'character-10', board: prefBoard }), JSON.stringify(summary), now).run();
  await DB.prepare('UPDATE users SET active_source_id=? WHERE id=?').bind(id, reg.data.user.id).run();
  return { cookie: reg.cookie, user: reg.data.user, sourceId: id };
}

try {
  const kiwi = await player('chbd_kiwi', '虹极选手', { board: 'kiwami', rating: 17.2, cnOp: 200000 });
  const rain = await player('chbd_rain', '虹底选手', { board: 'rainbow', rating: 17.1, cnOp: 199000 });
  const gold = await player('chbd_gold', '金底选手', { board: 'gold', rating: 16.8, cnOp: 198000, prefBoard: 'silver' });
  const silver = await player('chbd_silver', '银底选手', { board: 'silver', rating: 16.5, cnOp: 197000 });
  const none = await player('chbd_none', '无底选手', { board: 'none', rating: 15.2, cnOp: 160000 });
  const hidden = await player('chbd_hide', '隐底选手', { board: 'platina', rating: 16.9, cnOp: 198500 });
  const anon = await player('chbd_anon', '匿名选手', { board: 'rainbow', rating: 17.05, cnOp: 198800 });
  const unbound = await player('chbd_none_src', '无源选手');

  await call('/api/challenges');
  const now = Date.now();
  await DB.prepare(`INSERT INTO dev_challenges(id,title,description,songs_json,tiers_json,status,starts_at,ends_at,sort_order,created_at,updated_at)
    VALUES('ch-board-1','底板课题','board fixture','[]','[]','active',?,?,1,?,?)`).bind(now - 86400000, now + 86400000, now, now).run();
  const completions = [
    ['cc-bd-1', kiwi.user.id, 3038000],
    ['cc-bd-2', rain.user.id, 3037000],
    ['cc-bd-3', gold.user.id, 3036000],
    ['cc-bd-4', silver.user.id, 3035000],
    ['cc-bd-5', none.user.id, 3034000],
    ['cc-bd-6', hidden.user.id, 3033000],
    ['cc-bd-7', anon.user.id, 3032000],
    ['cc-bd-8', unbound.user.id, 3031000]
  ];
  for (const [id, userId, score] of completions) {
    await DB.prepare(`INSERT INTO dev_challenge_completions(id,challenge_id,user_id,tier_id,tier_name,reward,verified_by,total_score,best_score,first_clear_at,best_updated_at,cleared_tier_count,achieved_at,updated_at)
      VALUES(?,'ch-board-1',?,'t1','达成','+1','sync',?,?,?,?,1,?,?)`).bind(id, userId, score, score, now, now, now, now).run();
  }

  await call('/api/leaderboard/preferences', 'PATCH', { hideBoard: true }, hidden.cookie);
  await call('/api/leaderboard/preferences', 'PATCH', { mode: 'anonymous' }, anon.cookie);

  const wall = await call('/api/challenges/ch-board-1/clear-wall');
  assert.equal(wall.status, 200, wall.text);
  const byName = Object.fromEntries((wall.data.entries || []).map(row => [row.displayName, row]));
  assert.equal(wall.data.entries.length, 8);
  for (const row of wall.data.entries) {
    assert.ok(['none', 'silver', 'gold', 'platina', 'rainbow', 'kiwami'].includes(row.board), 'every challenge row publishes a board: ' + JSON.stringify(row));
  }

  const op = await call('/api/leaderboard?type=op');
  assert.equal(op.status, 200, op.text);
  const opByName = Object.fromEntries((op.data.rows || []).map(row => [row.name, row]));

  assert.equal(byName['隐底选手'].board, 'none', 'hideBoard publishes none');
  assert.equal(byName['无源选手'].board, 'none', 'players without a source fall back to none');
  assert.equal(byName['无底选手'].board, 'none');
  assert.equal(byName['金底选手'].board, opByName['金底选手']?.board, 'profile board preference must not override the leaderboard board');

  const anonRow = wall.data.entries.find(row => /【匿名】$/.test(row.displayName));
  assert.ok(anonRow, 'anonymous player remains on the wall');
  assert.notEqual(anonRow.board, 'none', 'anonymous rows still publish the real board');

  for (const name of ['虹极选手', '虹底选手', '金底选手', '银底选手', '无底选手']) {
    assert.ok(opByName[name], name + ' must appear on the OP leaderboard for board comparison');
    assert.equal(byName[name].board, opByName[name].board, name + ' challenge board must match the OP leaderboard');
  }
  assert.equal(opByName['隐底选手']?.board, 'none');
  const opAnon = (op.data.rows || []).find(row => /【匿名】$/.test(row.name));
  assert.equal(opAnon?.board, anonRow.board, 'anonymous challenge board matches the OP leaderboard');
  assert.ok(wall.data.entries.some(row => row.board !== 'none'), 'at least one challenge row publishes a non-none board');
  assert.ok(wall.data.entries.every(row => row.highestTierTrophy === null), 'challenge without site_trophy tier rewards returns null highestTierTrophy');

  // Verify highestTierTrophy resolves each player's highest achieved tier's site_trophy (ignoring personal equipment)
  await call('/api/collectibles/me');
  await DB.batch([
    DB.prepare(`INSERT OR IGNORE INTO dev_collectible_items(id,type,name,description,plate_tone,fx_preset,rarity,source_tag,status,created_at,updated_at)
      VALUES('xmas-prism-snow-4','site_trophy','星穹降雪时刻','4 档圣诞称号','xmas-prism-snow-4','holo-prism','epic','challenge_exclusive','active',?,?)`).bind(now, now),
    DB.prepare(`INSERT OR IGNORE INTO dev_collectible_items(id,type,name,description,plate_tone,fx_preset,rarity,source_tag,status,created_at,updated_at)
      VALUES('xmas-prism-snow-6','site_trophy','圣夜星穹·万晶同辉','6 档圣诞称号','xmas-prism-snow-6','holo-prism','legendary','challenge_exclusive','active',?,?)`).bind(now, now),
    DB.prepare(`INSERT OR IGNORE INTO dev_collectible_items(id,type,name,description,plate_tone,fx_preset,rarity,source_tag,status,created_at,updated_at)
      VALUES('personal-shop-trophy','site_trophy','个人佩戴商店称号','非本课题称号','gold','foil-sweep','rare','shop','active',?,?)`).bind(now, now),
    DB.prepare(`INSERT OR IGNORE INTO dev_user_collectibles(user_id,item_id,grant_key,reason,acquired_at) VALUES(?,'personal-shop-trophy','gk-shop-1','test',?)`).bind(gold.user.id, now),
    DB.prepare(`INSERT OR REPLACE INTO dev_user_equipment(user_id,slot,item_id,fx_enabled) VALUES(?,'site_trophy','personal-shop-trophy',1)`).bind(gold.user.id)
  ]);

  const tieredSongs = JSON.stringify([{ id: 2652, difficulty: 3, title: 'Sample', level: '15', constant: 15.2 }]);
  const tieredDef = JSON.stringify([
    { id: 'tier_4', name: '4 档', minTotalScore: 3020000, minPerSongScore: null, minLamp: '', reward: '4 档称号', currencyAmount: 10, collectibleIds: ['xmas-prism-snow-4'] },
    { id: 'tier_6', name: '6 档', minTotalScore: 3028000, minPerSongScore: null, minLamp: '', reward: '6 档称号', currencyAmount: 30, collectibleIds: ['xmas-prism-snow-6'] },
    { id: 'tier_bonus', name: '附加档', minTotalScore: 3029000, minPerSongScore: null, minLamp: '', reward: '+50 企鹅币', currencyAmount: 50, collectibleIds: [] }
  ]);
  await DB.prepare(`INSERT INTO dev_challenges(id,title,description,songs_json,tiers_json,status,starts_at,ends_at,sort_order,created_at,updated_at)
    VALUES('ch-tier-trophy','档位称号课题','tier trophy fixture',?,?,'active',?,?,2,?,?)`).bind(tieredSongs, tieredDef, now - 86400000, now + 86400000, now, now).run();
  await DB.batch([
    // kiwi: cleared tier_6, NO personal site_trophy equipped -> must show tier_6 trophy
    DB.prepare(`INSERT INTO dev_challenge_completions(id,challenge_id,user_id,tier_id,tier_name,reward,verified_by,total_score,best_score,first_clear_at,best_updated_at,cleared_tier_count,achieved_at,updated_at)
      VALUES('cct-1','ch-tier-trophy',?,'tier_6','6 档','6 档称号','sync',3029737,3029737,?,?,6,?,?)`).bind(kiwi.user.id, now, now, now, now),
    // gold: cleared tier_4, HAS personal-shop-trophy equipped -> highestTierTrophy must be tier_4 trophy (NOT personal-shop-trophy), while equipped stays intact
    DB.prepare(`INSERT INTO dev_challenge_completions(id,challenge_id,user_id,tier_id,tier_name,reward,verified_by,total_score,best_score,first_clear_at,best_updated_at,cleared_tier_count,achieved_at,updated_at)
      VALUES('cct-2','ch-tier-trophy',?,'tier_4','4 档','4 档称号','sync',3024609,3024609,?,?,4,?,?)`).bind(gold.user.id, now, now, now, now),
    // rain: cleared tier_bonus (no trophy itself) + granted tier_6 -> falls back to tier_6 trophy
    DB.prepare(`INSERT INTO dev_challenge_completions(id,challenge_id,user_id,tier_id,tier_name,reward,verified_by,total_score,best_score,first_clear_at,best_updated_at,cleared_tier_count,achieved_at,updated_at)
      VALUES('cct-3','ch-tier-trophy',?,'tier_bonus','附加档','+50 企鹅币','sync',3029500,3029500,?,?,7,?,?)`).bind(rain.user.id, now, now, now, now),
    DB.prepare(`INSERT INTO dev_challenge_tier_grants(id,challenge_id,user_id,tier_id,tier_name,reward_snapshot_json,evidence_json,verified_by,granted_at)
      VALUES('gr-rain-4','ch-tier-trophy',?,'tier_4','4 档','{}','{}','sync',?)`).bind(rain.user.id, now),
    DB.prepare(`INSERT INTO dev_challenge_tier_grants(id,challenge_id,user_id,tier_id,tier_name,reward_snapshot_json,evidence_json,verified_by,granted_at)
      VALUES('gr-rain-6','ch-tier-trophy',?,'tier_6','6 档','{}','{}','sync',?)`).bind(rain.user.id, now),
    // anon: cleared tier_6 anonymously -> still gets challenge tier_6 trophy & real board
    DB.prepare(`INSERT INTO dev_challenge_completions(id,challenge_id,user_id,tier_id,tier_name,reward,verified_by,total_score,best_score,first_clear_at,best_updated_at,cleared_tier_count,achieved_at,updated_at)
      VALUES('cct-4','ch-tier-trophy',?,'tier_6','6 档','6 档称号','sync',3028900,3028900,?,?,6,?,?)`).bind(anon.user.id, now, now, now, now)
  ]);

  const trophyWall = await call('/api/challenges/ch-tier-trophy/clear-wall');
  assert.equal(trophyWall.status, 200, trophyWall.text);
  const tByName = Object.fromEntries((trophyWall.data.entries || []).map(row => [row.displayName, row]));
  assert.equal(tByName['虹极选手']?.highestTierId, 'tier_6');
  assert.equal(tByName['虹极选手']?.highestTierTrophy?.id, 'xmas-prism-snow-6', 'player without equipped trophy receives highest achieved tier trophy');
  assert.equal(tByName['虹极选手']?.highestTierTrophy?.plateTone, 'xmas-prism-snow-6');
  assert.equal(tByName['金底选手']?.highestTierId, 'tier_4');
  assert.equal(tByName['金底选手']?.highestTierTrophy?.id, 'xmas-prism-snow-4', 'highestTierTrophy uses achieved tier trophy rather than personal equipped trophy');
  assert.equal(tByName['金底选手']?.equipped?.site_trophy?.id, 'personal-shop-trophy', 'equipped.site_trophy stays preserved for Leaderboard');
  assert.equal(tByName['虹底选手']?.highestTierTrophy?.id, 'xmas-prism-snow-6', 'tier without trophy falls back to strongest granted tier trophy');
  const tAnon = trophyWall.data.entries.find(row => /【匿名】$/.test(row.displayName));
  assert.equal(tAnon?.highestTierTrophy?.id, 'xmas-prism-snow-6', 'anonymous row still publishes challenge highest tier trophy');
  assert.equal(tAnon?.equipped?.site_trophy ?? null, null, 'anonymous row still hides personal equipped trophy');

  console.log('PASS challenge-leaderboard-board: clear-wall publishes boards and highest achieved tier trophies identically across public / anonymous / fallback cases');
} finally {
  DB.close?.();
}
