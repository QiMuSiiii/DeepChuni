// Request script for scripts/api-golden.mjs. Each step is one request; steps run in order against a
// fresh in-memory database, so later steps can use what earlier ones created (sessions, source ids).
//
// Step fields:
//   name      unique label shown in reports
//   method    default GET
//   path      string, or (ctx) => string
//   body      object (sent as JSON), or (ctx) => object
//   as        session to send: a user key registered earlier ('alice', 'bob'); omitted = anonymous
//   session   store the Set-Cookie of this response under that user key (register / login steps)
//   origin    Origin header for non-GET requests; default the request's own origin, 'evil' = cross-site
//   headers   extra request headers
//   after     (response, ctx) => void, to remember ids for later steps
//
// Add steps when a route is added or refactored: the judge only protects routes the script reaches.

const sourceId = (ctx) => ctx.sourceId || 'missing-source';

// Fixture scores for the stubbed LXNS API: a handful of real charts across difficulties and lamps.
export function lxnsFixture(catalog) {
  const charts = [];
  for (const song of catalog.songs) {
    for (const d of song.difficulties || []) {
      if (d.difficulty >= 2 && d.difficulty <= 3 && d.level_value >= 12) charts.push({ id: song.id, level_index: d.difficulty, lv: d.level_value });
    }
    if (charts.length >= 40) break;
  }
  const scores = charts.map((c, i) => ({
    id: c.id,
    level_index: c.level_index,
    score: 1010000 - (i * 3700) % 60000,
    full_combo: ['alljustice', 'fullcombo', null, 'alljusticecritical'][i % 4],
    full_chain: i % 5 === 0 ? 'fullchain' : null,
    clear: 'clear',
  }));
  return {
    player: { name: 'Golden Player', friend_code: 900000000001, rating: 16.42, rating_possession: 'platinum', over_power_progress: 87.25, class_emblem: { base: 3, medal: 2 }, trophy: { id: 1, name: 'golden', color: 'normal' }, level: 99 },
    bests: { bests: scores.slice(0, 30).map((s) => ({ ...s, rating: 16 })), new_bests: scores.slice(30, 40).map((s) => ({ ...s, rating: 15.5 })), selections: [] },
    recents: scores.slice(0, 10).map((s, i) => ({ ...s, play_time: `2029-12-31T0${i}:00:00Z` })),
    scores,
  };
}

export const SCENARIO = [
  // Public, anonymous
  { name: 'health', path: '/healthz' },
  { name: 'build', path: '/api/build' },
  { name: 'page /', path: '/' },
  { name: 'page /qq-bot', path: '/qq-bot' },
  { name: 'session anon', path: '/api/session' },
  { name: 'me anon', path: '/api/me' },
  { name: 'catalog', path: '/api/catalog' },
  { name: 'catalog query', path: '/api/catalog/query?q=%E7%A5%88&limit=5' },
  { name: 'catalog fish charts', path: '/api/catalog/fish-charts' },
  { name: 'aliases', path: '/api/aliases' },
  { name: 'pinyin', path: '/api/pinyin' },
  { name: 'courses', path: '/api/courses' },
  { name: 'maps', path: '/api/maps' },
  { name: 'deleted songs', path: '/api/deleted-songs' },
  { name: 'fitted constants', path: '/api/fitted-constants' },
  { name: 'profile trophies', path: '/api/profile-trophies' },
  { name: 'avatars', path: '/api/avatars' },
  { name: 'jackets manifest', path: '/api/jackets/manifest' },
  { name: 'samples', path: '/api/samples' },
  { name: 'leaderboard empty', path: '/api/leaderboard' },
  { name: 'community', path: '/api/community' },
  { name: 'community chunirec', path: '/api/community/chunirec' },
  { name: 'community chunisupport', path: '/api/community/chunisupport' },
  { name: 'community chunisupport band', path: '/api/community/chunisupport?band=15' },
  { name: 'announcements', path: '/api/announcements' },
  { name: 'announcements revision', path: '/api/announcements/revision' },
  { name: 'constant history', path: '/api/chart/constant-history?songId=3&difficulty=3' },
  { name: 'v1 constant history', path: '/api/v1/constant-history?songId=3&difficulty=3' },
  { name: 'chartle layer', path: '/api/games/chartle/layer' },
  { name: 'mp room missing', path: '/api/mp/rooms/ZZZZ' },
  { name: 'public profile missing', path: '/api/public/nobody-here' },
  { name: 'partner status no token', path: '/api/partner/v1/status' },
  { name: 'partner event no token', method: 'POST', path: '/api/partner/v1/event', body: { type: 'message', text: '查歌 祈' } },
  { name: 'qq-bot webhook unsigned', method: 'POST', path: '/api/qq-bot/webhook', body: { op: 13, d: { plain_token: 'x', event_ts: '1' } } },
  { name: 'qq-bot diag anon', path: '/api/qq-bot/diag' },
  { name: 'direct-sync status anon', path: '/api/direct-sync/status' },
  { name: 'open api spec', path: '/api/v1/openapi.json' },
  { name: 'v1 index', path: '/api/v1' },
  { name: 'v1 songs', path: '/api/v1/songs?limit=3' },
  { name: 'v1 aliases', path: '/api/v1/aliases?limit=3' },
  { name: 'v1 courses', path: '/api/v1/courses' },
  { name: 'v1 maps', path: '/api/v1/maps' },
  { name: 'v1 deleted songs', path: '/api/v1/deleted-songs' },
  { name: 'v1 trophies', path: '/api/v1/trophies?limit=3' },
  { name: 'v1 characters', path: '/api/v1/characters?limit=3' },
  { name: 'v1 leaderboard', path: '/api/v1/leaderboard' },
  { name: 'v1 me without key', path: '/api/v1/me' },
  { name: 'unknown api route', path: '/api/does-not-exist' },
  { name: 'unknown page', path: '/definitely/not/here' },

  // Guards
  { name: 'sources anon', path: '/api/sources' },
  { name: 'sync anon', method: 'POST', path: '/api/sync', body: { mode: 'personal', token: 'golden-token' } },
  { name: 'register cross-site', method: 'POST', path: '/api/auth/register', origin: 'evil', body: { username: 'mallory', password: 'golden-pass-000' } },
  { name: 'register bad body', method: 'POST', path: '/api/auth/register', body: { username: '' } },

  // Accounts
  { name: 'register alice', method: 'POST', path: '/api/auth/register', body: { username: 'alice', password: 'golden-pass-111', displayName: 'Alice' }, session: 'alice' },
  { name: 'register bob', method: 'POST', path: '/api/auth/register', body: { username: 'bob', password: 'golden-pass-222' }, session: 'bob' },
  { name: 'register duplicate', method: 'POST', path: '/api/auth/register', body: { username: 'alice', password: 'golden-pass-333' } },
  { name: 'login wrong password', method: 'POST', path: '/api/auth/login', body: { username: 'alice', password: 'nope-nope-nope' } },
  { name: 'login alice', method: 'POST', path: '/api/auth/login', body: { username: 'alice', password: 'golden-pass-111' }, session: 'alice' },
  { name: 'session alice', path: '/api/session', as: 'alice' },
  { name: 'me alice', path: '/api/me', as: 'alice' },
  { name: 'account patch', method: 'PATCH', path: '/api/account', as: 'alice', body: { qq: '12345' } },
  { name: 'account preferences', path: '/api/account/preferences', as: 'alice' },
  { name: 'account leaderboard', path: '/api/account/leaderboard', as: 'alice' },

  // Sources and scores (LXNS is stubbed)
  { name: 'add lxns source', method: 'POST', path: '/api/sources', as: 'alice', body: { mode: 'personal', token: 'golden-token' }, after: (r, ctx) => { ctx.sourceId = r.json?.sourceId; } },
  { name: 'list sources', path: '/api/sources', as: 'alice' },
  { name: 'source detail', path: (c) => '/api/sources/' + sourceId(c), as: 'alice' },
  { name: 'source detail as bob', path: (c) => '/api/sources/' + sourceId(c), as: 'bob' },
  { name: 'source recents', path: (c) => '/api/sources/' + sourceId(c) + '/recents', as: 'alice' },
  { name: 'source trophies', path: (c) => '/api/sources/' + sourceId(c) + '/trophies', as: 'alice' },
  { name: 'source characters', path: (c) => '/api/sources/' + sourceId(c) + '/characters', as: 'alice' },
  { name: 'source growth', path: (c) => '/api/sources/' + sourceId(c) + '/growth', as: 'alice' },
  { name: 'source sync-status', path: (c) => '/api/sources/' + sourceId(c) + '/sync-status', as: 'alice' },
  { name: 'source preferences', method: 'PATCH', path: (c) => '/api/sources/' + sourceId(c) + '/preferences', as: 'alice', body: { board: 'silver', avatar: 'mascot-0', trophyId: null, displayName: '金样本' } },
  { name: 'source resync', method: 'POST', path: (c) => '/api/sources/' + sourceId(c) + '/sync', as: 'alice', body: {} },
  { name: 'active source', method: 'POST', path: '/api/account/active-source', as: 'alice', body: (c) => ({ sourceId: sourceId(c) }) },
  { name: 'quick sync', method: 'POST', path: '/api/account/quick-sync', as: 'alice', body: {} },
  { name: 'manual scores list', path: '/api/manual-scores', as: 'alice' },
  { name: 'manual score add', method: 'POST', path: '/api/manual-scores', as: 'alice', body: { id: 3, level_index: 3, score: 1005000, full_combo: 'alljustice' } },
  { name: 'manual score invalid', method: 'POST', path: '/api/manual-scores', as: 'alice', body: { id: 3, level_index: 3, score: 900000, full_combo: 'alljustice' } },
  { name: 'todos list', path: '/api/todos', as: 'alice' },
  { name: 'todo add', method: 'POST', path: '/api/todos', as: 'alice', body: { items: [{ songId: 3, difficulty: 3, targetType: 'score', targetValue: 1007500, note: 'golden' }] } },
  { name: 'todos after add', path: '/api/todos', as: 'alice' },
  { name: 'rivals', path: '/api/rivals', as: 'alice' },
  { name: 'notifications', path: '/api/notifications', as: 'alice' },
  { name: 'notifications status', path: '/api/notifications/status', as: 'alice' },
  { name: 'showcase settings', path: '/api/showcase/settings', as: 'alice' },
  { name: 'annual summary', path: '/api/annual/summary', as: 'alice' },
  { name: 'open api key', path: '/api/open-api/key', as: 'alice' },
  { name: 'direct-sync status', path: '/api/direct-sync/status', as: 'alice' },
  { name: 'qq-bot connection', path: '/api/qq-bot/connection', as: 'alice' },
  { name: 'feedback post', method: 'POST', path: '/api/feedback', as: 'alice', body: { title: '金样本反馈', content: '这是一条用于 API 金样本的反馈。', category: 'other' } },
  { name: 'feedbacks', path: '/api/feedbacks', as: 'alice' },
  { name: 'leaderboard after sync', path: '/api/leaderboard' },
  { name: 'leaderboard op', path: '/api/leaderboard?type=op' },
  { name: 'v1 leaderboard after sync', path: '/api/v1/leaderboard' },
  { name: 'admin feedbacks as alice', path: '/api/admin/feedbacks', as: 'alice' },

  // Teardown paths
  { name: 'delete source as bob', method: 'DELETE', path: (c) => '/api/sources/' + sourceId(c), as: 'bob' },
  { name: 'logout alice', method: 'POST', path: '/api/auth/logout', as: 'alice', body: {} },
  { name: 'session after logout', path: '/api/session', as: 'alice' },
];
