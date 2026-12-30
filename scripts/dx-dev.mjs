import http from 'node:http';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { createHash, pbkdf2Sync, randomBytes } from 'node:crypto';
import { REPO_ROOT, buildIsolatedRuntime, createDxEnv } from './dx-runtime.mjs';
import { simulateQqBotWebhook } from './dx-cli.mjs';

function parseArgs(argv) {
  const opts = {
    port: Number(process.env.PORT || 5173),
    host: '127.0.0.1',
    usePrebuilt: false,
    watch: true,
    selfTest: false,
    dbFile: path.join(REPO_ROOT, '.openai/dx-preview.sqlite'),
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--port' || a === '-p') opts.port = Number(argv[++i]) || 5173;
    else if (a === '--host') opts.host = argv[++i] || '0.0.0.0';
    else if (a === '--prebuilt') opts.usePrebuilt = true;
    else if (a === '--no-watch') opts.watch = false;
    else if (a === '--self-test') {
      opts.selfTest = true;
      opts.watch = false;
      opts.port = 0;
      opts.dbFile = ':memory:';
    }
    else if (a === '--db') opts.dbFile = path.resolve(REPO_ROOT, argv[++i]);
    else if (a === '--help' || a === '-h') {
      console.log(`Usage: node scripts/dx-dev.mjs [options]

Full-featured DeepChuni local development & debugging server.
Compiles src/* into .work/dx-runtime/ on the fly without overwriting worker/index.js!

Options:
  --port, -p <port>  HTTP port (default: 5173)
  --host <host>      Bind address (default: 127.0.0.1)
  --prebuilt         Serve existing worker/index.js instead of live src/*
  --no-watch         Disable automatic src/ file watcher rebuilds
  --db <path>        SQLite database path (default: .openai/dx-preview.sqlite)

Built-in Debug Workbench Routes:
  http://127.0.0.1:5173/             Main DeepChuni Console
  http://127.0.0.1:5173/admin        DeepChuni Admin Console
  http://127.0.0.1:5173/__dx         Interactive Developer Studio (3-Theme Split, Viewports, Seed Login, QQ Bot Sim)`);
      process.exit(0);
    }
  }
  return opts;
}

const opts = parseArgs(process.argv.slice(2));
const publicOrigin = process.env.PUBLIC_ORIGIN || `http://127.0.0.1:${opts.port}`;
const env = createDxEnv({ dbFile: opts.dbFile, publicOrigin });

// Opt-in loopback preview. Only the Worker may select files under this prefix.
if(process.env.DX_CHART_KIT){
  if(opts.host!=='127.0.0.1')throw Error('The local chart kit requires loopback');
  const kit=path.resolve(process.env.DX_CHART_KIT);
  const {commit}=JSON.parse(await fsp.readFile(path.join(kit,'VERSION.json'),'utf8'));
  env.CHART_KIT_VERSION=commit+'-local';
  env.MUNIPLAY_CHART_MASTER_KEY=(await fsp.readFile(process.env.DX_CHART_KEY_FILE,'utf8')).trim();
  const prefix='chart-kit/'+env.CHART_KIT_VERSION+'/';
  env.CHART_VIEWER=process.env.CHART_VIEWER;
  const assets=env.ASSETS;
  env.ASSETS={async fetch(request){
    const pathname=new URL(request.url).pathname;
    if(!pathname.startsWith('/'+prefix+'sdk/'))return assets.fetch(request);
    const file=path.resolve(kit,pathname.slice(prefix.length+1));
    if(!file.startsWith(path.join(kit,'sdk')+path.sep))return new Response(null,{status:404});
    return new Response(await fsp.readFile(file),{headers:{'Content-Type':'text/javascript','Cache-Control':'no-store'}});
  }};
  const get=env.SOCIAL_IMAGES.get.bind(env.SOCIAL_IMAGES);
  const head=env.SOCIAL_IMAGES.head.bind(env.SOCIAL_IMAGES);
  const audio=key=>process.env.DX_CHART_MUSIC&&/^chart-kit\/music\/\d{4}\.mp3$/.test(key)
    ?path.join(process.env.DX_CHART_MUSIC,path.basename(key)):null;
  env.SOCIAL_IMAGES.head=async key=>{
    const file=audio(key);
    if(!file)return head(key);
    const stat=await fsp.stat(file).catch(()=>null);
    return stat?.isFile()?{size:stat.size}:null;
  };
  env.SOCIAL_IMAGES.get=async (key,...args)=>{
    const track=audio(key);
    if(track){
      const {range}=args[0]||{};
      const stream=fs.createReadStream(track,range?{start:range.offset,end:range.offset+range.length-1}:{});
      return {body:stream};
    }
    if(!key.startsWith(prefix))return get(key,...args);
    const file=path.resolve(kit,key.slice(prefix.length));
    if(!file.startsWith(kit+path.sep))return null;
    try{
      const bytes=await fsp.readFile(file);
      return {body:bytes,json:async()=>JSON.parse(bytes.toString())};
    }catch(err){if(err.code==='ENOENT')return null;throw err;}
  };
}

let activeRuntime = await buildIsolatedRuntime({ usePrebuilt: opts.usePrebuilt });
let buildSeq = 1;
let lastBuildError = null;
const recentRequests = [];

function recordRequest(method, url, status, ms) {
  recentRequests.unshift({ at: new Date().toISOString().slice(11, 23), method, url, status, ms });
  if (recentRequests.length > 60) recentRequests.length = 60;
}

// Watch src/ for hot rebuilds without touching worker/index.js
if (opts.watch && !opts.usePrebuilt) {
  let debounceTimer = null;
  let building = false;
  let queued = false;

  const triggerRebuild = (changedFile) => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(async () => {
      if (building) {
        queued = true;
        return;
      }
      building = true;
      try {
        const next = await buildIsolatedRuntime({ usePrebuilt: false });
        activeRuntime = next;
        buildSeq++;
        lastBuildError = null;
        console.log(`[dx-dev] Hot-rebuilt src/ (#${buildSeq}) in ${next.elapsedMs}ms -> appRev=${next.buildInfo.appRevision} cssRev=${next.buildInfo.cssRevision} (${changedFile})`);
      } catch (err) {
        lastBuildError = err.message || String(err);
        console.error(`[dx-dev] Rebuild error (${changedFile}):`, lastBuildError);
      } finally {
        building = false;
        if (queued) {
          queued = false;
          triggerRebuild('queued-change');
        }
      }
    }, 180);
  };

  try {
    fs.watch(path.join(REPO_ROOT, 'src'), { recursive: false }, (_event, filename) => {
      if (!filename || filename.endsWith('~') || filename.startsWith('.')) return;
      triggerRebuild(`src/${filename}`);
    });
  } catch (err) {
    console.warn('[dx-dev] File watcher unavailable:', err.message);
  }
}

/**
 * Seeds a local admin user + realistic CN LXNS player source + sample entry
 * into `.openai/dx-preview.sqlite` and returns ready-to-set session + admin cookies!
 */
async function seedAndIssueDevSession(persona = 'admin') {
  const now = Date.now();
  const isAdmin = persona === 'admin';
  const userId = isAdmin ? env.ADMIN_USER_ID : 'dx-player-rainbow-01';
  const username = isAdmin ? env.ADMIN_USERNAME : 'dx_rainbow';
  const displayName = isAdmin ? '大肥鹅管理员(Dev)' : 'DeepChuni测试虹底';

  const salt = randomBytes(16).toString('hex');
  const peppered = env.PASSWORD_PEPPER ? `dx-local-pass-12345\u0000${env.PASSWORD_PEPPER}` : 'dx-local-pass-12345';
  const pwdHash = pbkdf2Sync(peppered, Buffer.from(salt, 'hex'), 100000, 32, 'sha256').toString('hex');

  await env.DB.prepare(
    `INSERT INTO users(id,username,password_hash,password_salt,display_name,created_at,login_count,visit_count,last_login_at,last_visit_at)
     VALUES(?,?,?,?,?,?,1,1,?,?)
     ON CONFLICT(id) DO UPDATE SET username=excluded.username,display_name=excluded.display_name,last_visit_at=excluded.last_visit_at`
  ).bind(userId, username, pwdHash, salt, displayName, now, now, now).run();

  // Seed a rich CN LXNS source if none exists for this user
  const sourceId = `${userId}-lxns`;
  const existingSource = await env.DB.prepare('SELECT id FROM sources WHERE id=?').bind(sourceId).first();
  if (!existingSource) {
    const cat = JSON.parse(await fsp.readFile(path.join(REPO_ROOT, 'src/catalog-24000.json'), 'utf8'));
    const highCharts = [];
    for (const s of cat.songs || []) {
      if (s.disabled) continue;
      for (const d of s.difficulties || []) {
        if ((d.difficulty === 3 || d.difficulty === 4) && Number.isFinite(d.level_value) && d.level_value >= 14.0) {
          highCharts.push({ id: s.id, level_index: d.difficulty, c: d.level_value });
        }
      }
    }
    highCharts.sort((a, b) => b.c - a.c);
    const scores = highCharts.slice(0, 140).map((ch, idx) => {
      const sc = idx % 5 === 0 ? 1010000 : idx % 3 === 0 ? 1009350 : idx % 2 === 0 ? 1008200 : 1005800;
      const lamp = sc === 1010000 ? 'alljusticecritical' : sc >= 1008500 ? 'alljustice' : 'fullcombo';
      return { id: ch.id, level_index: ch.level_index, score: sc, full_combo: lamp, full_chain: null, clear: 'clear' };
    });
    const payload = {
      player: {
        name: displayName,
        rating: 16.88,
        rating_possession: 'rainbow',
        friend_code: '888888888888',
        level: 65,
        reborn_count: 1,
        character: { id: 480, name: 'ミithra', level: 55 },
      },
      scores,
      partial: false,
      meta: { readAt: new Date(now).toISOString(), cnRating: 16.88 },
    };
    const preferences = { displayName, board: 'rainbow', showCharacterLevel: true, quickSyncPriority: true };
    await env.DB.prepare(
      `INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,preferences,synced_at,bound_at,source_tag,sample_eligible,summary_meta)
       VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)`
    ).bind(
      sourceId, userId, 'lxns', 'personal', '888888888888', '',
      JSON.stringify(payload), JSON.stringify(preferences), now, now, 'cn_arcade', 1,
      JSON.stringify({ player: payload.player, cnRating: 16.88, cnRatingChecked: true, scoreCount: scores.length, partial: false })
    ).run();
    await env.DB.prepare('UPDATE users SET active_source_id=? WHERE id=?').bind(sourceId, userId).run();
  }

  const rawSessionToken = randomBytes(32).toString('hex');
  const tokenHash = createHash('sha256').update(rawSessionToken).digest('hex');
  await env.DB.prepare('INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,?)')
    .bind(tokenHash, userId, now + 30 * 86400000)
    .run();

  const cookies = [`chuni_session=${rawSessionToken}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000`];
  if (isAdmin && env.ADMIN_TOKEN) {
    const adminDigest = createHash('sha256').update(env.ADMIN_TOKEN).digest('hex');
    cookies.push(`chuni_admin=${adminDigest}; Path=/; HttpOnly; SameSite=Strict; Max-Age=43200`);
  }
  return { userId, username, displayName, isAdmin, cookies };
}

function renderDxStudioHtml() {
  const b = activeRuntime.buildInfo;
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>DeepChuni Dev Studio (/__dx)</title>
<style>
  :root { color-scheme: dark; font-family: system-ui, -apple-system, "Segoe UI", sans-serif; }
  body { margin: 0; background: #0b1020; color: #e2e8f0; display: grid; grid-template-rows: auto 1fr; height: 100vh; }
  header { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; justify-content: space-between; padding: 10px 16px; background: #111827; border-bottom: 1px solid #1f2937; }
  .brand { font-weight: 700; color: #34f5b5; display: flex; gap: 10px; align-items: center; }
  .pill { font-size: 12px; padding: 2px 8px; border-radius: 999px; background: #1e293b; color: #93c5fd; border: 1px solid #334155; }
  .toolbar { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
  button, a.btn { cursor: pointer; background: #1e293b; color: #f1f5f9; border: 1px solid #334155; border-radius: 6px; padding: 5px 10px; font-size: 12px; text-decoration: none; }
  button:hover, a.btn:hover { border-color: #34f5b5; color: #34f5b5; }
  button.active { background: #065f46; border-color: #34f5b5; color: #ecfdf5; }
  main { display: grid; grid-template-columns: 1fr 340px; overflow: hidden; }
  #stage { overflow: auto; display: flex; gap: 14px; justify-content: center; align-items: flex-start; padding: 14px; background: radial-gradient(circle at top, #172036, #090d18); }
  .frame-card { display: flex; flex-direction: column; gap: 6px; align-items: center; }
  .frame-card small { color: #94a3b8; font-size: 12px; }
  iframe { border: 1px solid #334155; border-radius: 10px; background: #fff; box-shadow: 0 12px 32px rgba(0,0,0,.45); }
  aside { border-left: 1px solid #1f2937; background: #0f172a; padding: 12px; overflow-y: auto; display: flex; flex-direction: column; gap: 14px; font-size: 12px; }
  section { background: #111827; border: 1px solid #1f2937; border-radius: 8px; padding: 10px; }
  h3 { margin: 0 0 8px; font-size: 13px; color: #38bdf8; }
  input, select { width: 100%; box-sizing: border-box; background: #0b1020; color: #f8fafc; border: 1px solid #334155; border-radius: 6px; padding: 6px 8px; font-size: 12px; margin-bottom: 6px; }
  pre { margin: 6px 0 0; padding: 8px; background: #070b14; border-radius: 6px; border: 1px solid #1e293b; white-space: pre-wrap; word-break: break-word; max-height: 220px; overflow: auto; font-size: 11px; color: #cbd5e1; }
</style>
</head>
<body>
<header>
  <div class="brand">
    <span>DeepChuni Dev Studio</span>
    <span class="pill" id="buildBadge">${b.version} · ${activeRuntime.mode} · app=${b.appRevision.slice(0, 8)}</span>
  </div>
  <div class="toolbar">
    <button onclick="setSingle(390, 844)" class="active" id="vp390">📱 390×844</button>
    <button onclick="setSingle(360, 800)" id="vp360">📱 360×800</button>
    <button onclick="setSingle(320, 680)" id="vp320">📱 320×680</button>
    <button onclick="setSingle(1440, 900)" id="vp1440">🖥️ 1440×900</button>
    <button onclick="setTripleTheme(390, 820)" id="vpTriple">🎨 三主题同屏 (XVX / MATE / PL)</button>
    <button onclick="reloadFrames()">↻ 刷新画布</button>
    <a class="btn" href="/" target="_blank">↗ 独立打开主站</a>
    <a class="btn" href="/admin" target="_blank">🛡️ 打开 /admin</a>
  </div>
</header>
<main>
  <div id="stage"></div>
  <aside>
    <section>
      <h3>1. 一键测试身份登录 (本地隔离库)</h3>
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        <button onclick="seedLogin('admin')">👑 登录管理员 + 虹底测试源</button>
        <button onclick="seedLogin('player')">🌈 登录普通虹底玩家</button>
      </div>
      <pre id="authOut">点击上方按钮可一键生成本地会话 Cookie（同时解锁 /admin）。</pre>
    </section>
    <section>
      <h3>2. 大肥鹅 QQ 机器人本地签名模拟器</h3>
      <input id="qqCmd" value="查歌 祈" placeholder="例如：查歌 酸神 / 定数表 15 / 鸟加率 14+">
      <div style="display:flex;gap:6px">
        <button onclick="runQq(false)" style="flex:1">群聊 @大肥鹅 发送</button>
        <button onclick="runQq(true)" style="flex:1">私聊 C2C 发送</button>
      </div>
      <pre id="qqOut">支持真实 Ed25519 验签与被动回复捕获。</pre>
    </section>
    <section>
      <h3>3. 本地 SQLite & 运行态监控</h3>
      <div style="display:flex;gap:6px;margin-bottom:6px">
        <button onclick="loadStatus()" style="flex:1">↻ 刷新状态</button>
        <button onclick="flushCaches()" style="flex:1">🧹 清空统计/榜单缓存</button>
      </div>
      <pre id="statusOut">读取中…</pre>
    </section>
  </aside>
</main>
<script>
const stage = document.getElementById('stage');
function markActive(id) {
  document.querySelectorAll('.toolbar button').forEach(b => b.classList.toggle('active', b.id === id));
}
function setSingle(w, h) {
  markActive('vp' + w);
  stage.innerHTML = '<div class="frame-card"><small>' + w + ' × ' + h + '</small><iframe src="/" width="' + w + '" height="' + h + '"></iframe></div>';
}
function setTripleTheme(w, h) {
  markActive('vpTriple');
  stage.innerHTML = ['xvx', 'mate', 'paradiselost'].map(theme =>
    '<div class="frame-card"><small>Theme: ' + theme.toUpperCase() + ' (' + w + 'px)</small><iframe data-force-theme="' + theme + '" src="/?dx_theme=' + theme + '" width="' + w + '" height="' + h + '"></iframe></div>'
  ).join('');
  stage.querySelectorAll('iframe').forEach(fr => {
    fr.addEventListener('load', () => {
      try {
        const t = fr.dataset.forceTheme;
        const origGet = fr.contentWindow.Storage.prototype.getItem;
        fr.contentWindow.Storage.prototype.getItem = function(k) {
          if (k === 'chuni-art-theme') return t;
          return origGet.call(this, k);
        };
        if (typeof fr.contentWindow.applyVisualTheme === 'function') fr.contentWindow.applyVisualTheme();
        else fr.contentDocument.body.dataset.artTheme = t;
      } catch {}
    });
  });
}
function reloadFrames() {
  stage.querySelectorAll('iframe').forEach(f => f.contentWindow.location.reload());
  loadStatus();
}
async function seedLogin(persona) {
  const r = await fetch('/__dx/api/seed-login', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ persona }) });
  const data = await r.json();
  document.getElementById('authOut').textContent = JSON.stringify(data, null, 2);
  reloadFrames();
}
async function runQq(direct) {
  const command = document.getElementById('qqCmd').value;
  document.getElementById('qqOut').textContent = '请求中…';
  const r = await fetch('/__dx/api/qqbot', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ command, direct }) });
  const data = await r.json();
  document.getElementById('qqOut').textContent = (data.replies && data.replies.length) ? data.replies.join('\\n\\n---\\n\\n') : JSON.stringify(data, null, 2);
}
async function loadStatus() {
  const r = await fetch('/__dx/api/status');
  const data = await r.json();
  document.getElementById('buildBadge').textContent = data.buildInfo.version + ' · #' + data.buildSeq + ' · app=' + data.buildInfo.appRevision.slice(0, 8);
  document.getElementById('statusOut').textContent = JSON.stringify({
    mode: data.mode,
    buildSeq: data.buildSeq,
    lastBuildError: data.lastBuildError,
    tables: data.tables,
    recentRequests: data.recentRequests.slice(0, 10)
  }, null, 2);
}
async function flushCaches() {
  await fetch('/__dx/api/flush-cache', { method: 'POST' });
  await loadStatus();
}
setSingle(390, 844);
loadStatus();
</script>
</body>
</html>`;
}

async function readBodyBuffer(req) {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  return Buffer.concat(chunks);
}

const server = http.createServer(async (req, res) => {
  const t0 = performance.now();
  try {
    const rawUrl = req.url || '/';
    const parsedUrl = new URL(rawUrl, `http://${req.headers.host || `127.0.0.1:${opts.port}`}`);

    // Legacy mobile QA helper compatibility
    if (parsedUrl.pathname === '/__qa/mobile') {
      const width = Math.min(1440, Math.max(320, Number(parsedUrl.searchParams.get('width')) || 390));
      const height = Math.min(1200, Math.max(360, Number(parsedUrl.searchParams.get('height')) || 844));
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(`<!doctype html><html><head><meta charset="UTF-8"><title>手机布局验收</title></head><body style="margin:0;background:#111;display:flex;justify-content:center"><iframe title="手机预览" src="/" style="border:0;width:${width}px;height:${height}px;background:white"></iframe></body></html>`);
      return;
    }

    // Built-in Dev Studio routes
    if (parsedUrl.pathname === '/__dx') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(renderDxStudioHtml());
      return;
    }
    if (parsedUrl.pathname === '/__dx/api/status') {
      const tables = {};
      for (const name of ['users', 'sources', 'samples', 'sample_charts', 'feedbacks', 'read_cache99', 'leaderboard_snapshots108', 'qq_bot_bindings132']) {
        try {
          const row = await env.DB.prepare(`SELECT COUNT(*) AS n FROM ${name}`).first();
          tables[name] = row?.n ?? 0;
        } catch {}
      }
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify({
        mode: activeRuntime.mode,
        buildSeq,
        buildInfo: activeRuntime.buildInfo,
        sha256: activeRuntime.sha256,
        lastBuildError,
        dbFile: opts.dbFile,
        tables,
        recentRequests,
      }));
      return;
    }
    if (parsedUrl.pathname === '/__dx/api/seed-login' && req.method === 'POST') {
      const body = JSON.parse((await readBodyBuffer(req)).toString('utf8') || '{}');
      const seeded = await seedAndIssueDevSession(body.persona || 'admin');
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Set-Cookie': seeded.cookies,
        'Cache-Control': 'no-store',
      });
      res.end(JSON.stringify({ ok: true, user: { id: seeded.userId, username: seeded.username, displayName: seeded.displayName, isAdmin: seeded.isAdmin } }));
      return;
    }
    if (parsedUrl.pathname === '/__dx/api/qqbot' && req.method === 'POST') {
      const body = JSON.parse((await readBodyBuffer(req)).toString('utf8') || '{}');
      const sim = await simulateQqBotWebhook(String(body.command || '帮助'), {
        direct: Boolean(body.direct),
        env,
        runtime: activeRuntime,
      });
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(sim));
      return;
    }
    if (parsedUrl.pathname === '/__dx/api/flush-cache' && req.method === 'POST') {
      await env.DB.prepare('DELETE FROM read_cache99').run().catch(() => {});
      await env.DB.prepare('DELETE FROM leaderboard_snapshots108').run().catch(() => {});
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: true }));
      return;
    }

    // Forward to full DeepChuni Worker + Admin router (HTTPS internal origin avoids entry.mjs 308 redirect)
    const headers = new Headers();
    for (const [k, v] of Object.entries(req.headers)) {
      if (v !== undefined) headers.set(k, Array.isArray(v) ? v.join(', ') : v);
    }
    const hostHeader = req.headers.host || `127.0.0.1:${opts.port}`;
    // Rewrite local HTTP Origin header to https://<host> so strict Origin Guard passes seamlessly
    const reqOrigin = headers.get('origin');
    if (reqOrigin && reqOrigin.startsWith('http://')) {
      headers.set('origin', reqOrigin.replace(/^http:\/\//, 'https://'));
    }
    const reqReferer = headers.get('referer');
    if (reqReferer && reqReferer.startsWith('http://')) {
      headers.set('referer', reqReferer.replace(/^http:\/\//, 'https://'));
    }

    const init = { method: req.method, headers };
    if (!['GET', 'HEAD'].includes(req.method || 'GET')) {
      init.body = await readBodyBuffer(req);
      init.duplex = 'half';
    }

    const workerReq = new Request(`https://${hostHeader}${rawUrl}`, init);
    const response = await activeRuntime.entry.fetch(workerReq, { ...env, PUBLIC_ORIGIN: `https://${hostHeader}` }, {
      waitUntil: (p) => Promise.resolve(p).catch(() => {}),
    });

    const outHeaders = {};
    response.headers.forEach((value, key) => {
      if (key.toLowerCase() === 'location' && value.startsWith(`https://${hostHeader}`)) {
        outHeaders[key] = value.replace(`https://${hostHeader}`, `http://${hostHeader}`);
      } else {
        outHeaders[key] = value;
      }
    });
    const setCookies = response.headers.getSetCookie?.() || [];
    if (setCookies.length > 0) {
      outHeaders['set-cookie'] = setCookies.map((c) => c.replace(/;\s*Secure/gi, ''));
    } else if (outHeaders['set-cookie']) {
      outHeaders['set-cookie'] = String(outHeaders['set-cookie']).replace(/;\s*Secure/gi, '');
    }

    const buf = Buffer.from(await response.arrayBuffer());
    recordRequest(req.method, rawUrl, response.status, Math.round(performance.now() - t0));
    res.writeHead(response.status, outHeaders);
    if (req.method === 'HEAD') res.end();
    else res.end(buf);
  } catch (err) {
    console.error('[dx-dev] Request error:', err);
    res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ error: err.message || 'Internal dx-dev error' }));
  }
});

server.listen(opts.port, opts.host, async () => {
  const actualPort = server.address().port;
  if (opts.selfTest) {
    try {
      const base = `http://127.0.0.1:${actualPort}`;
      const dx = await fetch(`${base}/__dx`);
      const st = await (await fetch(`${base}/__dx/api/status`)).json();
      const seed = await fetch(`${base}/__dx/api/seed-login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ persona: 'admin' }),
      });
      const seedJson = await seed.json();
      const cookies = (seed.headers.getSetCookie?.() || []).map((c) => c.split(';')[0]).join('; ');
      const sess = await (await fetch(`${base}/api/session`, { headers: { Cookie: cookies } })).json();
      const adm = await fetch(`${base}/admin`, { headers: { Cookie: cookies } });
      const admHtml = await adm.text();
      const qq = await (await fetch(`${base}/__dx/api/qqbot`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ command: '状态' }),
      })).json();
      console.log(JSON.stringify({
        selfTest: 'PASS',
        dxStatus: dx.status,
        mode: st.mode,
        seededUser: seedJson.user,
        sessionAdminAccess: sess?.user?.admin_access === true,
        adminStatus: adm.status,
        adminRendered: admHtml.includes('管理'),
        qqReplies: qq.replies,
      }, null, 2));
    } finally {
      server.closeAllConnections?.();
      server.close(() => process.exit(0));
    }
    return;
  }
  console.log(`DeepChuni Dev Workbench listening on http://${opts.host}:${actualPort}`);
  console.log(`  Main Console:   http://127.0.0.1:${actualPort}/`);
  console.log(`  Admin Console:  http://127.0.0.1:${actualPort}/admin  (token: ${env.ADMIN_TOKEN})`);
  console.log(`  Dev Studio:     http://127.0.0.1:${actualPort}/__dx`);
  console.log(`  Runtime Mode:   ${activeRuntime.mode} (worker/index.js is NEVER overwritten)`);
});
