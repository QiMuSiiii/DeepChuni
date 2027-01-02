// DeepChuni Production-to-Dev Authorized One-Way Handoff (OAuth2 Authorization Code + PKCE S256).
// Allows a real deepchuni.xyz account holder to explicitly authorize a read-only snapshot handoff
// to https://dev.deepchuni.xyz without ever sharing passwords, sessions, admin privileges, QQ IDs,
// raw friend codes / private-server IDs, or upstream provider credentials (sources.credentials).

const DEV_HANDOFF_PROD_CALLBACK = 'https://dev.deepchuni.xyz/api/dev-handoff/callback';
const DEV_HANDOFF_PROD_ORIGIN = 'https://dev.deepchuni.xyz';
const DEV_HANDOFF_CTX_PREFIX = 'dev_handoff:';
const DEV_HANDOFF_CODE_TTL_MS = 60_000;
const DEV_HANDOFF_MAX_SOURCES = 4;
const DEV_HANDOFF_PER_SOURCE_ROW_BUDGET = 1_700_000;
const DEV_HANDOFF_MAX_TOTAL_BYTES = 3_200_000;
const DEV_HANDOFF_STATE_RE = /^[A-Za-z0-9_-]{16,128}$/;
const DEV_HANDOFF_CHALLENGE_RE = /^[A-Za-z0-9_-]{43}$/;
const DEV_HANDOFF_VERIFIER_RE = /^[A-Za-z0-9._~-]{43,128}$/;
const DEV_HANDOFF_CODE_RE = /^[a-f0-9]{64}$/;
const DEV_HANDOFF_CSRF_RE = /^[a-f0-9]{32,64}$/;

const DEV_HANDOFF_SAFE_USER_PREFS = new Set([
 'cardMetric', 'sort', 'sortDirection',
 'hideFriendCode', 'artTheme', 'lowMotion', 'libraryRegion',
 'defaultIncludeDeleted', 'constantVersion', 'mergeStrategy', 'personalSource',
 'pureCnOnly', 'panelStrength', 'sceneStrength',
 'syncPenguinOutfit'
]);

const DEV_HANDOFF_SAFE_SOURCE_PREFS = [
 'avatar', 'board', 'displayName',
 'trophyId', 'trophyDisplay', 'trophySub1Id', 'trophySub1Display',
 'trophySub2Id', 'trophySub2Display', 'lockedSongs', 'lockedCharts'
];

const DEV_HANDOFF_SAFE_META_KEYS = [
 'region', 'version', 'readAt', 'playerUploadedAt',
 'cnOp', 'cnOpMax', 'cnOpMaxBase', 'cnOpPct', 'cnRating', 'mateRating',
 'syncedOp', 'syncedOpPct', 'earnedBoard', 'characterAvatar',
 'charactersStatus', 'charactersReadAt', 'recentsStatus', 'recentsReadAt',
 'jsonCatalog', 'known', 'unknown'
];

function devHandoffTarget(env, u) {
 const isTestHost = u.hostname === '127.0.0.1' || u.hostname === 'localhost' || u.hostname === 'prod.test';
 if (isTestHost && env?.DEV_HANDOFF_TEST_ORIGIN) {
  try {
   const parsed = new URL(String(env.DEV_HANDOFF_TEST_ORIGIN).trim());
   if (['http:', 'https:'].includes(parsed.protocol) && ['127.0.0.1', 'localhost'].includes(parsed.hostname)) {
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
 const matches = raw.split(';').map(part => part.trim()).filter(part => part.startsWith(prefix));
 return matches.length===1 ? matches[0].slice(prefix.length) : '';
}

function devHandoffCsrfCookie(token, maxAge, isHttps) {
 return `${isHttps?'__Host-':''}dc_dev_auth_csrf=${token}; Path=/; HttpOnly;${isHttps ? ' Secure;' : ''} SameSite=Strict; Max-Age=${maxAge}`;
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
 if (provider === 'munet') return 'MuNET 私服';
 if (provider === 'json') return 'JSON 导入';
 if (provider === 'csv') return 'CSV 导入';
 return String(provider || '成绩档案');
}

function renderDevAuthorizeHtml({ user, sources, state, codeChallenge, csrf, targetOrigin, errorMessage, currentHref }) {
 const cancelUrl = `${targetOrigin}/api/dev-handoff/callback?cancel=1&state=${encodeURIComponent(state)}`;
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
        <li>仅登录：独立身份标识与显示名，不删除此前已导入的数据。</li>
        <li>勾选后另复制成绩、最近游玩、角色、称号、外观、排行隐私、待打（含备注）和展柜草稿。协作者维护测试站，管理员可查看副本。展柜、劲敌需另行开启。</li>
       </ul>
      </section>
      <section class="box deny">
       <h2>绝不会离开正式站的数据</h2>
       <ul>
        <li>正式站密码、登录会话 Cookie、管理员权限</li>
        <li>落雪 / 水鱼 / 私服卡号 / QQ 的任何令牌、好友码与凭据</li>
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
      <label class="chk"><input type="checkbox" name="include_scores" value="1" checked><span>同步成绩快照（首次升级会替换旧版测试快照及其本地修订，不影响个人实时数据源、正式站或查分器）</span></label>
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
main{min-width:0;overflow-wrap:anywhere;width:min(100%,640px);background:rgba(15,23,42,.92);border:1px solid rgba(148,163,184,.25);border-radius:20px;padding:24px;box-shadow:0 20px 48px rgba(2,6,23,.5)}
header{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:14px;flex-wrap:wrap}
h1{margin:0;font-size:21px;letter-spacing:-.01em}
.pill{font-size:12px;font-weight:800;padding:4px 10px;border-radius:999px;background:rgba(245,158,11,.16);color:#fcd34d;border:1px solid rgba(245,158,11,.35)}
.lead{margin:0 0 16px;color:#cbd5e1;font-size:14px;line-height:1.6}
code{background:rgba(148,163,184,.16);padding:2px 6px;border-radius:6px;font-size:12.5px}
.identity{display:flex;align-items:center;gap:10px;padding:12px 14px;border-radius:12px;background:rgba(30,41,59,.85);border:1px solid rgba(148,163,184,.2);margin-bottom:14px;flex-wrap:wrap}
.badge{font-size:11px;font-weight:800;padding:2px 8px;border-radius:999px;background:rgba(56,189,248,.16);color:#7dd3fc}
.handle{color:#94a3b8;font-size:13px}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:12px;margin-bottom:14px}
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

// Bind the consent form to the current account, session, PKCE flow and displayed sources.
async function handoffConsent(request,user,state,challenge,sources) {
 const sourceList = sources.map(r => [r.id,r.syncedAt]);
 const sessionToken = devHandoffReadCookie(request,'chuni_session');
 if (!sessionToken || !/^[a-f0-9]{64}$/.test(sessionToken)) throw new AppError('登录状态异常，请重新登录',403,'LOGIN');
 const csrf = await hash(JSON.stringify([sessionToken,user.id,state,challenge,sourceList]));
 return {csrf,sourceList};
}

function sanitizeDevHandoffUserPrefs(rawJson) {
 let parsed = {};
 try { parsed = JSON.parse(rawJson || '{}') || {}; } catch { parsed = {}; }
 const out = {};
 for (const [k, v] of Object.entries(parsed)) {
  if (DEV_HANDOFF_SAFE_USER_PREFS.has(k) && ['boolean','number','string'].includes(typeof v)) out[k] = typeof v==='string'?v.slice(0,64):v;
 }
 out.leaderboard = {mode: parsed.leaderboard?.mode === 'anonymous' ? 'anonymous' : 'off', hideLevel:true};
 return out;
}

function sanitizeDevHandoffSourcePrefs(rawJson) {
 let parsed = {};
 try { parsed = JSON.parse(rawJson || '{}') || {}; } catch { parsed = {}; }
 const out = {};
 for (const k of DEV_HANDOFF_SAFE_SOURCE_PREFS) {
  const value = parsed[k];
  if (['avatar','board','displayName'].includes(k) && typeof value === 'string') out[k] = value.slice(0,64);
  if (k.endsWith('Id') && Number.isSafeInteger(value)) out[k] = value;
  if (k.endsWith('Display') && value) out[k] = sanitizeDevHandoffTrophy(value);
  if (['lockedSongs','lockedCharts'].includes(k) && Array.isArray(value)) {
   out[k] = value.filter(v => Number.isSafeInteger(v) || (typeof v==='string' && /^\d{1,8}(:[0-5])?$/.test(v)));
  }
 }
 return out;
}

function sanitizeDevHandoffTrophy(t) {
 if (!t) return null;
 if (typeof t === 'string') return t.slice(0, 120);
 if (typeof t !== 'object') return null;
 const out = {};
 if (t.id != null && Number.isFinite(Number(t.id))) out.id = Number(t.id);
 if (typeof t.name === 'string') out.name = t.name.slice(0, 120);
 if (typeof t.color === 'string') out.color = t.color.slice(0, 32);
 if (typeof t.type === 'string') out.type = t.type.slice(0, 32);
 return Object.keys(out).length ? out : null;
}

function sanitizeDevHandoffPlayer(player) {
 if (!player || typeof player !== 'object') return { name: '玩家', rating: null, rating_possession: 'none' };
 const out = {};
 if (typeof player.name === 'string' && player.name.trim()) out.name = player.name.trim().slice(0, 36);
 else out.name = '玩家';
 if (player.rating != null && Number.isFinite(Number(player.rating))) out.rating = Number(player.rating);
 else out.rating = null;
 if (typeof player.rating_possession === 'string') out.rating_possession = player.rating_possession.slice(0, 32);
 else out.rating_possession = 'none';
 if (player.level != null && Number.isFinite(Number(player.level))) out.level = Math.trunc(Number(player.level));
 if (player.reborn_count != null && Number.isFinite(Number(player.reborn_count))) out.reborn_count = Math.trunc(Number(player.reborn_count));
 if (player.over_power != null && Number.isFinite(Number(player.over_power))) out.over_power = Number(player.over_power);
 if (player.over_power_progress != null && Number.isFinite(Number(player.over_power_progress))) out.over_power_progress = Number(player.over_power_progress);
 if (player.class_emblem && typeof player.class_emblem === 'object') {
  const ce = {};
  if (Number.isFinite(Number(player.class_emblem.base))) ce.base = Math.trunc(Number(player.class_emblem.base));
  if (Number.isFinite(Number(player.class_emblem.medal))) ce.medal = Math.trunc(Number(player.class_emblem.medal));
  if (Object.keys(ce).length) out.class_emblem = ce;
 }
 if (player.course_rank != null && Number.isFinite(Number(player.course_rank))) out.course_rank = Math.trunc(Number(player.course_rank));
 const tr = sanitizeDevHandoffTrophy(player.trophy);
 if (tr) out.trophy = tr;
 const tr1 = sanitizeDevHandoffTrophy(player.trophySub1);
 if (tr1) out.trophySub1 = tr1;
 const tr2 = sanitizeDevHandoffTrophy(player.trophySub2);
 if (tr2) out.trophySub2 = tr2;
 if (player.character && typeof player.character === 'object') {
  const ch = {};
  if (Number.isFinite(Number(player.character.id))) ch.id = Math.trunc(Number(player.character.id));
  if (typeof player.character.name === 'string' && player.character.name.trim()) ch.name = player.character.name.trim().slice(0, 64);
  if (Number.isFinite(Number(player.character.level))) ch.level = Math.trunc(Number(player.character.level));
  if (Object.keys(ch).length) out.character = ch;
 }
 // Explicitly omit friend_code, qq, user_id, card/access codes, tokens, and any private identifiers.
 return out;
}

function sanitizeDevHandoffScore(r) {
 if (!r || typeof r !== 'object') return null;
 const {id,level_index:li,score} = r;
 if (!Number.isSafeInteger(id) || id < 0 || !Number.isInteger(li) || li < 0 || li > 5) return null;
 const out = { id, level_index: li };
 if (Number.isInteger(score) && score >= 0 && score <= 1010000) out.score = score;
 else return null;
 const fc = score === 1010000
  ? 'alljusticecritical'
  : (['fullcombo', 'alljustice', 'alljusticecritical'].includes(r.full_combo) ? r.full_combo : null);
 if (fc) out.full_combo = fc;
 const fch = isFullChain(r.full_chain) ? r.full_chain : null;
 if (fch) out.full_chain = fch;
 if (r.is_locked === true || r.unlocked === false) { out.is_locked = true; out.unlocked = false; }
 else if (r.is_locked === false || r.unlocked === true) { out.is_locked = false; out.unlocked = true; }
 if (li === 5) {
  if (typeof r.song_name === 'string' && r.song_name.trim()) out.song_name = r.song_name.trim().slice(0, 120);
  if (typeof r.level === 'string' && r.level.trim()) out.level = r.level.trim().slice(0, 16);
  if (typeof r.kanji === 'string' && r.kanji.trim()) out.kanji = r.kanji.trim().slice(0, 8);
  if (r.star != null && Number.isFinite(Number(r.star))) out.star = Math.trunc(Number(r.star));
  if (r.origin_id != null && Number.isSafeInteger(Number(r.origin_id))) out.origin_id = Number(r.origin_id);
 }
 return out;
}

function sanitizeDevHandoffCharacters(rawChars) {
 if (!Array.isArray(rawChars) || !rawChars.length) return undefined;
 const out = [];
 const seen = new Set();
 for (const c of rawChars) {
  if (!c || typeof c !== 'object') continue;
  const id = Number(c.id);
  const level = Number(c.level);
  if (!Number.isSafeInteger(id) || id < 0 || !Number.isFinite(level) || level < 0) continue;
  if (seen.has(id)) continue;
  seen.add(id);
  const entry = { id, level: Math.trunc(level) };
  if (typeof c.name === 'string' && c.name.trim()) entry.name = c.name.trim().slice(0, 64);
  if (c.fav === true) entry.fav = true;
  out.push(entry);
 }
 return out.length ? out : undefined;
}

function sanitizeDevHandoffMeta(rawMeta) {
 if (!rawMeta || typeof rawMeta !== 'object') return {};
 const out = {};
 for (const k of DEV_HANDOFF_SAFE_META_KEYS) {
  if (!Object.hasOwn(rawMeta, k)) continue;
  const v = rawMeta[k];
  if (v === undefined) continue;
  if (k === 'characterAvatar' && v && typeof v === 'object') {
   out[k] = {
    characterId: Number.isFinite(Number(v.characterId)) ? Math.trunc(Number(v.characterId)) : null,
    matched: Boolean(v.matched),
    avatarId: typeof v.avatarId === 'string' ? v.avatarId.slice(0, 64) : null,
    avatarName: typeof v.avatarName === 'string' ? v.avatarName.slice(0, 64) : null
   };
  } else if (k === 'jsonCatalog' && v && typeof v === 'object') {
   out[k] = {
    region: typeof v.region === 'string' ? v.region.slice(0, 16) : null,
    version: Number.isFinite(Number(v.version)) ? Math.trunc(Number(v.version)) : null
   };
  } else if (typeof v === 'string') {
   if (k.endsWith('At') && Number.isFinite(Date.parse(v))) out[k] = new Date(v).toISOString();
   if (k === 'region' && ['cn','jp','intl','国服','日服','国际服'].includes(v)) out[k] = v;
   if (k.endsWith('Status') && ['ready','empty','unavailable','stale','equipped_only'].includes(v)) out[k] = v;
  } else if (typeof v === 'number' || typeof v === 'boolean' || v === null) {
   out[k] = v;
  }
 }
 return out;
}

function sanitizeDevHandoffSummaryMeta(rawSummaryStr, cleanPlayer, scoreCount, partial) {
 let parsed = {};
 try { parsed = JSON.parse(rawSummaryStr || '{}') || {}; } catch { parsed = {}; }
 const synced = parsed.synced || {};
 const out = {
  synced: {
   ...(Number.isFinite(synced.op)?{op:synced.op}:{}),
   ...(Number.isFinite(synced.opPct)?{opPct:synced.opPct}:{}),
   ...(['none','silver','gold','platina','rainbow','kiwami'].includes(synced.board)?{board:synced.board}:{})
  },
  player: {
   name: cleanPlayer.name,
   rating: cleanPlayer.rating,
   rating_possession: cleanPlayer.rating_possession,
   level: cleanPlayer.level ?? null,
   reborn_count: cleanPlayer.reborn_count ?? null,
   trophy: cleanPlayer.trophy ?? null,
   characterId: cleanPlayer.character?.id ?? (Number.isFinite(Number(parsed.player?.characterId)) ? Math.trunc(Number(parsed.player.characterId)) : null),
   characterLevel: cleanPlayer.character?.level ?? (Number.isFinite(Number(parsed.player?.characterLevel)) ? Math.trunc(Number(parsed.player.characterLevel)) : null),
   characterName: cleanPlayer.character?.name ?? (typeof parsed.player?.characterName === 'string' ? parsed.player.characterName.slice(0, 64) : null)
  },
  scoreCount,
  partial: Boolean(partial)
 };
 for (const k of ['cnOp', 'cnOpMax', 'cnOpMaxBase', 'cnOpPct', 'cnRating', 'mateRating', 'syncedOp', 'syncedOpPct', 'fittedRating', 'cnRatingChecked', 'mateRatingChecked', 'charBackfilled', 'earnedBoard', 'readAt', 'jsonCatalog']) {
  const value = parsed[k];
  if (Number.isFinite(value) || typeof value === 'boolean') out[k] = value;
  if (k === 'earnedBoard' && ['none','silver','gold','platina','rainbow','kiwami'].includes(value)) out[k] = value;
  if (k === 'readAt' && typeof value === 'string' && Number.isFinite(Date.parse(value))) out[k] = new Date(value).toISOString();
 }
 return out;
}

function sanitizeDevHandoffPayload(rawPayloadObj, preferencesStr) {
 const cleanPlayer = sanitizeDevHandoffPlayer(rawPayloadObj?.player);
 const rawScores = Array.isArray(rawPayloadObj?.scores) ? rawPayloadObj.scores : [];
 const scores = [];
 for (const r of rawScores) {
  const clean = sanitizeDevHandoffScore(r);
  if (clean) scores.push(clean);
 }
 const rawRecents = Array.isArray(rawPayloadObj?.recents) ? rawPayloadObj.recents : [];
 const recents = [];
 for (const r of rawRecents.slice(0, 50)) {
  const clean = sanitizeDevHandoffScore(r);
  if (clean) {
   if (typeof r.play_time === 'string' && Number.isFinite(Date.parse(r.play_time))) clean.play_time = new Date(r.play_time).toISOString();
   recents.push(clean);
  }
 }
 const characters = sanitizeDevHandoffCharacters(rawPayloadObj?.characters);
 const meta = sanitizeDevHandoffMeta(rawPayloadObj?.meta);
 const payload = {
  player: cleanPlayer,
  scores,
  recents,
  ...(characters ? { characters } : {}),
  partial: Boolean(rawPayloadObj?.partial),
  meta
 };

 // Enforce D1 2,000,000-byte per-row budget strictly even for the FIRST source
 const prefBytes = encoder.encode(preferencesStr || '{}').byteLength;
 const overheadBytes = prefBytes + 8192; // credentials + summary_meta + row framing headroom
 const finalBytes = encoder.encode(JSON.stringify(payload)).byteLength + overheadBytes;
 return { payload, byteLen: finalBytes, fitsRowBudget: finalBytes <= DEV_HANDOFF_PER_SOURCE_ROW_BUDGET };
}

async function listDevHandoffSourceSummaries(user, env) {
 const rows = (await env.DB.prepare(
  "SELECT id,provider,mode,summary_meta,synced_at FROM sources WHERE user_id=? AND provider!='manual' ORDER BY CASE WHEN id=? THEN 0 ELSE 1 END, synced_at DESC,id LIMIT ?"
 ).bind(user.id, user.active_source_id || '', DEV_HANDOFF_MAX_SOURCES).all()).results;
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

async function buildDevHandoffSnapshot(userId, approvedSources, env) {
 // Deliberately NEVER select password_hash, password_salt, qq, or sources.credentials.
 const userRow = await env.DB.prepare(
  'SELECT id,display_name,active_source_id,preferences_json FROM users WHERE id=?'
 ).bind(userId).first();
 if (!userRow) throw new AppError('授权账号不存在', 404, 'USER_NOT_FOUND');

 const prodSubject = await hash('dc-dev-handoff-v1:' + userRow.id);
 const userPreferences = approvedSources ? sanitizeDevHandoffUserPrefs(userRow.preferences_json) : {};

 const sources = [];
 let activeSourceIndex = 0;
 let todos = [];
 let showcase = null;

 if (approvedSources) {
  const [srcRes, todoRes, scRow] = await Promise.all([
   env.DB.prepare(
    "SELECT id,provider,payload,summary_meta,preferences,source_tag,synced_at FROM sources WHERE user_id=? AND provider!='manual' ORDER BY CASE WHEN id=? THEN 0 ELSE 1 END, synced_at DESC,id LIMIT ?"
   ).bind(userRow.id, userRow.active_source_id || '', DEV_HANDOFF_MAX_SOURCES).all(),
   env.DB.prepare(
    'SELECT song_id,difficulty,target_type,target_value,baseline_score,status,resolved_score,note,created_at,updated_at,resolved_at FROM user_todos WHERE user_id=? ORDER BY updated_at DESC LIMIT 201'
   ).bind(userRow.id).all(),
   env.DB.prepare(
    'SELECT handle,showcase_enabled,rival_enabled,bio,pinned_json FROM user_showcase199 WHERE user_id=?'
   ).bind(userRow.id).first()
  ]);
  if (JSON.stringify(srcRes.results.map(r => [r.id,r.synced_at])) !== JSON.stringify(approvedSources)) {
   throw new AppError('授权期间档案已变更，请重新确认',409,'SOURCES_CHANGED');
  }
  if (todoRes.results.length > 200) throw new AppError('待打清单超出容量',413,'SNAPSHOT_LIMIT');
  let usedBytes = 0;
  for (const row of (srcRes.results || [])) {
   const rawPayloadObj = JSON.parse(row.payload);
   if (!rawPayloadObj?.player || !Array.isArray(rawPayloadObj.scores)) throw new AppError('档案格式异常',422,'SNAPSHOT_FORMAT');
   rawPayloadObj.scores = applyScoreOverrides(rawPayloadObj.scores, JSON.parse(row.preferences || '{}')?._scoreOverrides);

   const cleanPrefs = sanitizeDevHandoffSourcePrefs(row.preferences);
   const cleanPrefsStr = JSON.stringify(cleanPrefs);
   const { payload: cleanPayload, byteLen, fitsRowBudget } = sanitizeDevHandoffPayload(rawPayloadObj, cleanPrefsStr);
   if (!fitsRowBudget || usedBytes + byteLen > DEV_HANDOFF_MAX_TOTAL_BYTES) throw new AppError('档案超出容量',413,'SNAPSHOT_LIMIT');
   cleanPayload.meta.provider = devHandoffProviderLabel(row.provider);
   const snapshotKey = 'snap-' + (await hash(`dc-snap-v2:${userRow.id}:${row.id}`)).slice(0, 32);
   const cleanSummaryMeta = sanitizeDevHandoffSummaryMeta(row.summary_meta, cleanPayload.player, cleanPayload.scores.length, cleanPayload.partial);

   const tr = await env.DB.prepare('SELECT trophy_id,trophy FROM source_trophies109 WHERE source_id=? ORDER BY trophy_id LIMIT 8001').bind(row.id).all();
   if (tr.results.length > 8000) throw new AppError('称号超出容量',413,'SNAPSHOT_LIMIT');
   const trophies = tr.results.map(t => {
    const clean = sanitizeDevHandoffTrophy(JSON.parse(t.trophy));
    if (!clean) throw new AppError('称号数据异常',422,'SNAPSHOT_FORMAT');
    return [t.trophy_id, JSON.stringify(typeof clean==='string'?{id:t.trophy_id,name:clean}:{...clean,id:t.trophy_id})];
   });

   if (row.id === userRow.active_source_id) activeSourceIndex = sources.length;
   usedBytes += byteLen;
   sources.push({
    originalProvider: row.provider,
    snapshotKey,
    payload: cleanPayload,
    preferences: cleanPrefs,
    summaryMeta: cleanSummaryMeta,
    sourceTag: row.source_tag || 'cn_arcade',
    sampleOptedOut: true,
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
    showcaseEnabled: false,
    rivalEnabled: false,
    bio: String(scRow.bio || '').slice(0, 120),
    pinnedCharts: parsePinned199(scRow.pinned_json)
   };
  }
 }

 return {
  ok: true,
  version: 2,
  prodSubject,
  user: {
   displayName: userRow.display_name || '玩家',
   preferences: userPreferences
  },
  activeSourceIndex,
  includeScores: Boolean(approvedSources),
  sources,
  todos,
  showcase,
  exportedAt: Date.now()
 };
}

async function handleDevHandoffProdRoutes(request, env, u, path, method) {
 if (path !== '/dev-authorize' && path !== '/api/dev-handoff/exchange') return null;

 // Never allow the dev deployment itself to act as a production authorization server.
 if (String(env?.DEV_SITE || '') === '1' || (u.origin !== 'https://deepchuni.xyz' && !(['127.0.0.1','localhost','prod.test'].includes(u.hostname) && env?.DEV_HANDOFF_TEST_ORIGIN))) {
  return json({ error: '该接口仅在正式站可用' }, 403, { 'Cache-Control': 'no-store' });
 }

 requireDB(env);
 const target = devHandoffTarget(env, u);

 if (path === '/api/dev-handoff/exchange') {
  if (method !== 'POST') return json({ error: '不支持的请求方法' }, 405, { 'Cache-Control': 'no-store' });
  if (request.headers.get('Sec-Fetch-Site') === 'cross-site') {
   return json({ error: '不允许跨站浏览器直接调用交换接口' }, 403, { 'Cache-Control': 'no-store' });
  }
  if (request.headers.has('Origin') || request.headers.has('Cookie')) return json({error:'仅允许服务端交换'},403);
  const b = await body(request, 4096);
  const code = String(b?.code || '').trim();
  const verifier = String(b?.code_verifier || '').trim();
  if (!DEV_HANDOFF_CODE_RE.test(code) || !DEV_HANDOFF_VERIFIER_RE.test(verifier)) {
   await rateAuth(request, env, 'dev-handoff-exchange');
   return json({ error: '授权码或 PKCE 校验参数无效' }, 400, { 'Cache-Control': 'no-store' });
  }
  const ctxKey = DEV_HANDOFF_CTX_PREFIX + await hash(code);
  const row = await env.DB.prepare(
   'DELETE FROM qq_bot_contexts149 WHERE qq_id=? AND expires_at>? RETURNING spec'
  ).bind(ctxKey, Date.now()).first();
  if (!row?.spec) {
   await rateAuth(request, env, 'dev-handoff-exchange');
   return json({ error: '授权码无效、已过期或已被使用' }, 401, { 'Cache-Control': 'no-store' });
  }
  let spec = null;
  try { spec = JSON.parse(row.spec); } catch { spec = null; }
  if (!spec?.userId || !DEV_HANDOFF_CHALLENGE_RE.test(String(spec.codeChallenge || ''))) {
   return json({ error: '授权上下文无效' }, 401, { 'Cache-Control': 'no-store' });
  }
  const computed = await devHandoffPkceS256(verifier);
  if (!equal(computed, String(spec.codeChallenge))) {
   await rateAuth(request, env, 'dev-handoff-exchange');
   return json({ error: 'PKCE 校验未通过' }, 401, { 'Cache-Control': 'no-store' });
  }
  // A valid grant already passed approval throttling. Do not group successes by Worker egress IP.
  const snapshot = await buildDevHandoffSnapshot(spec.userId, spec.approvedSources, env);
  const text = JSON.stringify(snapshot);
  if (encoder.encode(text).byteLength > DEV_HANDOFF_MAX_TOTAL_BYTES) throw new AppError('快照超出容量',413,'SNAPSHOT_LIMIT');
  return new Response(text,{headers:{...security,'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','Referrer-Policy':'no-referrer'}});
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
  const csrf = user ? (await handoffConsent(request,user,state,codeChallenge,sources)).csrf : '';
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
  const cookieCsrf = devHandoffReadCookie(request, u.protocol==='https:'?'__Host-dc_dev_auth_csrf':'dc_dev_auth_csrf');
  const sources = await listDevHandoffSourceSummaries(user,env);
  const {csrf:nextCsrf,sourceList} = await handoffConsent(request,user,state,codeChallenge,sources);
  if (!DEV_HANDOFF_CSRF_RE.test(formCsrf) || !equal(formCsrf,nextCsrf) || !equal(formCsrf,cookieCsrf)) {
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
  ).bind(ctxKey, JSON.stringify({ userId: user.id, codeChallenge, approvedSources:includeScores?sourceList:null, createdAt: now }), now + DEV_HANDOFF_CODE_TTL_MS).run();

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
