#!/usr/bin/env node
// Player lab: the current working tree (candidate) next to a pinned baseline, both running the real
// site for the same simulated player. See tools/player-lab/README.md.
//
//   npm run dx:lab                      start (http://127.0.0.1:5190)
//   npm run dx:lab -- --base <ref>      pin another baseline
//   npm run dx:lab -- feedback          print the feedback saved so far
import http from 'node:http';
import { spawn, execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, watch, writeFileSync, renameSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { REPO_ROOT } from '../../scripts/dx-runtime.mjs';
import { prepareSide } from '../../scripts/dx-style-golden.mjs';
import { THEMES, VIEWPORTS } from '../../scripts/dx-style-golden-pages.mjs';
import { FAULTS, GOALS, MERGES, PRESETS, REGIONS, SOURCE_KINDS, normalizePlayer } from './players.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const RM = { recursive: true, force: true, maxRetries: 5, retryDelay: 300 };
const LABELS = { base: '基线', next: '候选' };
const COOKIE_PREFIX = { base: 'labbase_', next: 'labnext_' };

function parseArgs(argv) {
  const opts = { port: 5190, host: '127.0.0.1', base: null, watch: true, dir: path.join(REPO_ROOT, '.work/lab'), command: 'serve' };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--port' || a === '-p') opts.port = Number(argv[++i]);
    else if (a === '--host') opts.host = argv[++i];
    else if (a === '--base') opts.base = argv[++i];
    else if (a === '--dir') opts.dir = path.resolve(argv[++i]);
    else if (a === '--no-watch') opts.watch = false;
    else if (a === 'feedback') opts.command = 'feedback';
    else if (a === '--help' || a === '-h') opts.command = 'help';
    else throw new Error('未知参数：' + a);
  }
  if (!Number.isInteger(opts.port) || opts.port < 1024 || opts.port > 65533) throw new Error('--port 需要 1024–65533');
  return opts;
}

const git = (...args) => execFileSync('git', args, { cwd: REPO_ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const readJSON = (file, fallback) => { try { return JSON.parse(readFileSync(file, 'utf8')); } catch { return fallback; } };
function writeJSON(file, value) { mkdirSync(path.dirname(file), { recursive: true }); writeFileSync(file + '.tmp', JSON.stringify(value, null, 2) + '\n'); renameSync(file + '.tmp', file); }

export function feedbackText(item) {
  const c = item.context || {}, p = c.player || {};
  const side = (s) => (s ? `${s.version || '?'} · ${s.sha || '工作区'}${s.dirty ? '（含未提交改动）' : ''} · rev ${s.rev || '?'}` : '—');
  return [
    `## ${item.id}  [${item.status || 'open'}]`, '', item.text, '',
    `- 时间：${item.at}`,
    `- 位置：${LABELS[c.side] || '两侧'} · ${c.page?.tab || '—'}${c.page?.dialogs?.length ? ' › ' + c.page.dialogs.join(' › ') : ''}${c.page?.element ? ` · 元素 ${c.page.element}` : ''}`,
    `- 玩家：${p.name || '游客'}（${p.id || 'guest'}，第 ${p.step ?? 0} 次游玩后）· ${p.region || ''} · ${(p.sources || []).map((s) => s.kind).join(' + ') || '无数据源'} · ${p.merge || ''}`,
    `- 画面：${c.viewport || ''} · 主题 ${c.theme || ''}`,
    `- 基线：${side(c.base)}`, `- 候选：${side(c.next)}`,
    ...(c.page?.errors?.length ? ['- 页面错误：' + c.page.errors.join('；')] : []),
    ...(c.page?.failed?.length ? ['- 失败请求：' + c.page.failed.join('；')] : []),
    `- 复现：${c.link ? c.link + '&fb=' + item.id : ''}`, '',
  ].join('\n');
}

function printFeedback(dir) {
  const files = existsSync(path.join(dir, 'feedback')) ? readdirSync(path.join(dir, 'feedback')).filter((f) => f.endsWith('.json')).sort() : [];
  console.log(files.length ? files.map((f) => feedbackText(readJSON(path.join(dir, 'feedback', f), {}))).join('\n') : '还没有反馈。');
}

// ---------- the two site processes ----------

function startSite(build, side, dirs) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ['--optimize-for-size', path.join(HERE, 'site.mjs'), build.appFile, build.root, path.join(dirs.data, side + '.sqlite'), dirs.world, ...(dirs.formulas ? [dirs.formulas] : [])], { stdio: ['pipe', 'pipe', 'pipe'] });
    let out = '', err = '', ready = false;
    const exited = new Promise((done) => child.once('exit', done));
    child.stderr.on('data', (d) => { err = (err + d).slice(-4000); });
    child.stdout.on('data', (d) => {
      if (ready) return;
      out += d;
      const line = out.split('\n').find((l) => l.startsWith('{"port"'));
      if (line) { ready = true; resolve({ port: JSON.parse(line).port, child, exited, stop: () => { child.kill(); return exited; } }); }
    });
    child.on('exit', (code) => { if (!ready) reject(new Error(`站点进程退出（${code}）：${err.trim().slice(-600)}`)); });
  });
}

const siteFetch = (site, pathname, init = {}) => fetch(`http://127.0.0.1:${site.port}${pathname}`, { redirect: 'manual', ...init, headers: { 'x-lab-host': '127.0.0.1', ...(init.headers || {}) } });
async function siteCall(site, method, name, input) {
  const query = method === 'GET' && input ? '?' + new URLSearchParams(input) : '';
  const res = await fetch(`http://127.0.0.1:${site.port}/__site/${name}${query}`, { method, ...(method === 'POST' ? { body: JSON.stringify(input || {}) } : {}) });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error || '站点进程返回 ' + res.status);
  return data;
}

// A build is usable only when the page loads, its scripts parse and the catalogue answers.
async function checkSite(site) {
  const page = await siteFetch(site, '/');
  const html = await page.text();
  if (page.status !== 200 || !/<html/i.test(html)) throw new Error('首页返回 ' + page.status);
  const scripts = [...html.matchAll(/<script[^>]+src="([^"]+)"/g)].map((m) => m[1]).filter((s) => s.startsWith('/'));
  if (!scripts.length) throw new Error('首页没有脚本');
  for (const src of scripts) {
    const res = await siteFetch(site, src.replaceAll('&amp;', '&'));
    if (res.status !== 200) throw new Error(`${src} 返回 ${res.status}`);
    try { new vm.Script(await res.text(), { filename: src.split('?')[0] }); } catch (e) { throw new Error(e.stack.split('\n').slice(0, 5).map((l) => l.slice(0, 200)).join('\n')); }
  }
  const cat = await siteFetch(site, '/api/catalog/query?region=cn&constantVersion=24527');
  if (cat.status !== 200) throw new Error('曲库返回 ' + cat.status);
  return (await (await siteFetch(site, '/api/build')).json());
}

// ---------- lab ----------

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.command === 'help') { console.log(readFileSync(path.join(HERE, 'README.md'), 'utf8')); return; }
  if (opts.command === 'feedback') return printFeedback(opts.dir);

  const dirs = { world: path.join(opts.dir, 'world'), data: path.join(opts.dir, 'data'), builds: path.join(opts.dir, 'builds'), feedback: path.join(opts.dir, 'feedback') };
  for (const d of Object.values(dirs)) mkdirSync(d, { recursive: true });
  const configFile = path.join(opts.dir, 'config.json'), playersFile = path.join(dirs.world, 'players.json');
  const config = readJSON(configFile, {});

  const sides = {
    base: { site: null, info: null, status: 'starting', error: null },
    next: { site: null, info: null, status: 'starting', error: null },
  };
  const net = { delay: 0, fail: '' }; // simulated weak network, applied to both sides
  const listeners = new Set();
  const customs = readJSON(playersFile, null);
  let players = customs ? customs.map(normalizePlayer) : PRESETS.map(normalizePlayer);
  for (const preset of PRESETS) if (!players.some((p) => p.id === preset.id)) players.push(normalizePlayer(preset));
  const savePlayers = () => { writeJSON(playersFile, players); broadcast(); };

  const publicSide = (s) => ({ status: s.status, error: s.error, info: s.info });
  const state = () => ({
    base: publicSide(sides.base), next: publicSide(sides.next), players, net, ports: { base: opts.port + 1, next: opts.port + 2 },
    options: { goals: Object.fromEntries(Object.entries(GOALS).map(([k, v]) => [k, v.label])), regions: REGIONS, merges: MERGES, faults: FAULTS, kinds: SOURCE_KINDS, presets: PRESETS.map((p) => p.id), themes: THEMES.map((t) => t.id), viewports: VIEWPORTS },
  });
  function broadcast() { const text = `data: ${JSON.stringify(state())}\n\n`; for (const res of listeners) res.write(text); }

  // Swaps in a new site process only after it passed the checks; the old one keeps serving until then.
  async function activate(side, build, info) {
    const s = sides[side], site = await startSite(build, side, dirs);
    try { info.build = await checkSite(site); } catch (e) { await site.stop(); throw e; }
    const old = s.site;
    s.site = site; s.info = { ...info, version: info.build.version, rev: info.build.appRevision, at: new Date().toISOString() }; s.status = 'ready'; s.error = null;
    delete s.info.build;
    site.child.once('exit', () => { if (s.site === site && !closing) { s.site = null; s.status = 'failed'; s.error = '站点进程意外退出'; broadcast(); } });
    broadcast();
    if (old) setTimeout(() => old.stop(), 3000); // let requests in flight finish
  }

  async function startBase(ref) {
    const sha = git('rev-parse', '--verify', ref + '^{commit}');
    sides.base.status = 'building'; broadcast();
    const dir = path.join(dirs.builds, 'base-' + sha.slice(0, 12)), record = path.join(dir, 'build.json');
    let build = readJSON(record, null);
    if (!build || !existsSync(build.appFile)) { rmSync(dir, RM); build = await prepareSide(sha, dir); writeJSON(record, build); }
    dirs.formulas = build.root;
    await activate('base', build, { ref, sha: sha.slice(0, 9), dirty: false, subject: git('log', '-1', '--format=%s', sha) });
    config.base = sha; writeJSON(configFile, config);
    for (const d of readdirSync(dirs.builds)) if (d.startsWith('base-') && d !== path.basename(dir)) rmSync(path.join(dirs.builds, d), RM);
  }

  let building = false, queued = false, buildNo = 0;
  async function buildNext(reason) {
    if (building) { queued = true; return; }
    building = true;
    const s = sides.next;
    if (s.status !== 'starting') s.status = 'building';
    broadcast();
    const dir = path.join(dirs.builds, `next-${Date.now()}`);
    try {
      const dirty = git('status', '--porcelain', '--', 'src', 'scripts/compose.mjs', 'VERSION.json') !== '';
      const build = await prepareSide(null, dir);
      await activate('next', build, { ref: git('rev-parse', '--abbrev-ref', 'HEAD'), sha: git('rev-parse', '--short=9', 'HEAD'), dirty, subject: git('log', '-1', '--format=%s'), no: ++buildNo });
      console.log(`[lab] 候选版已更新 #${buildNo}（${reason}）`);
      const keep = path.basename(dir);
      setTimeout(() => { for (const d of readdirSync(dirs.builds)) if (d.startsWith('next-') && d < keep) rmSync(path.join(dirs.builds, d), RM); }, 5000);
    } catch (e) {
      rmSync(dir, RM);
      s.error = (e?.message || String(e)).slice(0, 1200);
      s.status = s.site ? 'stale' : 'failed'; // stale: the last working build is still being served
      console.error(`[lab] 候选版构建失败（${reason}），${s.site ? '继续提供上一个可用版本' : '没有可用版本'}：\n${s.error}`);
      broadcast();
    } finally {
      building = false;
      if (queued) { queued = false; buildNext('构建期间又有改动'); }
    }
  }

  // The generator reads the catalogue once, from the baseline, so both sides see the same scores.
  async function prepareWorld() {
    for (const region of Object.keys(REGIONS)) {
      const version = { cn: 24527, jp: 25500, intl: 25000 }[region];
      const res = await siteFetch(sides.base.site, `/api/catalog/query?region=${region}&constantVersion=${version}`);
      if (res.status !== 200) throw new Error(`读取${REGIONS[region]}曲库失败：${res.status}`);
      writeFileSync(path.join(dirs.world, `catalog-${region}.json`), Buffer.from(await res.arrayBuffer()));
    }
  }

  // ---------- pages served on the two site ports ----------

  const mapCookies = (header, prefix) => String(header || '').split(/;\s*/).filter(Boolean).flatMap((c) => {
    if (c.startsWith(prefix)) return [c.slice(prefix.length)];
    return Object.values(COOKIE_PREFIX).some((p) => c.startsWith(p)) || /^chuni_(session|admin)=/.test(c) ? [] : [c];
  }).join('; ');
  const labelCookie = (c, prefix) => prefix + c.replace(/;\s*Secure/gi, '');

  async function enter(side, url, res) {
    const s = sides[side], id = url.searchParams.get('player') || 'guest', theme = THEMES.find((t) => t.id === url.searchParams.get('theme'));
    const next = /^\/(?!\/|\\)/.test(url.searchParams.get('next') || '') ? url.searchParams.get('next') : '/';
    let cookie = '', notes = [];
    if (id !== 'guest') { const r = await siteCall(s.site, 'POST', 'ensure', { id, reset: url.searchParams.get('reset') === '1' }); cookie = r.cookie; notes = r.notes; }
    const boot = { id, storage: theme?.storage || null, reset: url.searchParams.get('reset') === '1', clean: url.searchParams.get('clean') === '1', next, notes, seed: Number(url.searchParams.get('seed')) >>> 0 || 1, tab: url.searchParams.get('tab') || '' };
    res.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store',
      'Set-Cookie': [cookie ? `${COOKIE_PREFIX[side]}${cookie}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000` : `${COOKIE_PREFIX[side]}chuni_session=; Path=/; Max-Age=0`],
    });
    res.end(`<!doctype html><meta charset="utf-8"><title>进入实验室玩家</title><script>window.__labBoot=${JSON.stringify(boot).replaceAll('<', '\\u003c')}</script><script src="/__lab/enter.js"></script>`);
  }

  async function proxy(side, req, res) {
    const s = sides[side], url = new URL(req.url, 'http://lab'), host = req.headers.host;
    try {
      if (url.pathname === '/__lab/agent.js' || url.pathname === '/__lab/enter.js') {
        res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-store' });
        return res.end(readFileSync(path.join(HERE, path.basename(url.pathname))));
      }
      if (!s.site) { res.writeHead(503, { 'Content-Type': 'text/html; charset=utf-8', 'Retry-After': '2' }); return res.end(`<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="2"><p style="font:16px system-ui;padding:24px">${LABELS[side]}版${s.status === 'failed' ? '没有可用的构建' : '正在准备'}…</p>`); }
      if (url.pathname === '/__lab/enter') return await enter(side, url, res);
      const chunks = [];
      for await (const c of req) chunks.push(c);
      const api = url.pathname.startsWith('/api/');
      if (api && net.delay) await new Promise((r) => setTimeout(r, net.delay));
      if (net.fail && url.pathname.startsWith(net.fail)) { res.writeHead(503, { 'Content-Type': 'application/json; charset=utf-8' }); return res.end('{"error":"实验室模拟的接口故障"}'); }
      const headers = { ...req.headers, 'x-lab-host': host, cookie: mapCookies(req.headers.cookie, COOKIE_PREFIX[side]) };
      delete headers.host; delete headers.connection; delete headers['content-length']; delete headers['transfer-encoding'];
      if (!headers.cookie) delete headers.cookie;
      const wantsPage = req.method === 'GET' && String(req.headers.accept || '').includes('text/html');
      if (wantsPage) headers['accept-encoding'] = 'identity';
      const upstream = await new Promise((resolve, reject) => {
        const r = http.request({ host: '127.0.0.1', port: s.site.port, path: req.url, method: req.method, headers }, resolve);
        r.on('error', reject); r.end(Buffer.concat(chunks));
      });
      const out = { ...upstream.headers };
      delete out['transfer-encoding']; delete out.connection;
      if (out['set-cookie']) out['set-cookie'] = out['set-cookie'].map((c) => labelCookie(c, COOKIE_PREFIX[side]));
      if (out.location) out.location = out.location.replace('https://' + host, 'http://' + host);
      if (wantsPage && String(out['content-type']).startsWith('text/html')) {
        const body = []; for await (const c of upstream) body.push(c);
        // The lab shows the page in a frame and adds its helper script; production keeps DENY.
        delete out['x-frame-options']; delete out['content-length'];
        if (out['content-security-policy']) out['content-security-policy'] = out['content-security-policy'].replace(/frame-ancestors [^;]+/, `frame-ancestors 'self' http://${host.split(':')[0]}:${opts.port}`).replace(/;?\s*upgrade-insecure-requests/, '');
        res.writeHead(upstream.statusCode, out);
        return res.end(Buffer.concat(body).toString('utf8').replace(/<head[^>]*>/i, (m) => m + `<script src="/__lab/agent.js" data-side="${side}" data-lab="${opts.port}"></script>`));
      }
      res.writeHead(upstream.statusCode, out);
      upstream.pipe(res);
    } catch (e) {
      if (!res.headersSent) res.writeHead(502, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('实验室：' + (e?.message || e));
    }
  }

  // ---------- control page and its API ----------

  const onPlayer = (id) => { const p = players.find((x) => x.id === id); if (!p) throw Object.assign(new Error('没有这个玩家'), { status: 404 }); return p; };
  const both = async (fn) => Object.fromEntries(await Promise.all(['base', 'next'].map(async (k) => [k, sides[k].site ? await fn(sides[k].site).catch((e) => ({ error: e.message })) : { error: '未就绪' }])));
  const API = {
    'GET state': async () => state(),
    'POST player': async (b) => { const p = normalizePlayer(b); const i = players.findIndex((x) => x.id === p.id); if (i >= 0) players[i] = p; else players.push(p); savePlayers(); return p; },
    'POST player/delete': async (b) => { const preset = PRESETS.find((p) => p.id === b.id); players = players.filter((p) => p.id !== b.id); if (preset) players.push(normalizePlayer(preset)); savePlayers(); return { ok: true }; },
    'POST player/step': async (b) => { const p = onPlayer(b.id); p.step = Math.max(0, Math.min(200, p.step + (Number(b.by) || 1))); savePlayers(); return p; },
    'POST player/fault': async (b) => { const p = onPlayer(b.id), s = p.sources[b.index]; if (!s || !Object.hasOwn(FAULTS, b.fault)) throw new Error('参数无效'); s.fault = b.fault; savePlayers(); return p; },
    'POST push': (b) => both((site) => siteCall(site, 'POST', 'push', { id: b.id, index: b.index })),
    'POST crowd': (b) => both((site) => siteCall(site, 'POST', 'crowd', { count: b.count })),
    'GET facts': (b) => siteCall(sides.base.site, 'GET', 'facts', { id: b.id }),
    'GET upstream': () => both((site) => siteCall(site, 'GET', 'upstream')),
    'POST net': async (b) => { net.delay = Math.max(0, Math.min(10000, Number(b.delay) || 0)); net.fail = /^\/api\/[\w/-]*$/.test(b.fail || '') ? b.fail : ''; broadcast(); return net; },
    'POST rebuild': async () => { buildNext('手动'); return { ok: true }; },
    'POST base': async (b) => { const ref = String(b.ref || ''); if (!/^[\w./-]+$/.test(ref) || ref.startsWith('-')) throw new Error('版本名无效'); try { await startBase(ref); } catch (e) { sides.base.status = sides.base.site ? 'ready' : 'failed'; broadcast(); throw e; } return publicSide(sides.base); },
    'GET feedback': async () => readdirSync(dirs.feedback).filter((f) => f.endsWith('.json')).sort().reverse().map((f) => readJSON(path.join(dirs.feedback, f), null)).filter(Boolean),
    'POST feedback': async (b) => {
      const text = String(b.text || '').trim().slice(0, 8000); if (!text) throw new Error('请写下意见');
      const at = new Date(), id = at.toISOString().replace(/[-:]/g, '').slice(0, 15) + '-' + Math.random().toString(36).slice(2, 5);
      const c = b.context || {};
      const item = { id, at: at.toISOString(), status: 'open', text, context: { side: c.side, page: c.page, viewport: c.viewport, theme: c.theme, link: String(c.link || '').slice(0, 2000), player: c.player ? normalizePlayer(c.player) : null, base: sides.base.info, next: sides.next.info } };
      writeJSON(path.join(dirs.feedback, id + '.json'), item);
      console.log(`[lab] 新反馈 ${id}：${text.split('\n')[0].slice(0, 120)}`);
      return item;
    },
    'POST feedback/status': async (b) => { const file = path.join(dirs.feedback, String(b.id).replace(/[^\w-]/g, '') + '.json'), item = readJSON(file, null); if (!item) throw new Error('没有这条反馈'); item.status = ['open', 'done', 'wontfix'].includes(b.status) ? b.status : 'open'; if (b.reply != null) item.reply = String(b.reply).slice(0, 4000); writeJSON(file, item); return item; },
  };

  async function control(req, res) {
    const url = new URL(req.url, 'http://lab');
    try {
      if (url.pathname === '/events') { res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store' }); res.write(`data: ${JSON.stringify(state())}\n\n`); listeners.add(res); req.on('close', () => listeners.delete(res)); return; }
      if (url.pathname === '/score-file') {
        const data = await siteCall(sides.base.site, 'GET', 'score-file', Object.fromEntries(url.searchParams));
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Content-Disposition': `attachment; filename="lab-${onPlayer(url.searchParams.get('id')).id}.json"` }); return res.end(JSON.stringify(data));
      }
      if (url.pathname.startsWith('/api/')) {
        // Only the lab's own page may change anything.
        if (req.method === 'POST' && req.headers.origin && new URL(req.headers.origin).host !== req.headers.host) throw Object.assign(new Error('来源不符'), { status: 403 });
        const handler = API[`${req.method} ${url.pathname.slice(5)}`]; if (!handler) throw Object.assign(new Error('没有这个接口'), { status: 404 });
        const chunks = []; for await (const c of req) chunks.push(c);
        const out = await handler(chunks.length ? JSON.parse(Buffer.concat(chunks)) : Object.fromEntries(url.searchParams));
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); return res.end(JSON.stringify(out));
      }
      const file = { '/': 'ui.html', '/ui.js': 'ui.js', '/ui.css': 'ui.css' }[url.pathname];
      if (!file) { res.writeHead(404); return res.end(); }
      res.writeHead(200, { 'Content-Type': { html: 'text/html', js: 'text/javascript', css: 'text/css' }[file.split('.')[1]] + '; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(readFileSync(path.join(HERE, file)));
    } catch (e) {
      res.writeHead(e.status || 400, { 'Content-Type': 'application/json; charset=utf-8' }); res.end(JSON.stringify({ error: e?.message || String(e) }));
    }
  }

  const listen = (port, handler) => new Promise((resolve, reject) => { const server = http.createServer(handler); server.once('error', reject); server.listen(port, opts.host, () => resolve(server)); });
  let closing = false;
  try {
    await listen(opts.port, control);
    await listen(opts.port + 1, (q, s) => proxy('base', q, s));
    await listen(opts.port + 2, (q, s) => proxy('next', q, s));
  } catch (e) { console.error(e.code === 'EADDRINUSE' ? `端口 ${opts.port}–${opts.port + 2} 已被占用。实验室可能已经在运行，或用 --port 换一个。` : e.message); process.exit(1); }
  const stop = async () => { closing = true; await Promise.all(Object.values(sides).map((s) => s.site?.stop())); process.exit(0); };
  process.on('SIGINT', stop); process.on('SIGTERM', stop);

  writeJSON(playersFile, players);
  console.log(`[lab] 实验室   http://127.0.0.1:${opts.port}\n[lab] 基线     http://127.0.0.1:${opts.port + 1}\n[lab] 候选     http://127.0.0.1:${opts.port + 2}`);
  for (const d of readdirSync(dirs.builds)) if (d.startsWith('next-')) rmSync(path.join(dirs.builds, d), RM);
  // One after the other: composing needs about 450 MiB.
  try { await startBase(opts.base || config.base || 'origin/main'); await prepareWorld(); console.log('[lab] 基线已就绪：' + sides.base.info.sha + ' ' + sides.base.info.version); }
  catch (e) { sides.base.status = 'failed'; sides.base.error = e.message; console.error('[lab] 基线启动失败：' + e.message); broadcast(); }
  await buildNext('启动');

  if (opts.watch) {
    let timer = null;
    const changed = (name) => { clearTimeout(timer); timer = setTimeout(() => buildNext(name), 400); };
    watch(path.join(REPO_ROOT, 'src'), (_e, f) => { if (f && !f.startsWith('.') && !f.endsWith('~')) changed('src/' + f); });
    watch(path.join(REPO_ROOT, 'scripts'), (_e, f) => { if (f === 'compose.mjs') changed('scripts/compose.mjs'); });
    watch(REPO_ROOT, (_e, f) => { if (f === 'VERSION.json') changed(f); });
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main().catch((e) => { console.error(e?.message || e); process.exit(1); });
