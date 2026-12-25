// DeepChuni Dev-Only Team Activity Scoring & Emblem Rules (测试站 Team 活跃度与官方 8 档徽章规则)
//
// 设计原则：
// 1. 所有权重、时间窗口、单成员上限、官方 8 档 Team Emblem 颜色阶梯与并列排序规则集中在本文件。
// 2. 全部信号均来自站内真实数据表：
//    - users.last_visit_at（近窗内到访）
//    - source_snapshots.recorded_at / sources.synced_at（近窗内成绩同步与更新）
//    - dev_challenge_tier_grants.granted_at（近窗内挑战课题档位通关）
//    - dev_currency_ledger（近窗内每日同步/每日猜歌活跃币发放）
//    - dev_team_activity_logs（近窗内小队每日打卡，每人每天至多 1 次）
// 3. 单成员单项设滚动窗口上限，防止单人刷分压过团队协作；团队人数活跃协同给予适度加成。
// 4. Team Emblem 颜色阶梯参考 CHUNITHM X-VERSE 官方 8 色体系（虹/金/银 排名框 + 紫/赤/黄/绿/灰 点数框）。

export const TEAM_EMBLEM_TIERS = Object.freeze([
  Object.freeze({ id: 'rainbow', label: '虹', en: 'RAINBOW', basis: 'rank', rankLimit: 10, smallPoolRank: 1, minScore: 100 }),
  Object.freeze({ id: 'gold', label: '金', en: 'GOLD', basis: 'rank', rankLimit: 40, smallPoolRank: 3, minScore: 60 }),
  Object.freeze({ id: 'silver', label: '银', en: 'SILVER', basis: 'rank', rankLimit: 70, smallPoolRank: 6, minScore: 30 }),
  Object.freeze({ id: 'purple', label: '紫', en: 'PURPLE', basis: 'points', minScore: 500 }),
  Object.freeze({ id: 'red', label: '赤', en: 'RED', basis: 'points', minScore: 300 }),
  Object.freeze({ id: 'yellow', label: '黄', en: 'YELLOW', basis: 'points', minScore: 150 }),
  Object.freeze({ id: 'green', label: '绿', en: 'GREEN', basis: 'points', minScore: 50 }),
  Object.freeze({ id: 'normal', label: '灰', en: 'NORMAL', basis: 'points', minScore: 0 })
]);

const POINT_EMBLEM_LADDER = Object.freeze([
  { id: 'normal', label: '灰', minScore: 0 },
  { id: 'green', label: '绿', minScore: 50 },
  { id: 'yellow', label: '黄', minScore: 150 },
  { id: 'red', label: '赤', minScore: 300 },
  { id: 'purple', label: '紫', minScore: 500 }
]);

export const TEAM_ACTIVITY_RULES = Object.freeze({
  version: 'v1-preview',
  windowDays: 14,
  windowMs: 14 * 24 * 3600 * 1000,
  notice: '活跃度规则为测试站预览规则，后续会调整',
  signals: Object.freeze({
    // 窗口内有任何真实活跃信号（到访 / 同步 / 课题通关 / 每日活跃 / 小队打卡）即计为活跃成员
    activeMemberBonus: 25,
    // 近期成绩同步更新次数（source_snapshots；若无快照但 sources.synced_at 在窗口内则计 1 次）
    syncWeight: 12,
    syncCapPerMember: 10,
    // 近期挑战课题档位通关次数（dev_challenge_tier_grants）
    challengeTierWeight: 35,
    challengeTierCapPerMember: 8,
    // 近期每日活跃任务次数（dev_currency_ledger: daily_sync / daily_chartle）
    dailyActivityWeight: 8,
    dailyActivityCapPerMember: 14,
    // 近期小队每日打卡次数（dev_team_activity_logs: checkin，每人每日上限 1 次）
    checkinWeight: 10,
    checkinCapPerMember: 14
  }),
  cohesion: Object.freeze({
    // 窗口内至少 2 名活跃成员时触发团队协同加成，鼓励小队共同活跃
    minActiveMembers: 2,
    bonusPerExtraActiveMember: 15,
    maxCohesionBonus: 180
  })
});

function teamActivityNonNegInt(value) {
  const n = Math.floor(Number(value));
  return Number.isFinite(n) && n > 0 ? n : 0;
}

/**
 * 根据团队排名与活跃点数解析 CHUNITHM X-VERSE 官方 8 色 Team Emblem 等级。
 * - 小规模队列（<=10 支队）按 #1 虹 / #2–3 金 / #4–6 银 映射，全量队列按官方 #1–10 虹 / #11–40 金 / #41–70 银。
 * - 其余按点数阶梯（紫 500+ / 赤 300+ / 黄 150+ / 绿 50+ / 灰 <50）定档，并给出下一档点数进度。
 */
export function resolveTeamEmblemTier(rank = null, activityScore = 0, totalTeams = 0) {
  const score = teamActivityNonNegInt(activityScore);
  const r = Number.isInteger(Number(rank)) && Number(rank) >= 1 ? Number(rank) : null;
  const smallPool = Number(totalTeams) > 0 && Number(totalTeams) <= 10;

  let tier = TEAM_EMBLEM_TIERS[TEAM_EMBLEM_TIERS.length - 1];
  if (r !== null) {
    const rbMax = smallPool ? 1 : 10;
    const gdMax = smallPool ? 3 : 40;
    const svMax = smallPool ? 6 : 70;
    if (r <= rbMax && score >= 100) tier = TEAM_EMBLEM_TIERS[0];
    else if (r <= gdMax && score >= 60) tier = TEAM_EMBLEM_TIERS[1];
    else if (r <= svMax && score >= 30) tier = TEAM_EMBLEM_TIERS[2];
    else {
      tier = TEAM_EMBLEM_TIERS.slice(3).find(t => score >= t.minScore) || TEAM_EMBLEM_TIERS[TEAM_EMBLEM_TIERS.length - 1];
    }
  } else {
    tier = TEAM_EMBLEM_TIERS.slice(3).find(t => score >= t.minScore) || TEAM_EMBLEM_TIERS[TEAM_EMBLEM_TIERS.length - 1];
  }

  let next = null;
  if (tier.basis === 'points') {
    const idx = POINT_EMBLEM_LADDER.findIndex(x => x.id === tier.id);
    if (idx >= 0 && idx + 1 < POINT_EMBLEM_LADDER.length) {
      next = POINT_EMBLEM_LADDER[idx + 1];
    }
  }
  const curMin = tier.basis === 'points' ? tier.minScore : 0;
  const remainingPoints = next ? Math.max(0, next.minScore - score) : 0;
  const progressPct = next
    ? Math.max(0, Math.min(100, Math.round(((score - curMin) / Math.max(1, next.minScore - curMin)) * 100)))
    : 100;

  return {
    id: tier.id,
    label: tier.label,
    en: tier.en,
    basis: tier.basis,
    nextId: next?.id || null,
    nextLabel: next?.label || null,
    nextMinScore: next?.minScore ?? null,
    remainingPoints,
    progressPct
  };
}

/**
 * 计算单个成员在滚动时间窗口内的活跃度贡献。
 */
export function computeMemberActivityContribution(signals = {}, rules = TEAM_ACTIVITY_RULES) {
  const cfg = rules?.signals || TEAM_ACTIVITY_RULES.signals;
  const rawSyncs = teamActivityNonNegInt(signals.recentSyncCount);
  const syncCount = rawSyncs > 0 ? rawSyncs : (signals.recentSourceSynced ? 1 : 0);
  const challengeCount = teamActivityNonNegInt(signals.recentChallengeTiers);
  const dailyCount = teamActivityNonNegInt(signals.recentDailyActivities);
  const checkinCount = teamActivityNonNegInt(signals.recentCheckins);
  const recentVisit = Boolean(signals.recentVisit);

  const cappedSyncs = Math.min(syncCount, teamActivityNonNegInt(cfg.syncCapPerMember));
  const cappedChallenges = Math.min(challengeCount, teamActivityNonNegInt(cfg.challengeTierCapPerMember));
  const cappedDaily = Math.min(dailyCount, teamActivityNonNegInt(cfg.dailyActivityCapPerMember));
  const cappedCheckins = Math.min(checkinCount, teamActivityNonNegInt(cfg.checkinCapPerMember));

  const isActive = Boolean(recentVisit || cappedSyncs > 0 || cappedChallenges > 0 || cappedDaily > 0 || cappedCheckins > 0);
  const activeBonus = isActive ? Number(cfg.activeMemberBonus || 0) : 0;
  const syncScore = cappedSyncs * Number(cfg.syncWeight || 0);
  const challengeScore = cappedChallenges * Number(cfg.challengeTierWeight || 0);
  const dailyScore = cappedDaily * Number(cfg.dailyActivityWeight || 0);
  const checkinScore = cappedCheckins * Number(cfg.checkinWeight || 0);
  const score = Math.round(activeBonus + syncScore + challengeScore + dailyScore + checkinScore);

  return {
    score,
    isActive,
    breakdown: {
      activeBonus,
      syncScore,
      challengeScore,
      dailyScore,
      checkinScore,
      syncCount,
      challengeCount,
      dailyCount,
      checkinCount,
      recentVisit
    }
  };
}

/**
 * 汇总一个小队全部成员的信号，计算团队总活跃度分与分项明细。
 */
export function computeTeamActivityScore(membersSignals = [], rules = TEAM_ACTIVITY_RULES) {
  const list = Array.isArray(membersSignals) ? membersSignals : [];
  const coh = rules?.cohesion || TEAM_ACTIVITY_RULES.cohesion;
  let memberScoreSum = 0;
  let activeMemberCount = 0;
  let totalSyncs = 0;
  let totalChallengeTiers = 0;
  let totalDailyActivities = 0;
  let totalCheckins = 0;
  const memberContributions = {};

  for (const item of list) {
    const contrib = computeMemberActivityContribution(item, rules);
    memberScoreSum += contrib.score;
    if (contrib.isActive) activeMemberCount++;
    totalSyncs += contrib.breakdown.syncCount;
    totalChallengeTiers += contrib.breakdown.challengeCount;
    totalDailyActivities += contrib.breakdown.dailyCount;
    totalCheckins += contrib.breakdown.checkinCount;
    if (item?.userId != null) memberContributions[String(item.userId)] = contrib;
  }

  const minActive = Math.max(1, teamActivityNonNegInt(coh.minActiveMembers || 2));
  const rawCohesion = activeMemberCount >= minActive
    ? (activeMemberCount - 1) * Number(coh.bonusPerExtraActiveMember || 0)
    : 0;
  const cohesionBonus = Math.round(Math.min(Number(coh.maxCohesionBonus || 0), Math.max(0, rawCohesion)));
  const totalScore = Math.round(memberScoreSum + cohesionBonus);

  return {
    totalScore,
    memberScoreSum: Math.round(memberScoreSum),
    cohesionBonus,
    activeMemberCount,
    memberCount: list.length,
    breakdown: {
      totalSyncs,
      totalChallengeTiers,
      totalDailyActivities,
      totalCheckins,
      activeMemberCount,
      cohesionBonus
    },
    memberContributions,
    ruleVersion: rules?.version || TEAM_ACTIVITY_RULES.version,
    windowDays: Number(rules?.windowDays || TEAM_ACTIVITY_RULES.windowDays)
  };
}

/**
 * 按活跃度降序排列小队，并计算标准竞赛名次（同分并列：1, 2, 2, 4）与官方 Team Emblem 等级。
 */
export function rankTeamsByActivity(teams = []) {
  const sorted = [...(Array.isArray(teams) ? teams : [])].sort((a, b) => {
    const scoreDiff = (Number(b?.activityScore) || 0) - (Number(a?.activityScore) || 0);
    if (scoreDiff !== 0) return scoreDiff;
    const activeDiff = (Number(b?.activeMemberCount) || 0) - (Number(a?.activeMemberCount) || 0);
    if (activeDiff !== 0) return activeDiff;
    const memberDiff = (Number(b?.memberCount) || 0) - (Number(a?.memberCount) || 0);
    if (memberDiff !== 0) return memberDiff;
    const timeDiff = (Number(a?.createdAt) || 0) - (Number(b?.createdAt) || 0);
    if (timeDiff !== 0) return timeDiff;
    return String(a?.id || '').localeCompare(String(b?.id || ''));
  });

  let rank = 0;
  const totalTeams = sorted.length;
  return sorted.map((team, idx) => {
    const curScore = Number(team?.activityScore) || 0;
    const prevScore = idx > 0 ? (Number(sorted[idx - 1]?.activityScore) || 0) : null;
    const nextScore = idx + 1 < sorted.length ? (Number(sorted[idx + 1]?.activityScore) || 0) : null;
    const sameAsPrev = prevScore !== null && curScore === prevScore;
    if (!sameAsPrev) rank = idx + 1;
    const tied = sameAsPrev || (nextScore !== null && curScore === nextScore);
    const emblem = resolveTeamEmblemTier(rank, curScore, totalTeams);
    return { ...team, rank, tied, emblem };
  });
}

export function summarizeTeamActivityRules(rules = TEAM_ACTIVITY_RULES) {
  return {
    version: rules.version,
    windowDays: rules.windowDays,
    notice: rules.notice,
    signals: { ...rules.signals },
    cohesion: { ...rules.cohesion },
    emblemTiers: TEAM_EMBLEM_TIERS.map(t => ({ ...t }))
  };
}
