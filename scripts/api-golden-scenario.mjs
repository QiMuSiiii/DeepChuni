// Request script for scripts/api-golden.mjs. Each step is one request; steps run in order against a
// fresh in-memory database, so later steps can use what earlier ones created (sessions, source ids).
//
// Step fields:
//   name      unique label shown in reports
//   expect    the status this step must return on the current code; tests/api-golden.mjs checks it, so
//             a step that silently stops reaching its route (wrong path, lost session) fails the tests
//   method    default GET
//   path      string, or (ctx) => string
//   body      object (sent as JSON), or (ctx) => object
//   as        session to send: a user key registered earlier ('alice', 'bob'); omitted = anonymous
//   session   store the Set-Cookie of this response under that user key (register / login steps)
//   origin    Origin header for non-GET requests; default the request's own origin, 'evil' = cross-site
//   headers   extra request headers
//   after     (response, ctx) => void, to remember ids for later steps
//
// Steps that expect 4xx are deliberate: they pin the guard or validation branch of a real route.
// /healthz is answered by deploy/cloudflare/entry.mjs before the worker, so it is not covered here.
//
// Add steps when a route is added or refactored: the judge only protects routes the script reaches.

const sourceId = (ctx) => ctx.sourceId || 'missing-source';
const src = (suffix = '') => (ctx) => '/api/sources/' + sourceId(ctx) + suffix;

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
  { name: 'build', path: '/api/build', expect: 200 },
  { name: 'page /', path: '/', expect: 200 },
  { name: 'page /qq-bot', path: '/qq-bot', expect: 200 },
  { name: 'session anon', path: '/api/session', expect: 200 },
  { name: 'catalog', path: '/api/catalog', expect: 200 },
  { name: 'catalog query', path: '/api/catalog/query?q=%E7%A5%88&limit=5', expect: 200 },
  { name: 'catalog fish charts', path: '/api/catalog/fish-charts', expect: 200 },
  { name: 'aliases', path: '/api/aliases', expect: 200 },
  { name: 'pinyin', path: '/api/pinyin', expect: 200 },
  { name: 'courses', path: '/api/courses', expect: 200 },
  { name: 'maps', path: '/api/maps', expect: 200 },
  { name: 'deleted songs', path: '/api/deleted-songs', expect: 200 },
  { name: 'fitted constants', path: '/api/fitted-constants', expect: 200 },
  { name: 'profile trophies', path: '/api/profile-trophies', expect: 200 },
  { name: 'avatars', path: '/api/avatars', expect: 200 },
  { name: 'jackets manifest', path: '/api/jackets/manifest', expect: 200 },
  { name: 'community', path: '/api/community', expect: 200 },
  { name: 'community chunirec', path: '/api/community/chunirec', expect: 200 },
  { name: 'community chunisupport chart offline', path: '/api/community/chunisupport?songId=3&difficulty=3', expect: 502 },
  { name: 'community chunisupport band', path: '/api/community/chunisupport?band=16.0', expect: 200 },
  { name: 'community chunisupport bad band', path: '/api/community/chunisupport?band=99', expect: 400 },
  { name: 'announcements', path: '/api/announcements', expect: 200 },
  { name: 'announcements revision', path: '/api/announcements/revision', expect: 200 },
  { name: 'constant history', path: '/api/chart/constant-history?songId=3&difficulty=3', expect: 200 },
  { name: 'v1 constant history', path: '/api/v1/constant-history?songId=3&difficulty=3', expect: 200 },
  { name: 'chartle layer missing token', path: '/api/games/chartle/layer', expect: 400 },
  { name: 'mp room bad code', path: '/api/mp/rooms/ZZZZ', expect: 400 },
  { name: 'mp room unknown', path: '/api/mp/rooms/ZZZZZZ', expect: 404 },
  { name: 'partner status no bot id', method: 'POST', path: '/api/partner/v1/status', body: {}, expect: 400 },
  { name: 'partner event no token', method: 'POST', path: '/api/partner/v1/event', body: { type: 'message', text: '查歌 祈' }, expect: 400 },
  { name: 'qq-bot webhook unsigned', method: 'POST', path: '/api/qq-bot/webhook', body: { op: 13, d: { plain_token: 'x', event_ts: '1' } }, expect: 503 },
  { name: 'qq-bot diag without token', path: '/api/qq-bot/diag', expect: 404 },
  { name: 'direct-sync status anon', path: '/api/direct-sync/status', expect: 401 },
  { name: 'open api spec', path: '/api/v1/openapi.json', expect: 200 },
  { name: 'v1 index', path: '/api/v1', expect: 200 },
  { name: 'v1 songs', path: '/api/v1/songs?limit=3', expect: 200 },
  { name: 'v1 aliases', path: '/api/v1/aliases?limit=3', expect: 200 },
  { name: 'v1 courses', path: '/api/v1/courses', expect: 200 },
  { name: 'v1 maps', path: '/api/v1/maps', expect: 200 },
  { name: 'v1 deleted songs', path: '/api/v1/deleted-songs', expect: 200 },
  { name: 'v1 trophies', path: '/api/v1/trophies?limit=3', expect: 200 },
  { name: 'v1 characters', path: '/api/v1/characters?limit=3', expect: 200 },
  { name: 'v1 me without key', path: '/api/v1/me', expect: 401 },
  { name: 'unknown api route', path: '/api/does-not-exist', expect: 404 },
  { name: 'unknown page', path: '/definitely/not/here', expect: 404 },

  // Guards
  { name: 'sources anon', path: '/api/sources', expect: 401 },
  { name: 'sync anon', method: 'POST', path: '/api/sync', body: { mode: 'personal', token: 'golden-token' }, expect: 401 },
  { name: 'register cross-site', method: 'POST', path: '/api/auth/register', origin: 'evil', body: { username: 'mallory', password: 'golden-pass-000' }, expect: 403 },
  { name: 'register bad body', method: 'POST', path: '/api/auth/register', body: { username: '' }, expect: 400 },

  // Accounts
  { name: 'register alice', method: 'POST', path: '/api/auth/register', body: { username: 'alice', password: 'golden-pass-111', displayName: 'Alice' }, session: 'alice', expect: 201 },
  { name: 'register bob', method: 'POST', path: '/api/auth/register', body: { username: 'bob', password: 'golden-pass-222' }, session: 'bob', expect: 201 },
  { name: 'register duplicate', method: 'POST', path: '/api/auth/register', body: { username: 'alice', password: 'golden-pass-333' }, expect: 409 },
  { name: 'login wrong password', method: 'POST', path: '/api/auth/login', body: { username: 'alice', password: 'nope-nope-nope' }, expect: 401 },
  { name: 'login alice', method: 'POST', path: '/api/auth/login', body: { username: 'alice', password: 'golden-pass-111' }, session: 'alice', expect: 200 },
  { name: 'session alice', path: '/api/session', as: 'alice', expect: 200 },
  { name: 'account patch', method: 'PATCH', path: '/api/account', as: 'alice', body: { qq: '12345' }, expect: 200 },
  { name: 'account patch cross-site', method: 'PATCH', path: '/api/account', as: 'alice', origin: 'evil', body: { qq: '54321' }, expect: 403 },
  { name: 'account preferences', path: '/api/account/preferences', as: 'alice', expect: 200 },

  // Sources and scores (LXNS is stubbed)
  { name: 'add lxns source', method: 'POST', path: '/api/sources', as: 'alice', body: { mode: 'personal', token: 'golden-token' }, after: (r, ctx) => { ctx.sourceId = r.json?.sourceId; }, expect: 200 },
  { name: 'list sources', path: '/api/sources', as: 'alice', expect: 200 },
  { name: 'source detail', path: src(), as: 'alice', expect: 200 },
  { name: 'source detail as bob', path: src(), as: 'bob', expect: 404 },
  { name: 'source trophies', path: src('/trophies'), as: 'alice', expect: 200 },
  { name: 'source characters', path: src('/characters'), as: 'alice', expect: 200 },
  { name: 'source growth', path: src('/growth'), as: 'alice', expect: 200 },
  { name: 'source growth digest', path: src('/growth?kind=snapshots&digest=1&limit=200'), as: 'alice', expect: 200 },
  { name: 'source growth activity', path: src('/growth?kind=activity'), as: 'alice', expect: 200 },
  { name: 'source sync-status', path: src('/sync-status'), as: 'alice', expect: 200 },
  { name: 'source preferences', method: 'PATCH', path: src('/preferences'), as: 'alice', body: { board: 'silver', avatar: 'mascot-0', trophyId: null, displayName: '金样本' }, expect: 200 },
  { name: 'source resync', method: 'POST', path: src('/sync'), as: 'alice', body: {}, expect: 200 },
  { name: 'active source', method: 'POST', path: '/api/account/active-source', as: 'alice', body: (c) => ({ sourceId: sourceId(c) }), expect: 200 },
  { name: 'quick sync', method: 'POST', path: '/api/account/quick-sync', as: 'alice', body: {}, expect: 200 },
  { name: 'manual scores list', path: '/api/manual-scores', as: 'alice', expect: 200 },
  { name: 'manual score add', method: 'POST', path: '/api/manual-scores', as: 'alice', body: { id: 3, level_index: 3, score: 1005000, full_combo: 'alljustice' }, expect: 200 },
  { name: 'manual score invalid', method: 'POST', path: '/api/manual-scores', as: 'alice', body: { id: 3, level_index: 3, score: 900000, full_combo: 'alljustice' }, expect: 400 },
  { name: 'todos list', path: '/api/todos', as: 'alice', expect: 200 },
  { name: 'todo add', method: 'POST', path: '/api/todos', as: 'alice', body: { items: [{ songId: 3, difficulty: 3, targetType: 'score', targetValue: 1007500, note: 'golden' }] }, expect: 201 },
  { name: 'todos after add', path: '/api/todos', as: 'alice', expect: 200 },
  { name: 'rivals', path: '/api/rivals', as: 'alice', expect: 200 },
  { name: 'notifications', path: '/api/notifications', as: 'alice', expect: 200 },
  { name: 'notifications status', path: '/api/notifications/status', as: 'alice', expect: 200 },
  { name: 'showcase settings', path: '/api/showcase/settings', as: 'alice', expect: 200 },
  { name: 'annual summary', path: '/api/annual/summary', as: 'alice', expect: 200 },
  { name: 'open api key', path: '/api/open-api/key', as: 'alice', expect: 200 },
  { name: 'direct-sync status', path: '/api/direct-sync/status', as: 'alice', expect: 200 },
  { name: 'qq-bot connection non-admin', path: '/api/qq-bot/connection', as: 'alice', expect: 404 },
  { name: 'feedback post', method: 'POST', path: '/api/feedback', as: 'alice', body: { title: '金样本反馈', content: '这是一条用于 API 金样本的反馈。', category: 'other' }, expect: 200 },
  { name: 'feedbacks', path: '/api/feedbacks', as: 'alice', expect: 200 },
  { name: 'admin feedbacks as alice', path: '/api/admin/feedbacks', as: 'alice', expect: 401 },

  // Leaderboards are only read after a source exists: the first read builds the day's snapshot.
  { name: 'leaderboard privacy', method: 'PATCH', path: '/api/account/leaderboard', as: 'alice', body: { mode: 'public' }, expect: 200 },
  { name: 'leaderboard', path: '/api/leaderboard', expect: 200 },
  { name: 'leaderboard rating', path: '/api/leaderboard?type=rating', expect: 200 },
  { name: 'leaderboard character', path: '/api/leaderboard?type=character', expect: 200 },
  { name: 'leaderboard as alice', path: '/api/leaderboard', as: 'alice', expect: 200 },
  { name: 'v1 leaderboard', path: '/api/v1/leaderboard', expect: 200 },

  // Teardown paths
  { name: 'delete source as bob', method: 'DELETE', path: src(), as: 'bob', expect: 404 },
  { name: 'logout alice', method: 'POST', path: '/api/auth/logout', as: 'alice', body: {}, expect: 200 },
  { name: 'session after logout', path: '/api/session', as: 'alice', expect: 200 },
];
