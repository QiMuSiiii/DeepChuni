// Generates deterministic, idempotent SQL (INSERT OR IGNORE) for supplementary synthetic
// edge-case personas on dev.deepchuni.xyz. Never modifies or deletes real tester accounts.

import { writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const SEED_TS = 1797283200000;
const SEED_ISO = '2026-12-15T00:00:00.000Z';
const DUMMY_HASH = '0'.repeat(64);
const DUMMY_SALT = '1'.repeat(64);
const DUMMY_CREDS = '0'.repeat(24) + ':' + '0'.repeat(32);

const SEED_SONGS = [
  { id: 7, title: '初音ミクの消失', level: '14+' },
  { id: 33, title: 'Blue Noise', level: '14+' },
  { id: 61, title: 'GOLDEN RULE', level: '14+' },
  { id: 63, title: 'Gate of Fate', level: '14+' },
  { id: 72, title: 'Genesis', level: '14+' },
  { id: 76, title: 'luna blu', level: '14+' },
  { id: 90, title: "L'épisode", level: '14+' },
  { id: 101, title: 'Tango Rouge', level: '14+' },
  { id: 103, title: 'エンドマークに希望と涙を添えて', level: '15' },
  { id: 106, title: '宛城、炎上！！', level: '15' },
  { id: 135, title: 'Vallista', level: '14+' },
  { id: 137, title: 'Angel dust', level: '15' },
  { id: 141, title: '閃鋼のブリューナク', level: '14+' },
  { id: 144, title: 'Aragami', level: '14+' },
  { id: 159, title: 'ジングルベル', level: '14+' },
  { id: 173, title: 'Halcyon', level: '14+' }
];

function sqlStr(v) {
  if (v === null || v === undefined) return 'NULL';
  const parts = String(v).split('\n').map(p => "'" + p.replaceAll("'", "''") + "'");
  return parts.join(' || char(10) || ');
}

function makeAceScores() {
  return SEED_SONGS.map((s, idx) => {
    const score = idx % 4 === 0 ? 1010000 : idx % 3 === 0 ? 1009450 : 1008600 - idx * 35;
    const fc = score === 1010000 ? 'alljusticecritical' : score >= 1009000 ? 'alljustice' : 'fullcombo';
    return { id: s.id, song_name: s.title, level_index: 3, level: s.level, score, full_combo: fc, full_chain: idx % 5 === 0 ? 'fullchain2' : null };
  });
}

function makeEdgeScores() {
  // Deliberate boundary values: AJC max, SSS+ floor, SSS-1, S floor, AAA-1, low score
  const pattern = [
    { score: 1010000, fc: 'alljusticecritical' },
    { score: 1009000, fc: 'alljustice' },
    { score: 1007499, fc: 'fullcombo' },
    { score: 1000000, fc: null },
    { score: 975000, fc: null },
    { score: 949999, fc: null },
    { score: 850000, fc: null },
    { score: 500000, fc: null }
  ];
  return SEED_SONGS.slice(0, pattern.length).map((s, idx) => ({
    id: s.id,
    song_name: s.title,
    level_index: 3,
    level: s.level,
    score: pattern[idx].score,
    full_combo: pattern[idx].fc,
    full_chain: null
  }));
}

function makeAnonScores() {
  return SEED_SONGS.slice(0, 10).map((s, idx) => ({
    id: s.id,
    song_name: s.title,
    level_index: 3,
    level: s.level,
    score: 1008200 - idx * 120,
    full_combo: idx < 3 ? 'alljustice' : 'fullcombo',
    full_chain: null
  }));
}

export function buildDevSeedSql() {
  const aceScores = makeAceScores();
  const edgeScores = makeEdgeScores();
  const anonScores = makeAnonScores();

  const acePayload = {
    player: { name: 'DevRivalAce', rating: 16.85, rating_possession: 'rainbow', friend_code: '9000000000001', level: 88, reborn_count: 2, character: { id: 10, name: 'チュウニペンギン', level: 50 } },
    scores: aceScores,
    recents: aceScores.slice(0, 5),
    partial: false,
    meta: { provider: '测试站劲敌种子', version: 24527, readAt: SEED_ISO, devSeed: true }
  };
  const aceSummary = {
    player: { name: 'DevRivalAce', rating: 16.85, rating_possession: 'rainbow', friend_code: '9000000000001', level: 88, reborn_count: 2, characterId: 10, characterLevel: 50, characterName: 'チュウニペンギン' },
    cnRating: 16.85, cnRatingChecked: true, cnOp: 1420.5, cnOpPct: 98.42, scoreCount: aceScores.length, partial: false, readAt: SEED_ISO
  };

  const edgePayload = {
    player: { name: '测试边界超长玩家昵称_EdgeCase_01', rating: 14.25, rating_possession: 'silver', friend_code: '9000000000002', level: 12, reborn_count: 0 },
    scores: edgeScores,
    recents: edgeScores.slice(0, 3),
    partial: true,
    meta: { provider: '测试站边界种子', version: 24527, readAt: SEED_ISO, devSeed: true, warnings: ['该合成档案用于测试超长昵称截断、残缺数据提示与分数边界渲染。'] }
  };
  const edgeSummary = {
    player: { name: '测试边界超长玩家昵称_EdgeCase_01', rating: 14.25, rating_possession: 'silver', friend_code: '9000000000002', level: 12, reborn_count: 0 },
    cnRating: 14.25, cnRatingChecked: true, cnOp: 612.25, cnOpPct: 76.5, scoreCount: edgeScores.length, partial: true, readAt: SEED_ISO
  };

  const anonPayload = {
    player: { name: 'DevAnonInternalName', rating: 16.12, rating_possession: 'platina', friend_code: '9000000000003', level: 65, reborn_count: 1 },
    scores: anonScores,
    recents: anonScores.slice(0, 3),
    partial: false,
    meta: { provider: '测试站匿名种子', version: 24527, readAt: SEED_ISO, devSeed: true }
  };
  const anonSummary = {
    player: { name: 'DevAnonInternalName', rating: 16.12, rating_possession: 'platina', friend_code: '9000000000003', level: 65, reborn_count: 1 },
    cnRating: 16.12, cnRatingChecked: true, cnOp: 890.0, cnOpPct: 94.1, scoreCount: anonScores.length, partial: false, readAt: SEED_ISO
  };

  const lines = [
    '-- DeepChuni Dev Supplementary Synthetic Seed (idempotent, non-destructive)',
    // Users (password_login_enabled = 0, cannot be logged into directly)
    `INSERT OR IGNORE INTO users(id,username,display_name,password_hash,password_salt,password_login_enabled,active_source_id,preferences_json,created_at) VALUES(${sqlStr('dev-seed-user-rival-ace')},${sqlStr('dev_rival_ace')},${sqlStr('DevRivalAce')},${sqlStr(DUMMY_HASH)},${sqlStr(DUMMY_SALT)},0,${sqlStr('dev-seed-src-rival-ace')},${sqlStr(JSON.stringify({ leaderboard: { mode: 'public', hideLevel: false } }))},${SEED_TS});`,
    `INSERT OR IGNORE INTO users(id,username,display_name,password_hash,password_salt,password_login_enabled,active_source_id,preferences_json,created_at) VALUES(${sqlStr('dev-seed-user-edge-ui')},${sqlStr('dev_edge_ui')},${sqlStr('测试边界超长玩家昵称_EdgeCase_01')},${sqlStr(DUMMY_HASH)},${sqlStr(DUMMY_SALT)},0,${sqlStr('dev-seed-src-edge-ui')},${sqlStr(JSON.stringify({ leaderboard: { mode: 'public', hideLevel: false } }))},${SEED_TS});`,
    `INSERT OR IGNORE INTO users(id,username,display_name,password_hash,password_salt,password_login_enabled,active_source_id,preferences_json,created_at) VALUES(${sqlStr('dev-seed-user-anon-edge')},${sqlStr('dev_anon_edge')},${sqlStr('DevAnonInternalName')},${sqlStr(DUMMY_HASH)},${sqlStr(DUMMY_SALT)},0,${sqlStr('dev-seed-src-anon-edge')},${sqlStr(JSON.stringify({ leaderboard: { mode: 'anonymous', avatarId: 'mascot-0', hideLevel: true } }))},${SEED_TS});`,
    // Sources (sample_opted_out = 1 so synthetic data never pollutes local sample pools)
    `INSERT OR IGNORE INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,summary_meta,preferences,source_tag,sample_eligible,sample_opted_out,synced_at,bound_at) VALUES(${sqlStr('dev-seed-src-rival-ace')},${sqlStr('dev-seed-user-rival-ace')},'lxns','prod-snapshot','9000000000001',${sqlStr(DUMMY_CREDS)},${sqlStr(JSON.stringify(acePayload))},${sqlStr(JSON.stringify(aceSummary))},${sqlStr(JSON.stringify({ board: 'rainbow', displayName: 'DevRivalAce' }))},'cn_arcade',0,1,${SEED_TS},${SEED_TS});`,
    `INSERT OR IGNORE INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,summary_meta,preferences,source_tag,sample_eligible,sample_opted_out,synced_at,bound_at) VALUES(${sqlStr('dev-seed-src-edge-ui')},${sqlStr('dev-seed-user-edge-ui')},'fish','prod-snapshot','9000000000002',${sqlStr(DUMMY_CREDS)},${sqlStr(JSON.stringify(edgePayload))},${sqlStr(JSON.stringify(edgeSummary))},${sqlStr(JSON.stringify({ board: 'silver', displayName: '测试边界超长玩家昵称_EdgeCase_01' }))},'cn_arcade',0,1,${SEED_TS},${SEED_TS});`,
    `INSERT OR IGNORE INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,summary_meta,preferences,source_tag,sample_eligible,sample_opted_out,synced_at,bound_at) VALUES(${sqlStr('dev-seed-src-anon-edge')},${sqlStr('dev-seed-user-anon-edge')},'direct','prod-snapshot','9000000000003',${sqlStr(DUMMY_CREDS)},${sqlStr(JSON.stringify(anonPayload))},${sqlStr(JSON.stringify(anonSummary))},${sqlStr(JSON.stringify({ board: 'platina' }))},'cn_arcade',0,1,${SEED_TS},${SEED_TS});`,
    // Public showcases + rival_enabled = 1 for immediate 1v1 rival & /u/:handle testing
    `INSERT OR IGNORE INTO user_showcase199(user_id,handle,showcase_enabled,rival_enabled,bio,pinned_json,updated_at) VALUES(${sqlStr('dev-seed-user-rival-ace')},'dev-rival-ace',1,1,${sqlStr('测试站内置高分段劲敌样本（可在劲敌 1v1 中添加 @dev-rival-ace 进行对比测试）')},${sqlStr(JSON.stringify([{ id: 103, level_index: 3, note: 'AJC 边界验证曲' }, { id: 106, level_index: 3, note: '15.0 定数对照' }]))},${SEED_TS});`,
    `INSERT OR IGNORE INTO user_showcase199(user_id,handle,showcase_enabled,rival_enabled,bio,pinned_json,updated_at) VALUES(${sqlStr('dev-seed-user-edge-ui')},'dev-edge-ui',1,1,${sqlStr('这是一段用于检验长文本换行、超长英文单词 Supercalifragilisticexpialidocious 与移动端展柜布局边界的测试签名。')},${sqlStr(JSON.stringify([{ id: 7, level_index: 3, note: 'SSS+ 边界' }]))},${SEED_TS});`,
    // Local interactive community posts (idempotent via unique submission_key)
    `INSERT OR IGNORE INTO feedbacks(user_id,username,content,is_public,is_anonymous,created_at,kind,title,announced_at,is_admin,status,submission_key) VALUES(${sqlStr('dev-seed-user-rival-ace')},${sqlStr('测试站向导')},${sqlStr('本测试站（dev.deepchuni.xyz）已启用正式站公开数据只读镜像与「正式站账号授权登录」。\n• 排行榜、群体统计、拟合定数与公开心愿实时镜像正式站（Edge 缓存，零生产写回）\n• 点击右上角「登录 / 注册」可用正式站账号一键导入只读成绩快照，或用个人 Token / 直连 HTML / CSV 导入\n• 内置劲敌与展柜边界样本：@dev-rival-ace、@dev-edge-ui（可直接访问 /u/dev-rival-ace 测试展柜与劲敌 1v1）')},1,0,${sqlStr(SEED_ISO)},'announcement',${sqlStr('【测试站】拟真测试环境与隔离说明')},${SEED_TS},1,'pinned','dev-seed-ann-v1');`,
    `INSERT OR IGNORE INTO feedbacks(user_id,username,content,is_public,is_anonymous,created_at,kind,title,is_admin,status,submission_key) VALUES(${sqlStr('dev-seed-user-rival-ace')},${sqlStr('DevRivalAce')},${sqlStr('【本地测试心愿】这是一条保存在测试库的本地帖子，可自由测试点赞、评论、回复与后台状态流转，绝不影响正式站。')},1,0,${sqlStr(SEED_ISO)},'wish','',0,'planned','dev-seed-wish-v1');`,
    `INSERT OR IGNORE INTO feedbacks(user_id,username,content,is_public,is_anonymous,created_at,kind,title,is_admin,status,submission_key) VALUES(${sqlStr('dev-seed-user-anon-edge')},${sqlStr('匿名测试玩家')},${sqlStr('【匿名边界测试】验证匿名心愿徽章、长英文字符断行以及点赞计数刷新是否正常。')},1,1,${sqlStr(SEED_ISO)},'wish','',0,'pending','dev-seed-wish-anon-v1');`
  ];

  // Single-song leaderboard rows for the 3 synthetic personas
  for (const [srcId, list] of [['dev-seed-src-rival-ace', aceScores], ['dev-seed-src-edge-ui', edgeScores], ['dev-seed-src-anon-edge', anonScores]]) {
    for (const r of list) {
      const lamp = r.full_combo || '';
      lines.push(`INSERT OR IGNORE INTO leaderboard_charts107(source_id,song_id,difficulty,score,lamp) VALUES(${sqlStr(srcId)},${r.id},${r.level_index},${r.score},${sqlStr(lamp)});`);
    }
    lines.push(`INSERT OR IGNORE INTO leaderboard_indexed107(source_id,synced_at) VALUES(${sqlStr(srcId)},${SEED_TS});`);
  }

  return lines.join('\n') + '\n';
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const output = process.argv[2];
  if (!output) throw new Error('Usage: node .github/dev/seed.mjs <output.sql>');
  await writeFile(output, buildDevSeedSql(), 'utf8');
}
