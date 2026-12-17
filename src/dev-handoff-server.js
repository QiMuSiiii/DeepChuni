// DeepChuni Production-to-Dev Authorized One-Way Handoff (OAuth2 Authorization Code + PKCE S256).
// Allows a real deepchuni.xyz account holder to explicitly authorize a read-only snapshot handoff
// to https://dev.deepchuni.xyz without ever sharing passwords, sessions, admin privileges, QQ IDs,
// or upstream provider credentials (sources.credentials).

const DEV_HANDOFF_PROD_CALLBACK = 'https://dev.deepchuni.xyz/api/dev-handoff/callback';
const DEV_HANDOFF_PROD_ORIGIN = 'https://dev.deepchuni.xyz';
const DEV_HANDOFF_CTX_PREFIX = 'dev_handoff:';
const DEV_HANDOFF_CODE_TTL_MS = 60_000;
const DEV_HANDOFF_MAX_SOURCES = 4;
const DEV_HANDOFF_MAX_TOTAL_BYTES = 1_600_000;
const DEV_HANDOFF_STATE_RE = /^[A-Za-z0-9_-]{16,128}$/;
const DEV_HANDOFF_CHALLENGE_RE = /^[A-Za-z0-9_-]{43,128}$/;
const DEV_HANDOFF_VERIFIER_RE = /^[A-Za-z0-9._~-]{43,128}$/;
const DEV_HANDOFF_CODE_RE = /^[a-f0-9]{64}$/;
const DEV_HANDOFF_CSRF_RE = /^[a-f0-9]{32,64}$/;

const DEV_HANDOFF_SAFE_USER_PREFS = new Set([
 'leaderboard', 'shortcuts', 'cardMetric', 'sort', 'sortDirection',
 'hideFriendCode', 'artTheme', 'lowMotion', 'libraryRegion',
 'defaultIncludeDeleted', 'constantVersion', 'mergeStrategy',
 'pureCnOnly', 'panelStrength', 'sceneStrength', 'penguinOutfit',
 'syncPenguinOutfit'
]);

function devHandoffTarget(env, u) {
 const isTestHost = u.hostname === '127.0.0.1' || u.hostname === 'localhost' || u.hostname === 'prod.test';
 if (isTestHost && env?.DEV_HANDOFF_TEST_ORIGIN) {
  try {
   const parsed = new URL(String(env.DEV_HANDOFF_TEST_ORIGIN).trim());
   if (['127.0.0.1', 'localhost', 'dev.deepchuni.xyz'].includes(parsed.hostname)) {
    const origin = parsed.origin;
    return { origin, callback: origin + '/api/dev-handoff/callback' };
   }
  } catch {}
 }
 return { origin: DEV_HANDOFF_PROD_ORIGIN, callback: DEV_HANDOFF_PROD_CALLBACK };
}

function devHandoffBase64Url(bytes) {
 let bin = '';
 for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
 return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function devHandoffPkceS256(verifier) {
 const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(String(verifier || ''))));
 return devHandoffBase64Url(digest);
}

function devHandoffReadCookie(request, name) {
 const raw = request.headers.get('Cookie') || '';
 const prefix = name + '=';
 for (const part of raw.split(';')) {
  const trimmed = part.trim();
  if (trimmed.startsWith(prefix)) return trimmed.slice(prefix.length);
 }
 return '';
}

function devHandoffCsrfCookie(token, maxAge, isHttps) {
 return `dc_dev_auth_csrf=${token}; Path=/dev-authorize; HttpOnly;${isHttps ? ' Secure;' : ''} SameSite=Strict; Max-Age=${maxAge}`;
}

function devHandoffPageHeaders(targetOrigin, extra = {}) {
 return {
  ...security,
  'Content-Type': 'text/html; charset=utf-8',
  'Cache-Control': 'no-store',
  // Keep same-origin (matching `security` in server.js): Fetch spec sends `Origin: null` on native
  // HTML form POSTs when Referrer-Policy is `no-referrer`, which breaks strict `originGuard()`.
  // Cross-origin navigations still omit Referer under `same-origin`.
  'Referrer-Policy': 'same-origin',
  'X-Robots-Tag': 'noindex, nofollow',
  'Content-Security-Policy': `default-src 'none'; style-src 'unsafe-inline'; img-src 'self' data:; base-uri 'none'; frame-ancestors 'none'; form-action 'self' ${targetOrigin}`,
  ...extra
 };
}

function devHandoffProviderLabel(provider, mode) {
 if (provider === 'lxns') return mode === 'developer' ? '落雪（简化）' : '落雪 LXNS';
 if (provider === 'fish') return '水鱼查分器';
 if (provider === 'direct') return 'DeepChuni 直连';
 if (provider === 'rinnet') return 'RinNET 私服';
 if (provider === 'shironet') return 'ShiroNet 私服';
 if (provider === 'json') return 'JSON 导入';
 if (provider === 'csv') return 'CSV 导入';
 return String(provider || '成绩档案');
}

function renderDevAuthorizeHtml({ user, sources, state, codeChallenge, csrf, targetOrigin, errorMessage, currentHref }) {
 const cancelUrl = `${targetOrigin}/?dev_handoff=cancelled`;
 const safeErr = errorMessage ? `<p class="err" role="alert">${escHtml199(errorMessage)}</p>` : '';
 const bodyContent = !user
  ? `<p class="lead">测试站（<code>${escHtml199(targetOrigin)}</code>）请求通过你的 <strong>DeepChuni 正式站</strong>账号进行只读快照授权登录。</p>
     ${safeErr}
     <form method="post" action="/dev-authorize" class="form">
      <input type="hidden" name="intent" value="login">
      <input type="hidden" name="state" value="${escHtml199(state)}">
      <input type="hidden" name="code_challenge" value="${escHtml199(codeChallenge)}">
      <input type="hidden" name="code_challenge_method" value="S256">
      <label><span>正式站用户名</span><input name="username" required autocomplete="username" minlength="3" maxlength="24" placeholder="输入正式站用户名"></label>
      <label><span>正式站密码</span><input name="password" type="password" required autocomplete="current-password" maxlength="128" placeholder="输入正式站密码"></label>
      <button type="submit" class="btn primary">登录正式站并继续授权</button>
     </form>
     <div class="alt">
      <p>如果平时使用落雪 / 水鱼一键登录正式站，请先在新标签页登录正式站，然后刷新本页继续：</p>
      <div class="row">
       <a class="btn ghost" href="/" target="_blank" rel="noopener">前往正式站登录 ↗</a>
       <a class="btn ghost" href="${escHtml199(currentHref)}">已登录，刷新继续</a>
       <a class="btn text" href="${escHtml199(cancelUrl)}" rel="noreferrer">取消返回测试站</a>
      </div>
     </div>`
  : (() => {
     const srcHtml = sources.length
      ? `<ul class="src-list">${sources.map(s => `<li><strong>${escHtml199(s.playerName || '未命名玩家')}</strong><span>${escHtml199(devHandoffProviderLabel(s.provider, s.mode))} · ${Number(s.scoreCount || 0)} 谱${s.rating ? ' · RT ' + Number(s.rating).toFixed(2) : ''}</span></li>`).join('')}</ul>`
      : '<p class="muted">当前正式站账号下暂无可导出的成绩数据源，将仅同步基础身份信息。</p>';
     return `<p class="lead">你正在授权 <strong>DeepChuni 官方测试站</strong>（<code>${escHtml199(targetOrigin)}</code>）创建独立测试会话。</p>
     <div class="identity">
      <span class="badge">正式站账号</span>
      <strong>${escHtml199(user.display_name || user.username)}</strong>
      <span class="handle">@${escHtml199(user.username)}</span>
     </div>
     ${safeErr}
     <div class="grid">
      <section class="box ok">
       <h2>将单向复制的只读数据</h2>
       <ul>
        <li>显示名、用户名及界面/排行榜隐私偏好</li>
        <li>所选成绩档案的只读快照（成绩、角色、称号、头像与底板偏好、待打清单、展柜设置）</li>
       </ul>
      </section>
      <section class="box deny">
       <h2>绝不会离开正式站的数据</h2>
       <ul>
        <li>正式站密码、登录会话 Cookie、管理员权限</li>
        <li>落雪 / 水鱼 / 私服卡号 / QQ 的任何令牌与凭据</li>
        <li>关联 QQ 号、站内私密许愿与通知记录</li>
       </ul>
      </section>
     </div>
     <section class="sources">
      <h2>可同步的成绩快照（最多 ${DEV_HANDOFF_MAX_SOURCES} 个）</h2>
      ${srcHtml}
     </section>
     <form method="post" action="/dev-authorize" class="form">
      <input type="hidden" name="intent" value="approve">
      <input type="hidden" name="csrf" value="${escHtml199(csrf)}">
      <input type="hidden" name="state" value="${escHtml199(state)}">
      <input type="hidden" name="code_challenge" value="${escHtml199(codeChallenge)}">
      <input type="hidden" name="code_challenge_method" value="S256">
      <label class="chk"><input type="checkbox" name="include_scores" value="1" checked><span>同时导入上述成绩的只读快照到测试站（测试站内任何修改绝不影响正式站或查分器）</span></label>
      <div class="row">
       <button type="submit" class="btn primary">同意并授权登录测试站</button>
       <a class="btn ghost" href="${escHtml199(cancelUrl)}" rel="noreferrer">取消并返回测试站</a>
      </div>
     </form>`;
    })();

 return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>授权登录 DeepChuni 测试站</title>
<style>
*{box-sizing:border-box}
body{margin:0;min-height:100vh;display:grid;place-items:center;padding:20px;font-family:system-ui,-apple-system,"PingFang SC","Microsoft YaHei",sans-serif;background:radial-gradient(circle at top right,#1e293b 0%,#0f172a 55%,#090d1a 100%);color:#f1f5f9}
main{width:min(100%,640px);background:rgba(15,23,42,.92);border:1px solid rgba(148,163,184,.25);border-radius:20px;padding:24px;box-shadow:0 20px 48px rgba(2,6,23,.5)}
header{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:14px;flex-wrap:wrap}
h1{margin:0;font-size:21px;letter-spacing:-.01em}
.pill{font-size:12px;font-weight:800;padding:4px 10px;border-radius:999px;background:rgba(245,158,11,.16);color:#fcd34d;border:1px solid rgba(245,158,11,.35)}
.lead{margin:0 0 16px;color:#cbd5e1;font-size:14px;line-height:1.6}
code{background:rgba(148,163,184,.16);padding:2px 6px;border-radius:6px;font-size:12.5px}
.identity{display:flex;align-items:center;gap:10px;padding:12px 14px;border-radius:12px;background:rgba(30,41,59,.85);border:1px solid rgba(148,163,184,.2);margin-bottom:14px;flex-wrap:wrap}
.badge{font-size:11px;font-weight:800;padding:2px 8px;border-radius:999px;background:rgba(56,189,248,.16);color:#7dd3fc}
.handle{color:#94a3b8;font-size:13px}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px;margin-bottom:14px}
.box{padding:14px;border-radius:14px;border:1px solid rgba(148,163,184,.2);background:rgba(30,41,59,.65)}
.box.ok{border-color:rgba(34,197,94,.35)}
.box.deny{border-color:rgba(248,113,113,.35)}
.box h2,.sources h2{margin:0 0 8px;font-size:13.5px;font-weight:800}
.box.ok h2{color:#86efac}
.box.deny h2{color:#fca5a5}
.box ul{margin:0;padding-left:18px;font-size:12.5px;color:#cbd5e1;line-height:1.55}
.sources{padding:14px;border-radius:14px;border:1px solid rgba(148,163,184,.2);background:rgba(30,41,59,.55);margin-bottom:16px}
.src-list{list-style:none;margin:0;padding:0;display:grid;gap:8px}
.src-list li{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:8px 10px;border-radius:10px;background:rgba(15,23,42,.7);font-size:13px;flex-wrap:wrap}
.src-list span,.muted{color:#94a3b8;font-size:12.5px;margin:0}
.form{display:grid;gap:12px}
label{display:grid;gap:6px;font-size:13px;color:#e2e8f0}
label input[type=text],label input[type=password],label input:not([type]){width:100%;padding:10px 12px;border-radius:10px;border:1px solid rgba(148,163,184,.3);background:rgba(15,23,42,.9);color:#f8fafc;font-size:14px}
.chk{display:flex;align-items:flex-start;gap:10px;font-size:13px;line-height:1.5;cursor:pointer}
.chk input{margin-top:3px}
.row{display:flex;gap:10px;flex-wrap:wrap;align-items:center}
.btn{display:inline-flex;align-items:center;justify-content:center;padding:10px 16px;border-radius:10px;font-size:13.5px;font-weight:800;text-decoration:none;border:1px solid transparent;cursor:pointer}
.btn.primary{background:#f59e0b;color:#0f172a}
.btn.ghost{background:rgba(30,41,59,.9);color:#e2e8f0;border-color:rgba(148,163,184,.3)}
.btn.text{background:transparent;color:#94a3b8;padding:8px 10px}
.alt{margin-top:16px;padding-top:14px;border-top:1px solid rgba(148,163,184,.18);font-size:13px;color:#94a3b8}
.err{margin:0 0 12px;padding:10px 12px;border-radius:10px;background:rgba(239,68,68,.16);border:1px solid rgba(248,113,113,.4);color:#fecaca;font-size:13px}
</style>
</head>
<body>
<main>
 <header>
  <h1>DeepChuni 测试站授权确认</h1>
  <span class="pill">单向只读快照</span>
 </header>
 ${bodyContent}
</main>
</body>
</html>`;
}

function sanitizeDevHandoffUserPrefs(rawJson) {
 let parsed = {};
 try { parsed = JSON.parse(rawJson || '{}') || {}; } catch { parsed = {}; }
 const out = {};
 for (const [k, v] of Object.entries(parsed)) {
  if (DEV_HANDOFF_SAFE_USER_PREFS.has(k)) out[k] = v;
 }
 return out;
}

function sanitizeDevHandoffSourcePrefs(rawJson) {
 let parsed = {};
 try { parsed = JSON.parse(rawJson || '{}') || {}; } catch { parsed = {}; }
 const out = {};
 for (const k of ['avatar', 'avatarData', 'board', 'displayName', 'trophyId', 'trophyDisplay', 'trophySub1Id', 'trophySub1Display', 'trophySub2Id', 'trophySub2Display', 'lockedSongs', 'lockedCharts', 'quickSyncPriority', '_scoreOverrides', '_scoreRevision']) {
  if (Object.hasOwn(parsed, k)) out[k] = parsed[k];
 }
 return out;
}

async function listDevHandoffSourceSummaries(user, env) {
 const rows = (await env.DB.prepare(
  "SELECT id,provider,mode,summary_meta,synced_at FROM sources WHERE user_id=? AND provider!='manual' ORDER BY CASE WHEN id=? THEN 0 ELSE 1 END, synced_at DESC LIMIT ?"
 ).bind(user.id, user.active_source_id || '', DEV_HANDOFF_MAX_SOURCES).all().catch(() => ({ results: [] }))).results || [];
 return rows.map(r => {
  let meta = {};
  try { meta = JSON.parse(r.summary_meta || '{}') || {}; } catch {}
  return {
   id: r.id,
   provider: r.provider,
   mode: r.mode,
   playerName: meta.player?.name || '',
   scoreCount: Number(meta.scoreCount) || 0,
   rating: Number.isFinite(Number(meta.cnRating ?? meta.mateRating ?? meta.player?.rating))
    ? Number(meta.cnRating ?? meta.mateRating ?? meta.player?.rating)
    : null,
   syncedAt: Number(r.synced_at) || 0
  };
 });
}

async function buildDevHandoffSnapshot(userId, includeScores, env) {
 // Deliberately NEVER select password_hash, password_salt, qq, or sources.credentials.
 const userRow = await env.DB.prepare(
  'SELECT id,username,display_name,active_source_id,preferences_json FROM users WHERE id=?'
 ).bind(userId).first();
 if (!userRow) throw new AppError('授权账号不存在', 404, 'USER_NOT_FOUND');

 const prodSubject = await hash('dc-dev-handoff-v1:' + userRow.id);
 const userPreferences = sanitizeDevHandoffUserPrefs(userRow.preferences_json);

 const sources = [];
 let activeSourceIndex = 0;
 let todos = [];
 let showcase = null;

 if (includeScores) {
  const [srcRes, todoRes, scRow] = await Promise.all([
   env.DB.prepare(
    "SELECT id,provider,mode,friend_code,payload,summary_meta,preferences,source_tag,sample_eligible,sample_opted_out,synced_at FROM sources WHERE user_id=? AND provider!='manual' ORDER BY CASE WHEN id=? THEN 0 ELSE 1 END, synced_at DESC LIMIT ?"
   ).bind(userRow.id, userRow.active_source_id || '', DEV_HANDOFF_MAX_SOURCES).all().catch(() => ({ results: [] })),
   env.DB.prepare(
    'SELECT song_id,difficulty,target_type,target_value,baseline_score,status,resolved_score,note,created_at,updated_at,resolved_at FROM user_todos WHERE user_id=? ORDER BY updated_at DESC LIMIT 200'
   ).bind(userRow.id).all().catch(() => ({ results: [] })),
   env.DB.prepare(
    'SELECT handle,showcase_enabled,rival_enabled,bio,pinned_json FROM user_showcase199 WHERE user_id=?'
   ).bind(userRow.id).first().catch(() => null)
  ]);

  let usedBytes = 0;
  for (const row of (srcRes.results || [])) {
   const payloadStr = String(row.payload || '{}');
   const byteLen = encoder.encode(payloadStr).byteLength;
   if (sources.length > 0 && usedBytes + byteLen > DEV_HANDOFF_MAX_TOTAL_BYTES) continue;
   let payloadObj = null;
   try { payloadObj = JSON.parse(payloadStr); } catch { continue; }
   if (!payloadObj || typeof payloadObj !== 'object') continue;
   // Strip any unexpected credential-shaped fields defensively
   delete payloadObj.credentials;
   delete payloadObj.access_token;
   delete payloadObj.refresh_token;
   delete payloadObj.token;

   let trophies = null;
   if (sources.length === 0) {
    const tr = await env.DB.prepare('SELECT trophy_id,acquired_at FROM source_trophies109 WHERE source_id=? LIMIT 2000')
     .bind(row.id).all().catch(() => ({ results: [] }));
    if (tr.results?.length) trophies = tr.results.map(t => ({ id: Number(t.trophy_id), at: Number(t.acquired_at) || 0 }));
   }

   if (row.id === userRow.active_source_id) activeSourceIndex = sources.length;
   usedBytes += byteLen;
   sources.push({
    originalProvider: row.provider,
    friendCode: String(row.friend_code || '').slice(0, 64),
    payload: payloadObj,
    preferences: sanitizeDevHandoffSourcePrefs(row.preferences),
    summaryMeta: (() => { try { return JSON.parse(row.summary_meta || '{}'); } catch { return null; } })(),
    sourceTag: row.source_tag || 'cn_arcade',
    sampleOptedOut: Boolean(row.sample_opted_out),
    syncedAt: Number(row.synced_at) || Date.now(),
    ...(trophies ? { trophies } : {})
   });
  }

  todos = (todoRes.results || []).map(t => ({
   song_id: Number(t.song_id),
   difficulty: Number(t.difficulty),
   target_type: String(t.target_type || 'score'),
   target_value: Number(t.target_value) || 1007500,
   baseline_score: t.baseline_score != null ? Number(t.baseline_score) : null,
   status: t.status === 'done' ? 'done' : 'pending',
   resolved_score: t.resolved_score != null ? Number(t.resolved_score) : null,
   note: String(t.note || '').slice(0, 120),
   created_at: Number(t.created_at) || Date.now(),
   updated_at: Number(t.updated_at) || Date.now(),
   resolved_at: t.resolved_at != null ? Number(t.resolved_at) : null
  }));

  if (scRow) {
   showcase = {
    handle: String(scRow.handle || ''),
    showcaseEnabled: Boolean(scRow.showcase_enabled),
    rivalEnabled: Boolean(scRow.rival_enabled),
    bio: String(scRow.bio || '').slice(0, 120),
    pinnedCharts: parsePinned199(scRow.pinned_json)
   };
  }
 }

 return {
  ok: true,
  version: 1,
  prodSubject,
  user: {
   username: userRow.username,
   displayName: userRow.display_name || userRow.username,
   preferences: userPreferences
  },
  activeSourceIndex,
  sources,
  todos,
  showcase,
  exportedAt: Date.now()
 };
}

async function handleDevHandoffProdRoutes(request, env, u, path, method) {
 if (path !== '/dev-authorize' && path !== '/api/dev-handoff/exchange') return null;

 // Never allow the dev deployment itself to act as a production authorization server.
 if (String(env?.DEV_SITE || '') === '1' || u.hostname === 'dev.deepchuni.xyz') {
  return json({ error: '该接口仅在正式站可用' }, 403, { 'Cache-Control': 'no-store' });
 }

 requireDB(env);
 const target = devHandoffTarget(env, u);

 if (path === '/api/dev-handoff/exchange') {
  if (method !== 'POST') return json({ error: '不支持的请求方法' }, 405, { 'Cache-Control': 'no-store' });
  if (request.headers.get('Sec-Fetch-Site') === 'cross-site') {
   return json({ error: '不允许跨站浏览器直接调用交换接口' }, 403, { 'Cache-Control': 'no-store' });
  }
  await rateAuth(request, env, 'dev-handoff-exchange');
  const b = await body(request, 4096);
  const code = String(b?.code || '').trim();
  const verifier = String(b?.code_verifier || '').trim();
  if (!DEV_HANDOFF_CODE_RE.test(code) || !DEV_HANDOFF_VERIFIER_RE.test(verifier)) {
   return json({ error: '授权码或 PKCE 校验参数无效' }, 400, { 'Cache-Control': 'no-store' });
  }
  const ctxKey = DEV_HANDOFF_CTX_PREFIX + await hash(code);
  const row = await env.DB.prepare(
   'DELETE FROM qq_bot_contexts149 WHERE qq_id=? AND expires_at>? RETURNING spec'
  ).bind(ctxKey, Date.now()).first();
  if (!row?.spec) {
   return json({ error: '授权码无效、已过期或已被使用' }, 401, { 'Cache-Control': 'no-store' });
  }
  let spec = null;
  try { spec = JSON.parse(row.spec); } catch { spec = null; }
  if (!spec?.userId || !DEV_HANDOFF_CHALLENGE_RE.test(String(spec.codeChallenge || ''))) {
   return json({ error: '授权上下文无效' }, 401, { 'Cache-Control': 'no-store' });
  }
  const computed = await devHandoffPkceS256(verifier);
  if (!equal(computed, String(spec.codeChallenge))) {
   return json({ error: 'PKCE 校验未通过' }, 401, { 'Cache-Control': 'no-store' });
  }
  const snapshot = await buildDevHandoffSnapshot(spec.userId, Boolean(spec.includeScores), env);
  return json(snapshot, 200, { 'Cache-Control': 'no-store' });
 }

 // /dev-authorize (GET renders consent/login page; POST processes login or approval)
 if (method === 'GET') {
  const state = String(u.searchParams.get('state') || '').trim();
  const codeChallenge = String(u.searchParams.get('code_challenge') || '').trim();
  const methodParam = String(u.searchParams.get('code_challenge_method') || '').trim();
  if (!DEV_HANDOFF_STATE_RE.test(state) || !DEV_HANDOFF_CHALLENGE_RE.test(codeChallenge) || methodParam !== 'S256') {
   return new Response('Invalid authorization request parameters', { status: 400, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });
  }
  const user = await session(request, env, false);
  const sources = user ? await listDevHandoffSourceSummaries(user, env) : [];
  const csrf = user ? random().slice(0, 32) : '';
  const extraHeaders = user ? { 'Set-Cookie': devHandoffCsrfCookie(csrf, 600, u.protocol === 'https:') } : {};
  const html = renderDevAuthorizeHtml({
   user, sources, state, codeChallenge, csrf,
   targetOrigin: target.origin,
   errorMessage: '',
   currentHref: u.pathname + u.search
  });
  return new Response(html, { status: 200, headers: devHandoffPageHeaders(target.origin, extraHeaders) });
 }

 if (method === 'POST') {
  originGuard(request);
  await rateAuth(request, env, 'dev-handoff');
  const rawBody = await readBoundedText127(request, 8192);
  const params = new URLSearchParams(rawBody);
  const intent = String(params.get('intent') || '').trim();
  const state = String(params.get('state') || '').trim();
  const codeChallenge = String(params.get('code_challenge') || '').trim();
  const methodParam = String(params.get('code_challenge_method') || '').trim();
  if (!DEV_HANDOFF_STATE_RE.test(state) || !DEV_HANDOFF_CHALLENGE_RE.test(codeChallenge) || methodParam !== 'S256') {
   return new Response('Invalid authorization request parameters', { status: 400, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });
  }
  const authorizeUrl = `/dev-authorize?state=${encodeURIComponent(state)}&code_challenge=${encodeURIComponent(codeChallenge)}&code_challenge_method=S256`;

  if (intent === 'login') {
   const name = String(params.get('username') || '').trim().toLowerCase();
   const pwd = String(params.get('password') || '');
   await rateAuth(request, env, name || 'auth');
   const row = await env.DB.prepare('SELECT * FROM users WHERE username=?').bind(name).first();
   const check = await verifyPassword127(pwd, row?.password_salt || '00'.repeat(32), row?.password_hash || '', env);
   if (!row || row.password_login_enabled === 0 || !check.ok) {
    const html = renderDevAuthorizeHtml({
     user: null, sources: [], state, codeChallenge, csrf: '',
     targetOrigin: target.origin,
     errorMessage: '用户名或密码不正确，请重试或前往正式站使用落雪 / 水鱼登录后刷新本页。',
     currentHref: authorizeUrl
    });
    return new Response(html, { status: 401, headers: devHandoffPageHeaders(target.origin) });
   }
   if (check.needsUpgrade) {
    const upgraded = await passwordHash(String(pwd || '').slice(0, 128), row.password_salt, env);
    await env.DB.prepare('UPDATE users SET password_hash=? WHERE id=?').bind(upgraded, row.id).run().catch(() => {});
   }
   const sessCookie = await issueSession(row, env);
   return new Response(null, { status: 303, headers: { Location: authorizeUrl, 'Set-Cookie': sessCookie, 'Cache-Control': 'no-store' } });
  }

  if (intent !== 'approve') {
   return new Response('Invalid intent', { status: 400, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });
  }

  const user = await session(request, env, false);
  if (!user) {
   return new Response(null, { status: 303, headers: { Location: authorizeUrl, 'Cache-Control': 'no-store' } });
  }

  const formCsrf = String(params.get('csrf') || '').trim();
  const cookieCsrf = devHandoffReadCookie(request, 'dc_dev_auth_csrf');
  if (!DEV_HANDOFF_CSRF_RE.test(formCsrf) || !DEV_HANDOFF_CSRF_RE.test(cookieCsrf) || !equal(formCsrf, cookieCsrf)) {
   const sources = await listDevHandoffSourceSummaries(user, env);
   const nextCsrf = random().slice(0, 32);
   const html = renderDevAuthorizeHtml({
    user, sources, state, codeChallenge, csrf: nextCsrf,
    targetOrigin: target.origin,
    errorMessage: '授权确认已过期，请再次点击「同意并授权登录测试站」。',
    currentHref: authorizeUrl
   });
   return new Response(html, { status: 403, headers: devHandoffPageHeaders(target.origin, { 'Set-Cookie': devHandoffCsrfCookie(nextCsrf, 600, u.protocol === 'https:') }) });
  }

  const includeScores = params.get('include_scores') === '1';
  const code = random();
  const ctxKey = DEV_HANDOFF_CTX_PREFIX + await hash(code);
  const now = Date.now();
  await env.DB.prepare(
   'INSERT OR REPLACE INTO qq_bot_contexts149(qq_id,spec,page,total_pages,expires_at) VALUES(?,?,1,1,?)'
  ).bind(ctxKey, JSON.stringify({ userId: user.id, codeChallenge, includeScores, createdAt: now }), now + DEV_HANDOFF_CODE_TTL_MS).run();

  // Opportunistic cleanup of expired handoff codes
  await env.DB.prepare("DELETE FROM qq_bot_contexts149 WHERE qq_id >= 'dev_handoff:' AND qq_id < 'dev_handoff;' AND expires_at < ?")
   .bind(now - 60_000).run().catch(() => {});

  const redirectTo = `${target.callback}?code=${encodeURIComponent(code)}&state=${encodeURIComponent(state)}`;
  return new Response(null, {
   status: 303,
   headers: {
    Location: redirectTo,
    'Set-Cookie': devHandoffCsrfCookie('', 0, u.protocol === 'https:'),
    'Cache-Control': 'no-store',
    'Referrer-Policy': 'no-referrer'
   }
  });
 }

 return json({ error: '不支持的请求方法' }, 405, { 'Cache-Control': 'no-store' });
}
