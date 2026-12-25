// DeepChuni Dev-Only Team & Team Activity Leaderboard Backend (小队系统 + 活跃度排行榜 + 队内课题 + 留言板)
// - Hard-gated behind DEV_SITE === '1' (never exposed in production; returns 404 when disabled)
// - Zero drizzle migration conflict: creates & evolves isolated dev_team* tables idempotently on first access
// - Enforces 1 team per user atomically via PRIMARY KEY(user_id) on dev_team_members
// - Respects all existing user leaderboard privacy preferences (anonymous, off, hideName/Avatar/Level/Board/Trophy)
// - Delegates activity scoring, ranking & official 8-tier Team Emblem resolution to src/team-activity-rules.js

const DEV_TEAMS_READY = new WeakSet();
const TEAM_INVITE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const TEAM_DEFAULT_MAX_MEMBERS = 30;
const TEAM_MAX_MEMBERS_LIMIT = 50;
const TEAM_COURSE_DIFF_NAMES = ['BASIC', 'ADVANCED', 'EXPERT', 'MASTER', 'ULTIMA', "WORLD'S END"];
const TEAM_THEME_COLORS = [
  '#0ea5e9', '#6366f1', '#10b981', '#f59e0b',
  '#ec4899', '#ef4444', '#8b5cf6', '#14b8a6'
];

export function isTeamsEnabled(env) {
  const modes = [env?.ENVIRONMENT, env?.NODE_ENV].map(v => String(v || '').trim().toLowerCase());
  if (modes.includes('test') && (env?.ENABLE_DEV_TEAMS === '1' || env?.ENABLE_DEV_CHALLENGES === '1')) return true;
  return !modes.includes('production') && env?.DEV_SITE === '1';
}

function teamDayKey(now = Date.now()) {
  return new Date(now + 28800000).toISOString().slice(0, 10);
}

function teamCleanText(raw, maxLen, allowNewlines = false) {
  const normalized = allowNewlines ? String(raw ?? '').replace(/\r\n?/g, '\n') : String(raw ?? '');
  const re = allowNewlines ? /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g : /[\x00-\x1F\x7F]/g;
  const cleaned = normalized.replace(re, '').trim();
  const chars = [...cleaned];
  return chars.length > maxLen ? chars.slice(0, maxLen).join('') : cleaned;
}

function validateTeamName(raw) {
  const name = teamCleanText(raw, 40, false);
  const len = [...name].length;
  if (len < 2 || len > 24) throw new AppError('小队名称长度须为 2–24 个字符', 400, 'INVALID_TEAM_NAME');
  return name;
}

function validateTeamTag(raw) {
  const tag = teamCleanText(raw, 16, false);
  const len = [...tag].length;
  if (len < 2 || len > 6) throw new AppError('小队徽章标签须为 2–6 个字符', 400, 'INVALID_TEAM_TAG');
  if (!/^[\p{L}\p{N}_-]+$/u.test(tag)) {
    throw new AppError('小队标签仅支持中英文、数字、下划线与连字符，不可含空格或特殊符号', 400, 'INVALID_TEAM_TAG');
  }
  return tag;
}

function validateTeamBio(raw) {
  const bio = teamCleanText(raw ?? '', 200, true);
  if ([...bio].length > 160) throw new AppError('小队简介不能超过 160 个字符', 400, 'INVALID_TEAM_BIO');
  return bio;
}

function validateTeamNotice(raw) {
  const notice = teamCleanText(raw ?? '', 340, true);
  if ([...notice].length > 300) throw new AppError('队内公告不能超过 300 个字符', 400, 'INVALID_TEAM_NOTICE');
  return notice;
}

function validateTeamMaxMembers(raw, currentMemberCount = 1) {
  if (raw == null || raw === '') return TEAM_DEFAULT_MAX_MEMBERS;
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 2 || n > TEAM_MAX_MEMBERS_LIMIT) {
    throw new AppError(`小队人数上限须为 2–${TEAM_MAX_MEMBERS_LIMIT} 的整数`, 400, 'INVALID_MAX_MEMBERS');
  }
  if (n < currentMemberCount) {
    throw new AppError(`人数上限不能低于当前成员数（${currentMemberCount} 人）`, 400, 'MAX_MEMBERS_TOO_LOW');
  }
  return n;
}

function validateTeamColor(raw) {
  if (raw == null || raw === '') return TEAM_THEME_COLORS[0];
  const color = String(raw).trim().toLowerCase();
  if (!/^#[0-9a-f]{6}$/.test(color)) throw new AppError('主题色格式无效，请使用 #RRGGBB 十六进制色值', 400, 'INVALID_TEAM_COLOR');
  return color;
}

function validateTeamPostContent(raw) {
  const content = teamCleanText(raw ?? '', 280, true);
  const len = [...content].length;
  if (len < 1 || len > 240) throw new AppError('留言内容须为 1–240 个字符', 400, 'INVALID_POST_CONTENT');
  return content;
}

function teamSongCatalogMap() {
  const map = new Map();
  const add = list => {
    if (!Array.isArray(list)) return;
    for (const s of list) {
      const id = Number(s?.id);
      if (!Number.isInteger(id) || id < 0 || map.has(id)) continue;
      map.set(id, s);
    }
  };
  if (typeof CATALOG === 'object') add(CATALOG?.songs);
  if (typeof DELETED_SONGS_JP === 'object') add(DELETED_SONGS_JP?.songs);
  return map;
}

function validateTeamCourse(raw) {
  const title = teamCleanText(raw?.title ?? '', 40, false);
  if ([...title].length < 2 || [...title].length > 32) {
    throw new AppError('队内课题名称须为 2–32 个字符', 400, 'INVALID_COURSE_TITLE');
  }
  const note = teamCleanText(raw?.note ?? '', 180, true);
  if ([...note].length > 160) {
    throw new AppError('队内课题说明不能超过 160 个字符', 400, 'INVALID_COURSE_NOTE');
  }
  const rawSongs = Array.isArray(raw?.songs) ? raw.songs : [];
  if (rawSongs.length < 1 || rawSongs.length > 3) {
    throw new AppError('队内课题须选择 1–3 首曲目', 400, 'INVALID_COURSE_SONGS');
  }
  const catMap = teamSongCatalogMap();
  const seen = new Set();
  const songs = rawSongs.map(item => {
    const id = Number(item?.id ?? item?.songId);
    const difficulty = Number(item?.difficulty ?? item?.level_index);
    if (!Number.isSafeInteger(id) || id < 0 || id > 99999999) throw new AppError('课题曲目 ID 无效', 400, 'INVALID_COURSE_SONGS');
    if (!Number.isInteger(difficulty) || difficulty < 0 || difficulty > 4) {
      throw new AppError('队内课题难度须为 BASIC–ULTIMA', 400, 'INVALID_COURSE_SONGS');
    }
    const key = id + ':' + difficulty;
    if (seen.has(key)) throw new AppError('队内课题不能重复添加同一张谱面', 400, 'DUPLICATE_COURSE_SONG');
    seen.add(key);
    const cat = catMap.get(id) || null;
    const diffMeta = (cat?.difficulties || []).find(d => Number(d.difficulty) === difficulty) || null;
    const songTitle = teamCleanText(item?.title || cat?.title || ('曲目 #' + id), 120) || ('曲目 #' + id);
    const artist = teamCleanText(item?.artist || cat?.artist || '', 80);
    const level = teamCleanText(item?.level || diffMeta?.level || '', 16);
    const rawConst = item?.constant ?? diffMeta?.level_value ?? diffMeta?.constant;
    const constant = rawConst != null && Number.isFinite(Number(rawConst)) ? Number(Number(rawConst).toFixed(1)) : null;
    return {
      id,
      difficulty,
      diffName: TEAM_COURSE_DIFF_NAMES[difficulty] || 'MASTER',
      title: songTitle,
      artist,
      level,
      constant,
      jacket: '/jacket/' + id + '?v=90'
    };
  });
  return { title, note, songs, updatedAt: Date.now() };
}

function parseTeamCourseJson(rawJson) {
  if (!rawJson) return null;
  try {
    const parsed = JSON.parse(rawJson);
    if (!parsed || !Array.isArray(parsed.songs) || !parsed.songs.length) return null;
    return {
      title: String(parsed.title || '队内课题'),
      note: String(parsed.note || ''),
      songs: parsed.songs.slice(0, 3).map(s => ({
        id: Number(s.id),
        difficulty: Number(s.difficulty),
        diffName: s.diffName || TEAM_COURSE_DIFF_NAMES[Number(s.difficulty)] || 'MASTER',
        title: String(s.title || ('曲目 #' + s.id)),
        artist: String(s.artist || ''),
        level: String(s.level || ''),
        constant: s.constant != null && Number.isFinite(Number(s.constant)) ? Number(s.constant) : null,
        jacket: s.jacket || ('/jacket/' + Number(s.id) + '?v=90')
      })),
      updatedAt: Number(parsed.updatedAt) || 0
    };
  } catch {
    return null;
  }
}

function generateTeamInviteCode(length = 8) {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < length; i++) {
    out += TEAM_INVITE_ALPHABET[bytes[i] % TEAM_INVITE_ALPHABET.length];
  }
  return out;
}

async function ensureTeamsSchema(env) {
  if (!isTeamsEnabled(env)) return;
  const db = requireDB(env);
  if (DEV_TEAMS_READY.has(db)) return;
  const statements = [
    `CREATE TABLE IF NOT EXISTS dev_teams (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      name_lower TEXT NOT NULL UNIQUE,
      tag TEXT NOT NULL,
      tag_lower TEXT NOT NULL UNIQUE,
      bio TEXT NOT NULL DEFAULT '',
      notice TEXT NOT NULL DEFAULT '',
      course_json TEXT NOT NULL DEFAULT '',
      theme_color TEXT NOT NULL DEFAULT '#0ea5e9',
      invite_code TEXT NOT NULL UNIQUE,
      is_public INTEGER NOT NULL DEFAULT 1,
      leader_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      max_members INTEGER NOT NULL DEFAULT 30 CHECK(max_members >= 2 AND max_members <= 100),
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    )`,
    `CREATE INDEX IF NOT EXISTS idx_dev_teams_public_created ON dev_teams(is_public, created_at DESC)`,
    `CREATE TABLE IF NOT EXISTS dev_team_members (
      user_id TEXT PRIMARY KEY NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      team_id TEXT NOT NULL REFERENCES dev_teams(id) ON DELETE CASCADE,
      role TEXT NOT NULL DEFAULT 'member' CHECK(role IN ('leader','member')),
      joined_at INTEGER NOT NULL
    )`,
    `CREATE INDEX IF NOT EXISTS idx_dev_team_members_team ON dev_team_members(team_id, role, joined_at ASC)`,
    `CREATE TABLE IF NOT EXISTS dev_team_activity_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      team_id TEXT NOT NULL REFERENCES dev_teams(id) ON DELETE CASCADE,
      user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      action TEXT NOT NULL,
      day_key TEXT,
      detail_json TEXT NOT NULL DEFAULT '{}',
      created_at INTEGER NOT NULL
    )`,
    `CREATE INDEX IF NOT EXISTS idx_dev_team_logs_team_time ON dev_team_activity_logs(team_id, created_at DESC)`,
    `CREATE INDEX IF NOT EXISTS idx_dev_team_logs_action_time ON dev_team_activity_logs(action, created_at DESC)`,
    `CREATE UNIQUE INDEX IF NOT EXISTS idx_dev_team_daily_checkin ON dev_team_activity_logs(team_id, user_id, day_key) WHERE action='checkin' AND day_key IS NOT NULL`,
    `CREATE TABLE IF NOT EXISTS dev_team_posts (
      id TEXT PRIMARY KEY,
      team_id TEXT NOT NULL REFERENCES dev_teams(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      content TEXT NOT NULL,
      is_pinned INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL
    )`,
    `CREATE INDEX IF NOT EXISTS idx_dev_team_posts_team ON dev_team_posts(team_id, is_pinned DESC, created_at DESC)`
  ];
  await db.batch(statements.map(sql => db.prepare(sql)));
  // Idempotent column evolution for pre-existing dev DBs
  const existingCols = (await db.prepare('PRAGMA table_info(dev_teams)').all()).results || [];
  for (const colDef of [
    "notice TEXT NOT NULL DEFAULT ''",
    "course_json TEXT NOT NULL DEFAULT ''"
  ]) {
    const colName = colDef.split(' ')[0];
    if (existingCols.some(c => c.name === colName)) continue;
    try { await db.prepare('ALTER TABLE dev_teams ADD COLUMN ' + colDef).run(); }
    catch (err) { if (!/duplicate column name/i.test(String(err?.message || ''))) throw err; }
  }
  DEV_TEAMS_READY.add(db);
}

function teamWriteError(err) {
  const msg = String(err?.message || '');
  if (/dev_team_members\.user_id/i.test(msg)) throw new AppError('你已经加入了一个小队，请先退出当前小队', 409, 'ALREADY_IN_TEAM');
  if (/dev_teams\.name_lower/i.test(msg)) throw new AppError('该小队名称已被使用，请换一个名称', 409, 'TEAM_NAME_TAKEN');
  if (/dev_teams\.tag_lower/i.test(msg)) throw new AppError('该小队徽章标签已被使用，请换一个标签', 409, 'TEAM_TAG_TAKEN');
  if (/dev_teams\.invite_code/i.test(msg)) throw new AppError('邀请码冲突，请重试', 409, 'INVITE_CONFLICT');
  if (/idx_dev_team_daily_checkin/i.test(msg)) throw new AppError('今日已完成小队打卡', 409, 'ALREADY_CHECKED_IN');
  throw err;
}

function pickFiniteNumber(...vals) {
  for (const v of vals) {
    if (v === null || v === undefined || v === '') continue;
    const n = Number(v);
    if (Number.isFinite(n)) return n;
  }
  return null;
}

function buildPublicMemberProfile(userRow, bestSource, viewerUserId, includeUserId) {
  let parsedPrefs = {};
  try { parsedPrefs = JSON.parse(userRow?.preferences_json || '{}') || {}; } catch { parsedPrefs = {}; }
  const pref = typeof leaderboardPreferences === 'function'
    ? leaderboardPreferences(parsedPrefs)
    : { mode: 'public', avatarId: 'avatar-blue-whale-reference', boards: {}, hideName: false, hideAvatar: false, hideLevel: false, hideBoard: false, hideTrophy: false };
  const baseMode = pref.mode || 'public';
  const opMode = typeof leaderboardBoardMode === 'function' ? leaderboardBoardMode(pref, 'op') : baseMode;
  const ratingMode = typeof leaderboardBoardMode === 'function' ? leaderboardBoardMode(pref, 'rating') : baseMode;

  const isMe = Boolean(viewerUserId && userRow?.id === viewerUserId);
  const isAnonymous = baseMode === 'anonymous';
  const isOptedOut = baseMode === 'off';
  const hideName = isAnonymous || pref.hideName === true;
  const hideAvatar = isAnonymous || pref.hideAvatar === true;
  const hideLevel = isAnonymous || isOptedOut || pref.hideLevel === true;
  const hideBoard = isOptedOut || pref.hideBoard === true;
  const hideRating = isOptedOut || ratingMode === 'off';
  const hideOp = isOptedOut || opMode === 'off';

  const defaultAvatarId = typeof DEFAULT_AVATAR_ID === 'string' ? DEFAULT_AVATAR_ID : 'avatar-blue-whale-reference';
  const anonChar = (typeof avatarById !== 'undefined' && (avatarById.get(pref.avatarId) || avatarById.get(defaultAvatarId))) || null;
  const anonAvatarId = anonChar?.id || defaultAvatarId;
  const anonName = (anonChar?.name || '大肥鹅') + '【匿名】';
  const anonAvatarUrl = '/theme/' + encodeURIComponent(anonAvatarId) + '?head=1';

  let meta = {}, srcPref = {};
  if (bestSource) {
    try { meta = JSON.parse(bestSource.summary_meta || '{}') || {}; } catch {}
    try { srcPref = JSON.parse(bestSource.preferences || '{}') || {}; } catch {}
  }

  const rawName = srcPref?.displayName || meta?.player?.name || bestSource?.payload_player_name || userRow?.display_name || '玩家';
  const displayName = hideName ? anonName : rawName;

  let realAvatarUrl = '/theme/' + encodeURIComponent(defaultAvatarId) + '?head=1';
  if (bestSource) {
    const charaId = meta?.player?.characterId != null ? Number(meta.player.characterId) : null;
    const srcAvatarId = (srcPref?.avatar && typeof avatarById !== 'undefined' && avatarById.has(srcPref.avatar))
      ? srcPref.avatar
      : (charaId != null && typeof avatarByGameId !== 'undefined' && avatarByGameId.has(charaId) ? avatarByGameId.get(charaId).id : defaultAvatarId);
    realAvatarUrl = bestSource.custom_avatar
      ? ('/api/leaderboard/avatar/' + encodeURIComponent(bestSource.id))
      : ('/theme/' + encodeURIComponent(srcAvatarId) + '?head=1');
  }
  const avatar = hideAvatar ? anonAvatarUrl : realAvatarUrl;

  const cnOp = bestSource ? pickFiniteNumber(meta?.cnOp, bestSource.payload_cn_op) : null;
  const cnOpMax = bestSource ? pickFiniteNumber(meta?.cnOpMax, bestSource.payload_cn_op_max) : null;
  const cnOpPct = bestSource
    ? (cnOp != null && cnOpMax > 0 ? Number(((cnOp / cnOpMax) * 100).toFixed(2)) : pickFiniteNumber(meta?.cnOpPct, bestSource.payload_cn_op_pct))
    : null;
  const cnRating = bestSource ? pickFiniteNumber(meta?.cnRating, meta?.player?.rating, bestSource.payload_cn_rating, bestSource.payload_player_rating) : null;
  const rawLevel = bestSource ? pickFiniteNumber(meta?.player?.level, bestSource.payload_player_level) : null;
  const rawBoard = bestSource
    ? (typeof resolveLeaderboardBoard108 === 'function'
      ? resolveLeaderboardBoard108(meta?.player?.rating_possession, cnOpPct, cnRating, meta?.earnedBoard)
      : 'none')
    : 'none';

  return {
    ...(includeUserId || isMe ? { userId: userRow.id } : {}),
    isMe,
    displayName,
    avatar,
    isAnonymous: hideName,
    statsHidden: isOptedOut,
    board: hideBoard ? 'none' : rawBoard,
    level: hideLevel ? null : (rawLevel != null ? Math.floor(rawLevel) : null),
    rating: hideRating ? null : (cnRating != null ? Number(cnRating.toFixed(2)) : null),
    op: hideOp ? null : (cnOp != null ? Number(cnOp.toFixed(2)) : null),
    opPct: hideOp ? null : (cnOpPct != null ? Number(cnOpPct.toFixed(2)) : null)
  };
}

function normalizeTeamLamp(score, rawLamp) {
  if (Number(score) === 1010000) return 'alljusticecritical';
  const s = String(rawLamp || '').trim().toLowerCase();
  if (s === 'alljusticecritical' || s === 'ajc') return 'alljusticecritical';
  if (s === 'alljustice' || s === 'aj') return 'alljustice';
  if (s === 'fullcombo' || s === 'fc') return 'fullcombo';
  return '';
}

/**
 * 批量加载指定小队集合的成员档案、活跃信号，并通过 TEAM_ACTIVITY_RULES 计算活跃度、实力汇总与明细。
 */
async function hydrateTeamsWithActivity(env, teamRows, viewerUserId = null, options = {}) {
  const { includeMembers = false, returnContext = false, now = Date.now() } = options;
  if (!teamRows.length) return returnContext ? { teams: [], userById: new Map(), bestSourceByUser: new Map() } : [];

  const db = env.DB;
  const teamIds = teamRows.map(t => t.id);
  const teamIdsJson = JSON.stringify(teamIds);
  const memberRes = await db.prepare(
    `SELECT team_id, user_id, role, joined_at
     FROM dev_team_members
     WHERE team_id IN (SELECT value FROM json_each(?))
     ORDER BY CASE role WHEN 'leader' THEN 0 ELSE 1 END, joined_at ASC`
  ).bind(teamIdsJson).all();
  const memberRows = memberRes.results || [];

  const userIdsSet = new Set();
  for (const t of teamRows) if (t.leader_user_id) userIdsSet.add(t.leader_user_id);
  for (const m of memberRows) if (m.user_id) userIdsSet.add(m.user_id);
  const userIds = [...userIdsSet];
  const userIdsJson = JSON.stringify(userIds);

  const windowStart = now - TEAM_ACTIVITY_RULES.windowMs;
  const empty = { results: [] };

  const [usersRes, sourcesRes, snapRes, challengeRes, dailyRes, checkinRes] = userIds.length
    ? await Promise.all([
        db.prepare(
          `SELECT id, display_name, active_source_id, preferences_json, last_visit_at
           FROM users
           WHERE id IN (SELECT value FROM json_each(?))`
        ).bind(userIdsJson).all(),
        db.prepare(
          `SELECT id, user_id, provider, mode, summary_meta, synced_at,
             json_object('avatar', json_extract(preferences,'$.avatar'),
               'displayName', json_extract(preferences,'$.displayName'),
               'quickSyncPriority', json_extract(preferences,'$.quickSyncPriority')) AS preferences,
             CASE WHEN json_extract(preferences,'$.avatarData') LIKE 'data:image/%;base64,%' THEN 1 ELSE 0 END AS custom_avatar,
             CASE WHEN json_extract(summary_meta,'$.cnOp') IS NULL THEN json_extract(payload,'$.meta.cnOp') END AS payload_cn_op,
             CASE WHEN json_extract(summary_meta,'$.cnOpMax') IS NULL THEN json_extract(payload,'$.meta.cnOpMax') END AS payload_cn_op_max,
             CASE WHEN json_extract(summary_meta,'$.cnOpPct') IS NULL THEN json_extract(payload,'$.meta.cnOpPct') END AS payload_cn_op_pct,
             CASE WHEN json_extract(summary_meta,'$.cnRating') IS NULL THEN json_extract(payload,'$.meta.cnRating') END AS payload_cn_rating,
             json_extract(payload,'$.player.rating') AS payload_player_rating,
             json_extract(payload,'$.player.level') AS payload_player_level,
             json_extract(payload,'$.player.name') AS payload_player_name
           FROM sources
           WHERE provider != 'manual' AND user_id IN (SELECT value FROM json_each(?))`
        ).bind(userIdsJson).all().catch(() => empty),
        db.prepare(
          `SELECT s.user_id, COUNT(*) AS n
           FROM source_snapshots ss
           JOIN sources s ON s.id = ss.source_id
           WHERE s.user_id IN (SELECT value FROM json_each(?)) AND ss.recorded_at >= ?
           GROUP BY s.user_id`
        ).bind(userIdsJson, windowStart).all().catch(() => empty),
        db.prepare(
          `SELECT user_id, COUNT(*) AS n
           FROM dev_challenge_tier_grants
           WHERE user_id IN (SELECT value FROM json_each(?)) AND granted_at >= ?
           GROUP BY user_id`
        ).bind(userIdsJson, windowStart).all().catch(() => empty),
        db.prepare(
          `SELECT user_id, COUNT(*) AS n
           FROM dev_currency_ledger
           WHERE user_id IN (SELECT value FROM json_each(?))
             AND reason IN ('daily_sync', 'daily_chartle')
             AND created_at >= ?
           GROUP BY user_id`
        ).bind(userIdsJson, windowStart).all().catch(() => empty),
        db.prepare(
          `SELECT team_id, user_id, COUNT(*) AS n
           FROM dev_team_activity_logs
           WHERE team_id IN (SELECT value FROM json_each(?))
             AND action = 'checkin'
             AND created_at >= ?
           GROUP BY team_id, user_id`
        ).bind(teamIdsJson, windowStart).all().catch(() => empty)
      ])
    : [empty, empty, empty, empty, empty, empty];

  const userById = new Map((usersRes.results || []).map(u => [u.id, u]));
  const sourcesByUser = new Map();
  for (const s of (sourcesRes.results || [])) {
    if (!sourcesByUser.has(s.user_id)) sourcesByUser.set(s.user_id, []);
    sourcesByUser.get(s.user_id).push(s);
  }
  const bestSourceByUser = new Map();
  const recentSourceSyncedByUser = new Map();
  for (const [uid, list] of sourcesByUser.entries()) {
    const u = userById.get(uid);
    list.sort((a, b) => {
      const aAct = a.id === u?.active_source_id ? -1 : 0;
      const bAct = b.id === u?.active_source_id ? -1 : 0;
      if (aAct !== bAct) return aAct - bAct;
      return (Number(b.synced_at) || 0) - (Number(a.synced_at) || 0);
    });
    bestSourceByUser.set(uid, list[0]);
    recentSourceSyncedByUser.set(uid, list.some(s => Number(s.synced_at) >= windowStart));
  }

  const snapCountByUser = new Map((snapRes.results || []).map(r => [r.user_id, Number(r.n) || 0]));
  const challengeCountByUser = new Map((challengeRes.results || []).map(r => [r.user_id, Number(r.n) || 0]));
  const dailyCountByUser = new Map((dailyRes.results || []).map(r => [r.user_id, Number(r.n) || 0]));
  const checkinCountByTeamUser = new Map((checkinRes.results || []).map(r => [r.team_id + ':' + r.user_id, Number(r.n) || 0]));

  const membersByTeam = new Map();
  for (const m of memberRows) {
    if (!membersByTeam.has(m.team_id)) membersByTeam.set(m.team_id, []);
    membersByTeam.get(m.team_id).push(m);
  }

  const teams = teamRows.map(team => {
    const tMembers = membersByTeam.get(team.id) || [];
    const viewerMember = viewerUserId ? tMembers.find(m => m.user_id === viewerUserId) : null;
    const viewerRole = viewerMember ? viewerMember.role : null;

    const signals = tMembers.map(m => {
      const u = userById.get(m.user_id);
      return {
        userId: m.user_id,
        recentVisit: Number(u?.last_visit_at || 0) >= windowStart,
        recentSourceSynced: Boolean(recentSourceSyncedByUser.get(m.user_id)),
        recentSyncCount: snapCountByUser.get(m.user_id) || 0,
        recentChallengeTiers: challengeCountByUser.get(m.user_id) || 0,
        recentDailyActivities: dailyCountByUser.get(m.user_id) || 0,
        recentCheckins: checkinCountByTeamUser.get(team.id + ':' + m.user_id) || 0
      };
    });

    const activity = computeTeamActivityScore(signals, TEAM_ACTIVITY_RULES);
    const leaderUser = userById.get(team.leader_user_id);
    const leaderProfile = leaderUser
      ? buildPublicMemberProfile(leaderUser, bestSourceByUser.get(leaderUser.id) || null, viewerUserId, false)
      : { displayName: '队长', avatar: '/theme/avatar-blue-whale-reference?head=1', isAnonymous: false };

    const includeIds = viewerRole === 'leader';
    let ratingSum = 0, ratedCount = 0, topRating = null;
    const hydratedMembers = tMembers.map(m => {
      const u = userById.get(m.user_id);
      const profile = u
        ? buildPublicMemberProfile(u, bestSourceByUser.get(m.user_id) || null, viewerUserId, includeIds)
        : { ...(includeIds ? { userId: m.user_id } : {}), isMe: false, displayName: '玩家', avatar: '/theme/avatar-blue-whale-reference?head=1', isAnonymous: false, statsHidden: true, board: 'none', level: null, rating: null, op: null, opPct: null };
      if (profile.rating != null && Number.isFinite(profile.rating)) {
        ratingSum += profile.rating;
        ratedCount++;
        if (topRating == null || profile.rating > topRating) topRating = profile.rating;
      }
      const contrib = activity.memberContributions[m.user_id] || { score: 0, isActive: false, breakdown: {} };
      return {
        ...profile,
        _internalUid: m.user_id,
        role: m.role,
        joinedAt: Number(m.joined_at) || 0,
        lastVisitAt: u?.last_visit_at ? Number(u.last_visit_at) : null,
        activityScore: contrib.score,
        isActive: contrib.isActive,
        activityDetail: {
          syncCount: contrib.breakdown?.syncCount || 0,
          challengeCount: contrib.breakdown?.challengeCount || 0,
          dailyCount: contrib.breakdown?.dailyCount || 0,
          checkinCount: contrib.breakdown?.checkinCount || 0
        }
      };
    }).sort((a, b) => {
      if (a.role !== b.role) return a.role === 'leader' ? -1 : 1;
      return (b.activityScore - a.activityScore) || (a.joinedAt - b.joinedAt);
    });

    const parsedCourse = parseTeamCourseJson(team.course_json);
    const out = {
      id: team.id,
      name: team.name,
      tag: team.tag,
      bio: team.bio || '',
      notice: viewerRole ? (team.notice || '') : '',
      themeColor: team.theme_color || TEAM_THEME_COLORS[0],
      isPublic: Boolean(team.is_public),
      maxMembers: Number(team.max_members) || TEAM_DEFAULT_MAX_MEMBERS,
      memberCount: tMembers.length,
      activeMemberCount: activity.activeMemberCount,
      activityScore: activity.totalScore,
      cohesionBonus: activity.cohesionBonus,
      activityBreakdown: activity.breakdown,
      avgRating: ratedCount > 0 ? Number((ratingSum / ratedCount).toFixed(2)) : null,
      topRating: topRating != null ? Number(topRating.toFixed(2)) : null,
      ratedMemberCount: ratedCount,
      hasCourse: Boolean(parsedCourse),
      courseTitle: parsedCourse?.title || '',
      leader: {
        name: leaderProfile.displayName,
        avatar: leaderProfile.avatar,
        isAnonymous: leaderProfile.isAnonymous
      },
      viewerRole,
      isMyTeam: Boolean(viewerRole),
      ...(viewerRole === 'leader' ? { inviteCode: team.invite_code } : {}),
      createdAt: Number(team.created_at) || 0,
      updatedAt: Number(team.updated_at) || 0
    };

    if (includeMembers) {
      out.members = hydratedMembers.map(({ _internalUid, ...pub }) => pub);
      out._memberUidList = hydratedMembers.map(m => ({ uid: m._internalUid, member: m }));
      out.course = parsedCourse;
    }

    return out;
  });

  return returnContext ? { teams, userById, bestSourceByUser } : teams;
}

async function computeTeamCourseBoard(env, course, memberEntries, bestSourceByUser) {
  if (!course || !Array.isArray(course.songs) || !course.songs.length || !memberEntries.length) return [];
  const sourceIds = [];
  const sourceIdByUser = new Map();
  for (const { uid, member } of memberEntries) {
    if (member.statsHidden) continue;
    const src = bestSourceByUser.get(uid);
    if (src?.id) {
      sourceIds.push(src.id);
      sourceIdByUser.set(uid, src.id);
    }
  }
  const scoresBySource = new Map();
  if (sourceIds.length) {
    const res = await env.DB.prepare(
      `SELECT id, json_extract(payload, '$.scores') AS scores_json
       FROM sources
       WHERE id IN (SELECT value FROM json_each(?))`
    ).bind(JSON.stringify(sourceIds)).all().catch(() => ({ results: [] }));
    for (const row of (res.results || [])) {
      try {
        const arr = JSON.parse(row.scores_json || '[]');
        if (Array.isArray(arr)) {
          const map = new Map();
          for (const sc of arr) {
            const sid = Number(sc?.id ?? sc?.song_id);
            const diff = Number(sc?.level_index ?? sc?.difficulty);
            const val = Number(sc?.score);
            if (!Number.isInteger(sid) || !Number.isInteger(diff) || !Number.isFinite(val)) continue;
            const k = sid + ':' + diff;
            const prev = map.get(k);
            if (!prev || val > prev.score) {
              map.set(k, { score: Math.round(val), lamp: normalizeTeamLamp(val, sc?.full_combo ?? sc?.lamp) });
            }
          }
          scoresBySource.set(row.id, map);
        }
      } catch {}
    }
  }

  const totalSongs = course.songs.length;
  const rows = memberEntries.map(({ uid, member }) => {
    if (member.statsHidden) {
      return {
        isMe: member.isMe,
        displayName: member.displayName,
        avatar: member.avatar,
        role: member.role,
        board: member.board,
        statsHidden: true,
        songs: course.songs.map(() => ({ score: null, lamp: '' })),
        playedCount: 0,
        complete: false,
        totalScore: null
      };
    }
    const srcId = sourceIdByUser.get(uid);
    const scoreMap = srcId ? scoresBySource.get(srcId) : null;
    let total = 0, played = 0;
    const songScores = course.songs.map(s => {
      const hit = scoreMap?.get(s.id + ':' + s.difficulty) || null;
      if (hit) {
        total += hit.score;
        played++;
        return { score: hit.score, lamp: hit.lamp };
      }
      return { score: null, lamp: '' };
    });
    return {
      isMe: member.isMe,
      displayName: member.displayName,
      avatar: member.avatar,
      role: member.role,
      board: member.board,
      statsHidden: false,
      songs: songScores,
      playedCount: played,
      complete: played === totalSongs,
      totalScore: played > 0 ? total : null
    };
  });

  rows.sort((a, b) => {
    if (a.complete !== b.complete) return a.complete ? -1 : 1;
    if (a.playedCount !== b.playedCount) return b.playedCount - a.playedCount;
    const sa = a.totalScore ?? -1;
    const sb = b.totalScore ?? -1;
    if (sa !== sb) return sb - sa;
    return a.displayName.localeCompare(b.displayName);
  });

  let rank = 0;
  return rows.map((row, idx) => {
    if (row.totalScore != null) {
      const prev = idx > 0 ? rows[idx - 1] : null;
      if (!prev || prev.complete !== row.complete || prev.playedCount !== row.playedCount || prev.totalScore !== row.totalScore) {
        rank = idx + 1;
      }
      return { ...row, rank };
    }
    return { ...row, rank: null };
  });
}

async function fetchTeamPosts(env, teamId, viewerUserId, viewerRole, userById = null, bestSourceByUser = null) {
  const rows = (await env.DB.prepare(
    `SELECT id, team_id, user_id, content, is_pinned, created_at
     FROM dev_team_posts
     WHERE team_id = ?
     ORDER BY is_pinned DESC, created_at DESC
     LIMIT 30`
  ).bind(teamId).all().catch(() => ({ results: [] }))).results || [];
  if (!rows.length) return [];

  const uMap = userById || new Map();
  const sMap = bestSourceByUser || new Map();
  const missingIds = [...new Set(rows.map(r => r.user_id).filter(id => id && !uMap.has(id)))];
  if (missingIds.length) {
    const uRes = await env.DB.prepare(
      `SELECT id, display_name, active_source_id, preferences_json, last_visit_at
       FROM users WHERE id IN (SELECT value FROM json_each(?))`
    ).bind(JSON.stringify(missingIds)).all().catch(() => ({ results: [] }));
    for (const u of (uRes.results || [])) uMap.set(u.id, u);
  }
  const roleRes = await env.DB.prepare(
    `SELECT user_id, role FROM dev_team_members WHERE team_id = ?`
  ).bind(teamId).all().catch(() => ({ results: [] }));
  const roleMap = new Map((roleRes.results || []).map(r => [r.user_id, r.role]));

  return rows.map(p => {
    const u = uMap.get(p.user_id);
    const prof = u
      ? buildPublicMemberProfile(u, sMap.get(p.user_id) || null, viewerUserId, false)
      : { displayName: '队员', avatar: '/theme/avatar-blue-whale-reference?head=1', isMe: false };
    const isAuthor = Boolean(viewerUserId && p.user_id === viewerUserId);
    return {
      id: p.id,
      content: p.content,
      isPinned: Boolean(p.is_pinned),
      createdAt: Number(p.created_at) || 0,
      authorName: prof.displayName,
      authorAvatar: prof.avatar,
      authorRole: roleMap.get(p.user_id) || 'member',
      isMine: isAuthor,
      canDelete: isAuthor || viewerRole === 'leader',
      canPin: viewerRole === 'leader'
    };
  });
}

async function getTeamDetailPayload(env, teamId, viewerUserId = null) {
  const db = env.DB;
  const allTeamsRes = await db.prepare('SELECT * FROM dev_teams ORDER BY created_at ASC').all();
  const allRows = allTeamsRes.results || [];
  const target = allRows.find(r => r.id === teamId);
  if (!target) throw new AppError('该小队不存在或已解散', 404, 'TEAM_NOT_FOUND');

  const hydratedAll = await hydrateTeamsWithActivity(env, allRows, viewerUserId, { includeMembers: false });
  const rankedAll = rankTeamsByActivity(hydratedAll);
  const rankEntry = rankedAll.find(t => t.id === teamId);

  const { teams: [detailed], userById, bestSourceByUser } = await hydrateTeamsWithActivity(env, [target], viewerUserId, { includeMembers: true, returnContext: true });
  const memberEntries = detailed._memberUidList || [];
  delete detailed._memberUidList;

  const [logsRes, courseBoard, posts] = await Promise.all([
    db.prepare(
      `SELECT id, user_id, action, created_at, detail_json
       FROM dev_team_activity_logs
       WHERE team_id = ?
       ORDER BY created_at DESC, id DESC
       LIMIT 16`
    ).bind(teamId).all().catch(() => ({ results: [] })),
    detailed.course ? computeTeamCourseBoard(env, detailed.course, memberEntries, bestSourceByUser) : Promise.resolve([]),
    detailed.viewerRole ? fetchTeamPosts(env, teamId, viewerUserId, detailed.viewerRole, userById, bestSourceByUser) : Promise.resolve([])
  ]);

  const today = teamDayKey();
  let checkedInToday = false;
  if (viewerUserId && detailed.viewerRole) {
    const ck = await db.prepare(
      `SELECT 1 FROM dev_team_activity_logs WHERE team_id = ? AND user_id = ? AND action = 'checkin' AND day_key = ? LIMIT 1`
    ).bind(teamId, viewerUserId, today).first().catch(() => null);
    checkedInToday = Boolean(ck);
  }

  const logRows = logsRes.results || [];
  const missingActorIds = [...new Set(logRows.map(l => l.user_id).filter(id => id && !userById.has(id)))];
  if (missingActorIds.length) {
    const extraUsers = await db.prepare(
      `SELECT id, display_name, active_source_id, preferences_json, last_visit_at
       FROM users WHERE id IN (SELECT value FROM json_each(?))`
    ).bind(JSON.stringify(missingActorIds)).all().catch(() => ({ results: [] }));
    for (const u of (extraUsers.results || [])) userById.set(u.id, u);
  }

  const recentLogs = logRows.map(l => {
    const u = l.user_id ? userById.get(l.user_id) : null;
    const actor = u ? buildPublicMemberProfile(u, bestSourceByUser.get(u.id) || null, viewerUserId, false) : null;
    let detail = {};
    try { detail = JSON.parse(l.detail_json || '{}') || {}; } catch {}
    return {
      id: l.id,
      action: l.action,
      actorName: actor?.displayName || '成员',
      actorAvatar: actor?.avatar || '/theme/avatar-blue-whale-reference?head=1',
      detail,
      createdAt: Number(l.created_at) || 0
    };
  });

  const emblem = rankEntry?.emblem || resolveTeamEmblemTier(rankEntry?.rank ?? null, detailed.activityScore, rankedAll.length);
  return {
    ...detailed,
    rank: rankEntry?.rank ?? null,
    tied: Boolean(rankEntry?.tied),
    totalTeams: rankedAll.length,
    emblem,
    checkedInToday,
    courseBoard,
    posts,
    recentLogs
  };
}

/**
 * 轻量获取当前登录用户的所属小队摘要，供 /api/session 首屏渲染 CHUNITHM-NET 同款主名片 Team 横幅。
 */
export async function getUserDevTeamSummary(userId, env) {
  if (!userId || !isTeamsEnabled(env)) return null;
  await ensureTeamsSchema(env);
  const membership = await env.DB.prepare(
    'SELECT team_id, role FROM dev_team_members WHERE user_id = ?'
  ).bind(userId).first().catch(() => null);
  if (!membership) return null;

  const allTeamsRes = await env.DB.prepare('SELECT * FROM dev_teams ORDER BY created_at ASC').all().catch(() => ({ results: [] }));
  const allRows = allTeamsRes.results || [];
  if (!allRows.some(r => r.id === membership.team_id)) return null;

  const hydratedAll = await hydrateTeamsWithActivity(env, allRows, userId, { includeMembers: false });
  const rankedAll = rankTeamsByActivity(hydratedAll);
  const mine = rankedAll.find(t => t.id === membership.team_id);
  if (!mine) return null;

  const ck = await env.DB.prepare(
    `SELECT 1 FROM dev_team_activity_logs WHERE team_id = ? AND user_id = ? AND action = 'checkin' AND day_key = ? LIMIT 1`
  ).bind(mine.id, userId, teamDayKey()).first().catch(() => null);

  return {
    id: mine.id,
    name: mine.name,
    tag: mine.tag,
    themeColor: mine.themeColor,
    role: membership.role,
    rank: mine.rank,
    totalTeams: rankedAll.length,
    activityScore: mine.activityScore,
    memberCount: mine.memberCount,
    maxMembers: mine.maxMembers,
    activeMemberCount: mine.activeMemberCount,
    checkedInToday: Boolean(ck),
    hasCourse: mine.hasCourse,
    courseTitle: mine.courseTitle,
    emblem: mine.emblem
  };
}

async function requireTeamLeader(env, teamId, userId) {
  const row = await env.DB.prepare(
    `SELECT t.*, m.role AS member_role
     FROM dev_teams t
     LEFT JOIN dev_team_members m ON m.team_id = t.id AND m.user_id = ?
     WHERE t.id = ?`
  ).bind(userId, teamId).first();
  if (!row) throw new AppError('该小队不存在或已解散', 404, 'TEAM_NOT_FOUND');
  if (row.leader_user_id !== userId || row.member_role !== 'leader') {
    throw new AppError('仅小队队长可执行此操作', 403, 'NOT_LEADER');
  }
  return row;
}

async function requireTeamMember(env, teamId, userId) {
  const row = await env.DB.prepare(
    `SELECT t.id, m.role AS member_role
     FROM dev_teams t
     LEFT JOIN dev_team_members m ON m.team_id = t.id AND m.user_id = ?
     WHERE t.id = ?`
  ).bind(userId, teamId).first();
  if (!row) throw new AppError('该小队不存在或已解散', 404, 'TEAM_NOT_FOUND');
  if (!row.member_role) throw new AppError('仅本小队成员可访问队内留言板', 403, 'NOT_TEAM_MEMBER');
  return row;
}

async function teamsAPI(request, env, url) {
  const path = url.pathname;
  const method = request.method;
  if (path !== '/api/teams' && !path.startsWith('/api/teams/')) return null;
  if (!isTeamsEnabled(env)) return json({ error: '接口不存在', status: 404, code: 'NOT_FOUND' }, 404);

  requireDB(env);
  await ensureTeamsSchema(env);
  const rulesSummary = summarizeTeamActivityRules(TEAM_ACTIVITY_RULES);

  // GET /api/teams/leaderboard — Team Activity Leaderboard
  if (path === '/api/teams/leaderboard' && method === 'GET') {
    const viewer = await session(request, env, false).catch(() => null);
    const rawLimit = Number(url.searchParams.get('limit') || 50);
    const limit = Number.isInteger(rawLimit) && rawLimit >= 1 ? Math.min(rawLimit, 100) : 50;
    const rowsRes = await env.DB.prepare('SELECT * FROM dev_teams ORDER BY created_at ASC').all();
    const hydrated = await hydrateTeamsWithActivity(env, rowsRes.results || [], viewer?.id || null, { includeMembers: false });
    const ranked = rankTeamsByActivity(hydrated);
    const myTeam = viewer ? (ranked.find(t => t.isMyTeam) || null) : null;
    return json({
      ok: true,
      rules: rulesSummary,
      totalTeams: ranked.length,
      rows: ranked.slice(0, limit),
      myTeam,
      loggedIn: Boolean(viewer?.id)
    }, 200, { 'Cache-Control': 'no-store' });
  }

  // GET /api/teams — Directory (supports ?scope=public|all & ?q=keyword)
  if (path === '/api/teams' && method === 'GET') {
    const viewer = await session(request, env, false).catch(() => null);
    const scope = String(url.searchParams.get('scope') || 'all').trim().toLowerCase();
    const q = teamCleanText(url.searchParams.get('q') || '', 32).toLowerCase();
    const sql = scope === 'public'
      ? 'SELECT * FROM dev_teams WHERE is_public = 1 ORDER BY created_at DESC'
      : 'SELECT * FROM dev_teams ORDER BY created_at DESC';
    const rowsRes = await env.DB.prepare(sql).all();
    let list = await hydrateTeamsWithActivity(env, rowsRes.results || [], viewer?.id || null, { includeMembers: false });
    const rankedAll = rankTeamsByActivity(list);
    const filtered = q
      ? rankedAll.filter(t => t.name.toLowerCase().includes(q) || t.tag.toLowerCase().includes(q) || (t.bio || '').toLowerCase().includes(q))
      : rankedAll;
    const myMembership = viewer
      ? await env.DB.prepare('SELECT team_id, role FROM dev_team_members WHERE user_id = ?').bind(viewer.id).first()
      : null;
    return json({
      ok: true,
      teams: filtered,
      myTeamId: myMembership?.team_id || null,
      myRole: myMembership?.role || null,
      rules: rulesSummary,
      loggedIn: Boolean(viewer?.id)
    }, 200, { 'Cache-Control': 'no-store' });
  }

  // GET /api/teams/me — Current user's team
  if (path === '/api/teams/me' && method === 'GET') {
    const user = await session(request, env);
    const membership = await env.DB.prepare('SELECT team_id, role, joined_at FROM dev_team_members WHERE user_id = ?').bind(user.id).first();
    if (!membership) {
      return json({ ok: true, team: null, membership: null, checkedInToday: false, rules: rulesSummary }, 200, { 'Cache-Control': 'no-store' });
    }
    const team = await getTeamDetailPayload(env, membership.team_id, user.id);
    return json({
      ok: true,
      team,
      membership: { teamId: membership.team_id, role: membership.role, joinedAt: Number(membership.joined_at) || 0 },
      checkedInToday: Boolean(team.checkedInToday),
      rules: rulesSummary
    }, 200, { 'Cache-Control': 'no-store' });
  }

  // POST /api/teams — Create a new team (creator becomes leader)
  if (path === '/api/teams' && method === 'POST') {
    const user = await session(request, env);
    if (typeof wishRate === 'function') await wishRate(request, env, 'team_create', user.id, 10);
    const existing = await env.DB.prepare('SELECT team_id FROM dev_team_members WHERE user_id = ?').bind(user.id).first();
    if (existing) throw new AppError('你已经加入了一个小队，请先退出当前小队', 409, 'ALREADY_IN_TEAM');

    const b = await body(request, 8192);
    const name = validateTeamName(b.name);
    const tag = validateTeamTag(b.tag);
    const bio = validateTeamBio(b.bio);
    const notice = validateTeamNotice(b.notice);
    const themeColor = validateTeamColor(b.themeColor);
    const isPublic = b.isPublic === undefined ? true : Boolean(b.isPublic);
    const maxMembers = validateTeamMaxMembers(b.maxMembers, 1);
    const now = Date.now();
    const id = 'team_' + crypto.randomUUID().replace(/-/g, '').slice(0, 16);

    let created = false;
    let inviteCode = '';
    for (let attempt = 0; attempt < 5; attempt++) {
      inviteCode = generateTeamInviteCode(8);
      try {
        await env.DB.batch([
          env.DB.prepare(
            `INSERT INTO dev_teams(id, name, name_lower, tag, tag_lower, bio, notice, course_json, theme_color, invite_code, is_public, leader_user_id, max_members, created_at, updated_at)
             VALUES(?, ?, ?, ?, ?, ?, ?, '', ?, ?, ?, ?, ?, ?, ?)`
          ).bind(id, name, name.toLowerCase(), tag, tag.toLowerCase(), bio, notice, themeColor, inviteCode, isPublic ? 1 : 0, user.id, maxMembers, now, now),
          env.DB.prepare(
            `INSERT INTO dev_team_members(user_id, team_id, role, joined_at) VALUES(?, ?, 'leader', ?)`
          ).bind(user.id, id, now),
          env.DB.prepare(
            `INSERT INTO dev_team_activity_logs(team_id, user_id, action, detail_json, created_at) VALUES(?, ?, 'team_create', '{}', ?)`
          ).bind(id, user.id, now)
        ]);
        created = true;
        break;
      } catch (err) {
        if (/dev_teams\.invite_code/i.test(String(err?.message || '')) && attempt < 4) continue;
        teamWriteError(err);
      }
    }
    if (!created) throw new AppError('创建小队失败，请稍后重试', 500);
    const team = await getTeamDetailPayload(env, id, user.id);
    return json({ ok: true, team }, 201);
  }

  // POST /api/teams/join — Join by inviteCode OR public teamId
  if (path === '/api/teams/join' && method === 'POST') {
    const user = await session(request, env);
    if (typeof wishRate === 'function') await wishRate(request, env, 'team_join', user.id, 20);
    const existing = await env.DB.prepare('SELECT team_id FROM dev_team_members WHERE user_id = ?').bind(user.id).first();
    if (existing) throw new AppError('你已经加入了一个小队，每人最多属于 1 个小队', 409, 'ALREADY_IN_TEAM');

    const b = await body(request, 4096);
    const rawCode = teamCleanText(b.inviteCode || '', 24).toUpperCase().replace(/[^A-Z0-9]/g, '');
    const rawTeamId = teamCleanText(b.teamId || '', 64);

    let target = null;
    if (rawCode) {
      if (rawCode.length < 4 || rawCode.length > 16) throw new AppError('邀请码格式无效', 400, 'INVALID_INVITE_CODE');
      target = await env.DB.prepare('SELECT * FROM dev_teams WHERE invite_code = ?').bind(rawCode).first();
      if (!target) throw new AppError('邀请码无效或已失效', 404, 'INVITE_NOT_FOUND');
    } else if (rawTeamId) {
      target = await env.DB.prepare('SELECT * FROM dev_teams WHERE id = ?').bind(rawTeamId).first();
      if (!target) throw new AppError('该小队不存在或已解散', 404, 'TEAM_NOT_FOUND');
      if (!target.is_public) throw new AppError('该小队为仅邀请加入，请输入有效邀请码', 403, 'INVITE_ONLY');
    } else {
      throw new AppError('请提供邀请码或选择公开小队', 400, 'JOIN_TARGET_REQUIRED');
    }

    const now = Date.now();
    const joinRes = await env.DB.prepare(
      `INSERT INTO dev_team_members(user_id, team_id, role, joined_at)
       SELECT ?, t.id, 'member', ?
       FROM dev_teams t
       WHERE t.id = ?
         AND (SELECT COUNT(*) FROM dev_team_members WHERE team_id = t.id) < t.max_members`
    ).bind(user.id, now, target.id).run().catch(teamWriteError);

    if (!joinRes.meta.changes) {
      const stillThere = await env.DB.prepare('SELECT id FROM dev_teams WHERE id = ?').bind(target.id).first();
      if (!stillThere) throw new AppError('该小队不存在或已解散', 404, 'TEAM_NOT_FOUND');
      throw new AppError('该小队成员已满', 409, 'TEAM_FULL');
    }

    await env.DB.prepare(
      `INSERT INTO dev_team_activity_logs(team_id, user_id, action, detail_json, created_at) VALUES(?, ?, 'member_join', ?, ?)`
    ).bind(target.id, user.id, JSON.stringify({ via: rawCode ? 'invite' : 'public' }), now).run();

    const team = await getTeamDetailPayload(env, target.id, user.id);
    return json({ ok: true, team });
  }

  // POST /api/teams/leave — Leave current team
  if (path === '/api/teams/leave' && method === 'POST') {
    const user = await session(request, env);
    if (typeof wishRate === 'function') await wishRate(request, env, 'team_leave', user.id, 20);
    const membership = await env.DB.prepare('SELECT team_id, role FROM dev_team_members WHERE user_id = ?').bind(user.id).first();
    if (!membership) throw new AppError('你当前尚未加入任何小队', 404, 'NOT_IN_TEAM');

    const now = Date.now();
    if (membership.role === 'leader') {
      const cnt = await env.DB.prepare('SELECT COUNT(*) AS n FROM dev_team_members WHERE team_id = ?').bind(membership.team_id).first();
      if (Number(cnt?.n || 0) > 1) {
        throw new AppError('队长退出前请先转让队长给其他成员，或直接解散小队', 409, 'LEADER_MUST_TRANSFER');
      }
      await env.DB.batch([
        env.DB.prepare('DELETE FROM dev_team_posts WHERE team_id = ?').bind(membership.team_id),
        env.DB.prepare('DELETE FROM dev_team_activity_logs WHERE team_id = ?').bind(membership.team_id),
        env.DB.prepare('DELETE FROM dev_team_members WHERE team_id = ?').bind(membership.team_id),
        env.DB.prepare('DELETE FROM dev_teams WHERE id = ? AND leader_user_id = ?').bind(membership.team_id, user.id)
      ]);
      return json({ ok: true, left: true, disbanded: true, teamId: membership.team_id });
    }

    await env.DB.batch([
      env.DB.prepare("DELETE FROM dev_team_members WHERE user_id = ? AND team_id = ? AND role = 'member'").bind(user.id, membership.team_id),
      env.DB.prepare(
        `INSERT INTO dev_team_activity_logs(team_id, user_id, action, detail_json, created_at) VALUES(?, ?, 'member_leave', '{}', ?)`
      ).bind(membership.team_id, user.id, now)
    ]);
    return json({ ok: true, left: true, disbanded: false, teamId: membership.team_id });
  }

  // POST /api/teams/checkin — Daily team check-in (1 per UTC+8 day per member)
  if (path === '/api/teams/checkin' && method === 'POST') {
    const user = await session(request, env);
    if (typeof wishRate === 'function') await wishRate(request, env, 'team_checkin', user.id, 20);
    const membership = await env.DB.prepare('SELECT team_id FROM dev_team_members WHERE user_id = ?').bind(user.id).first();
    if (!membership) throw new AppError('请先加入小队后再打卡', 404, 'NOT_IN_TEAM');

    const now = Date.now();
    const dayKey = teamDayKey(now);
    const res = await env.DB.prepare(
      `INSERT OR IGNORE INTO dev_team_activity_logs(team_id, user_id, action, day_key, detail_json, created_at)
       VALUES(?, ?, 'checkin', ?, '{}', ?)`
    ).bind(membership.team_id, user.id, dayKey, now).run();
    const alreadyCheckedIn = !res.meta.changes;
    const team = await getTeamDetailPayload(env, membership.team_id, user.id);
    return json({ ok: true, alreadyCheckedIn, dayKey, team });
  }

  // PUT / DELETE /api/teams/:id/course — Leader manages Team Original Course (1–3 charts)
  const courseMatch = /^\/api\/teams\/([a-zA-Z0-9_-]{4,64})\/course$/.exec(path);
  if (courseMatch) {
    const teamId = courseMatch[1];
    if (method === 'PUT') {
      const user = await session(request, env);
      if (typeof wishRate === 'function') await wishRate(request, env, 'team_course', user.id, 20);
      await requireTeamLeader(env, teamId, user.id);
      const b = await body(request, 8192);
      const course = validateTeamCourse(b);
      const now = Date.now();
      await env.DB.batch([
        env.DB.prepare('UPDATE dev_teams SET course_json = ?, updated_at = ? WHERE id = ? AND leader_user_id = ?')
          .bind(JSON.stringify(course), now, teamId, user.id),
        env.DB.prepare(
          `INSERT INTO dev_team_activity_logs(team_id, user_id, action, detail_json, created_at) VALUES(?, ?, 'course_update', ?, ?)`
        ).bind(teamId, user.id, JSON.stringify({ title: course.title, songCount: course.songs.length }), now)
      ]);
      const team = await getTeamDetailPayload(env, teamId, user.id);
      return json({ ok: true, team });
    }
    if (method === 'DELETE') {
      const user = await session(request, env);
      if (typeof wishRate === 'function') await wishRate(request, env, 'team_course', user.id, 20);
      await requireTeamLeader(env, teamId, user.id);
      const now = Date.now();
      await env.DB.batch([
        env.DB.prepare("UPDATE dev_teams SET course_json = '', updated_at = ? WHERE id = ? AND leader_user_id = ?")
          .bind(now, teamId, user.id),
        env.DB.prepare(
          `INSERT INTO dev_team_activity_logs(team_id, user_id, action, detail_json, created_at) VALUES(?, ?, 'course_clear', '{}', ?)`
        ).bind(teamId, user.id, now)
      ]);
      const team = await getTeamDetailPayload(env, teamId, user.id);
      return json({ ok: true, team });
    }
    return json({ error: '方法不支持' }, 405);
  }

  // GET / POST /api/teams/:id/posts — Team Bulletin Board (members only)
  const postsMatch = /^\/api\/teams\/([a-zA-Z0-9_-]{4,64})\/posts$/.exec(path);
  if (postsMatch) {
    const teamId = postsMatch[1];
    if (method === 'GET') {
      const user = await session(request, env);
      const membership = await requireTeamMember(env, teamId, user.id);
      const posts = await fetchTeamPosts(env, teamId, user.id, membership.member_role);
      return json({ ok: true, posts }, 200, { 'Cache-Control': 'no-store' });
    }
    if (method === 'POST') {
      const user = await session(request, env);
      if (typeof wishRate === 'function') await wishRate(request, env, 'team_post', user.id, 30);
      const membership = await requireTeamMember(env, teamId, user.id);
      const b = await body(request, 4096);
      const content = validateTeamPostContent(b.content);
      const postId = 'tpost_' + crypto.randomUUID().replace(/-/g, '').slice(0, 16);
      const now = Date.now();
      await env.DB.prepare(
        `INSERT INTO dev_team_posts(id, team_id, user_id, content, is_pinned, created_at) VALUES(?, ?, ?, ?, 0, ?)`
      ).bind(postId, teamId, user.id, content, now).run();
      const posts = await fetchTeamPosts(env, teamId, user.id, membership.member_role);
      return json({ ok: true, id: postId, posts }, 201);
    }
    return json({ error: '方法不支持' }, 405);
  }

  // PATCH / DELETE /api/teams/:id/posts/:postId — Pin (leader) or Delete (author/leader)
  const postItemMatch = /^\/api\/teams\/([a-zA-Z0-9_-]{4,64})\/posts\/([a-zA-Z0-9_-]{4,64})$/.exec(path);
  if (postItemMatch) {
    const [, teamId, postId] = postItemMatch;
    if (method === 'PATCH') {
      const user = await session(request, env);
      await requireTeamLeader(env, teamId, user.id);
      const b = await body(request, 2048);
      const isPinned = b.isPinned ? 1 : 0;
      const upd = await env.DB.prepare(
        'UPDATE dev_team_posts SET is_pinned = ? WHERE id = ? AND team_id = ?'
      ).bind(isPinned, postId, teamId).run();
      if (!upd.meta.changes) throw new AppError('该留言不存在或已删除', 404, 'POST_NOT_FOUND');
      const posts = await fetchTeamPosts(env, teamId, user.id, 'leader');
      return json({ ok: true, posts });
    }
    if (method === 'DELETE') {
      const user = await session(request, env);
      const membership = await requireTeamMember(env, teamId, user.id);
      const del = membership.member_role === 'leader'
        ? await env.DB.prepare('DELETE FROM dev_team_posts WHERE id = ? AND team_id = ?').bind(postId, teamId).run()
        : await env.DB.prepare('DELETE FROM dev_team_posts WHERE id = ? AND team_id = ? AND user_id = ?').bind(postId, teamId, user.id).run();
      if (!del.meta.changes) throw new AppError('该留言不存在或无权删除', 404, 'POST_NOT_FOUND');
      const posts = await fetchTeamPosts(env, teamId, user.id, membership.member_role);
      return json({ ok: true, posts });
    }
    return json({ error: '方法不支持' }, 405);
  }

  // POST /api/teams/:id/invite-code/regenerate — Leader regenerates invite code
  const regenMatch = /^\/api\/teams\/([a-zA-Z0-9_-]{4,64})\/invite-code\/regenerate$/.exec(path);
  if (regenMatch && method === 'POST') {
    const user = await session(request, env);
    if (typeof wishRate === 'function') await wishRate(request, env, 'team_invite_regen', user.id, 15);
    const teamId = regenMatch[1];
    await requireTeamLeader(env, teamId, user.id);

    const now = Date.now();
    let newCode = '';
    for (let attempt = 0; attempt < 5; attempt++) {
      newCode = generateTeamInviteCode(8);
      try {
        await env.DB.batch([
          env.DB.prepare('UPDATE dev_teams SET invite_code = ?, updated_at = ? WHERE id = ? AND leader_user_id = ?')
            .bind(newCode, now, teamId, user.id),
          env.DB.prepare(
            `INSERT INTO dev_team_activity_logs(team_id, user_id, action, detail_json, created_at) VALUES(?, ?, 'invite_reset', '{}', ?)`
          ).bind(teamId, user.id, now)
        ]);
        return json({ ok: true, inviteCode: newCode, updatedAt: now });
      } catch (err) {
        if (/dev_teams\.invite_code/i.test(String(err?.message || '')) && attempt < 4) continue;
        teamWriteError(err);
      }
    }
    throw new AppError('重新生成邀请码失败，请稍后重试', 500);
  }

  // POST /api/teams/:id/transfer-leader — Leader transfers captaincy to another member
  const transferMatch = /^\/api\/teams\/([a-zA-Z0-9_-]{4,64})\/transfer-leader$/.exec(path);
  if (transferMatch && method === 'POST') {
    const user = await session(request, env);
    if (typeof wishRate === 'function') await wishRate(request, env, 'team_transfer', user.id, 15);
    const teamId = transferMatch[1];
    await requireTeamLeader(env, teamId, user.id);

    const b = await body(request, 4096);
    const targetUserId = teamCleanText(b.targetUserId || '', 80);
    if (!targetUserId) throw new AppError('请指定要转让的目标成员', 400, 'TARGET_REQUIRED');
    if (targetUserId === user.id) throw new AppError('你已经是当前小队队长', 400, 'CANNOT_TRANSFER_SELF');

    const targetMember = await env.DB.prepare(
      'SELECT user_id, role FROM dev_team_members WHERE team_id = ? AND user_id = ?'
    ).bind(teamId, targetUserId).first();
    if (!targetMember) throw new AppError('目标成员不在本小队中', 404, 'MEMBER_NOT_FOUND');

    const now = Date.now();
    const batchRes = await env.DB.batch([
      env.DB.prepare(
        `UPDATE dev_team_members SET role = 'member'
         WHERE team_id = ? AND user_id = ? AND role = 'leader'
           AND EXISTS(SELECT 1 FROM dev_team_members WHERE team_id = ? AND user_id = ?)`
      ).bind(teamId, user.id, teamId, targetUserId),
      env.DB.prepare("UPDATE dev_team_members SET role = 'leader' WHERE team_id = ? AND user_id = ?").bind(teamId, targetUserId),
      env.DB.prepare(
        `UPDATE dev_teams SET leader_user_id = ?, updated_at = ?
         WHERE id = ? AND leader_user_id = ?
           AND EXISTS(SELECT 1 FROM dev_team_members WHERE team_id = ? AND user_id = ? AND role = 'leader')`
      ).bind(targetUserId, now, teamId, user.id, teamId, targetUserId),
      env.DB.prepare(
        `INSERT INTO dev_team_activity_logs(team_id, user_id, action, detail_json, created_at) VALUES(?, ?, 'leader_transfer', '{}', ?)`
      ).bind(teamId, user.id, now)
    ]);
    if (!batchRes[1]?.meta?.changes) throw new AppError('目标成员已不在本小队中', 404, 'MEMBER_NOT_FOUND');

    const team = await getTeamDetailPayload(env, teamId, user.id);
    return json({ ok: true, team });
  }

  // DELETE /api/teams/:id/members/:userId — Leader kicks a member
  const kickMatch = /^\/api\/teams\/([a-zA-Z0-9_-]{4,64})\/members\/([a-zA-Z0-9_-]{1,80})$/.exec(path);
  if (kickMatch && method === 'DELETE') {
    const user = await session(request, env);
    if (typeof wishRate === 'function') await wishRate(request, env, 'team_kick', user.id, 25);
    const [, teamId, targetUserId] = kickMatch;
    await requireTeamLeader(env, teamId, user.id);

    if (targetUserId === user.id) throw new AppError('队长无法移除自己，请先转让队长或解散小队', 400, 'CANNOT_KICK_SELF');
    const del = await env.DB.prepare(
      "DELETE FROM dev_team_members WHERE team_id = ? AND user_id = ? AND role = 'member'"
    ).bind(teamId, targetUserId).run();
    if (!del.meta.changes) throw new AppError('目标成员不在本小队中', 404, 'MEMBER_NOT_FOUND');

    await env.DB.prepare(
      `INSERT INTO dev_team_activity_logs(team_id, user_id, action, detail_json, created_at) VALUES(?, ?, 'member_kick', '{}', ?)`
    ).bind(teamId, user.id, Date.now()).run();

    const team = await getTeamDetailPayload(env, teamId, user.id);
    return json({ ok: true, removedUserId: targetUserId, team });
  }

  // /api/teams/:id — GET detail, PATCH update (leader), DELETE disband (leader)
  const TEAM_RESERVED_SLUGS = new Set(['leaderboard', 'me', 'join', 'leave', 'checkin']);
  const itemMatch = /^\/api\/teams\/([a-zA-Z0-9_-]{4,64})$/.exec(path);
  if (itemMatch && !TEAM_RESERVED_SLUGS.has(itemMatch[1])) {
    const teamId = itemMatch[1];

    if (method === 'GET') {
      const viewer = await session(request, env, false).catch(() => null);
      const team = await getTeamDetailPayload(env, teamId, viewer?.id || null);
      return json({ ok: true, team, rules: rulesSummary }, 200, { 'Cache-Control': 'no-store' });
    }

    if (method === 'PATCH') {
      const user = await session(request, env);
      if (typeof wishRate === 'function') await wishRate(request, env, 'team_edit', user.id, 25);
      const cur = await requireTeamLeader(env, teamId, user.id);
      const b = await body(request, 8192);

      const curCntRow = await env.DB.prepare('SELECT COUNT(*) AS n FROM dev_team_members WHERE team_id = ?').bind(teamId).first();
      const curCnt = Number(curCntRow?.n || 1);

      const nextName = Object.hasOwn(b, 'name') ? validateTeamName(b.name) : cur.name;
      const nextTag = Object.hasOwn(b, 'tag') ? validateTeamTag(b.tag) : cur.tag;
      const nextBio = Object.hasOwn(b, 'bio') ? validateTeamBio(b.bio) : cur.bio;
      const nextNotice = Object.hasOwn(b, 'notice') ? validateTeamNotice(b.notice) : (cur.notice || '');
      const nextColor = Object.hasOwn(b, 'themeColor') ? validateTeamColor(b.themeColor) : cur.theme_color;
      const nextPublic = Object.hasOwn(b, 'isPublic') ? (b.isPublic ? 1 : 0) : cur.is_public;
      const nextMaxMembers = Object.hasOwn(b, 'maxMembers') ? validateTeamMaxMembers(b.maxMembers, curCnt) : (Number(cur.max_members) || TEAM_DEFAULT_MAX_MEMBERS);
      const now = Date.now();

      await env.DB.batch([
        env.DB.prepare(
          `UPDATE dev_teams
           SET name = ?, name_lower = ?, tag = ?, tag_lower = ?, bio = ?, notice = ?, theme_color = ?, is_public = ?, max_members = ?, updated_at = ?
           WHERE id = ? AND leader_user_id = ?`
        ).bind(nextName, nextName.toLowerCase(), nextTag, nextTag.toLowerCase(), nextBio, nextNotice, nextColor, nextPublic, nextMaxMembers, now, teamId, user.id),
        env.DB.prepare(
          `INSERT INTO dev_team_activity_logs(team_id, user_id, action, detail_json, created_at) VALUES(?, ?, 'team_update', '{}', ?)`
        ).bind(teamId, user.id, now)
      ]).catch(teamWriteError);

      const team = await getTeamDetailPayload(env, teamId, user.id);
      return json({ ok: true, team });
    }

    if (method === 'DELETE') {
      const user = await session(request, env);
      if (typeof wishRate === 'function') await wishRate(request, env, 'team_disband', user.id, 10);
      await requireTeamLeader(env, teamId, user.id);

      await env.DB.batch([
        env.DB.prepare('DELETE FROM dev_team_posts WHERE team_id = ?').bind(teamId),
        env.DB.prepare('DELETE FROM dev_team_activity_logs WHERE team_id = ?').bind(teamId),
        env.DB.prepare('DELETE FROM dev_team_members WHERE team_id = ?').bind(teamId),
        env.DB.prepare('DELETE FROM dev_teams WHERE id = ? AND leader_user_id = ?').bind(teamId, user.id)
      ]);
      return json({ ok: true, disbanded: true, teamId });
    }

    return json({ error: '方法不支持' }, 405);
  }

  return json({ error: '接口不存在' }, 404);
}
