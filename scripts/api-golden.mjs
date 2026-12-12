#!/usr/bin/env node
// API golden-sample judge: runs the request script in scripts/api-golden-scenario.mjs against the
// worker built from a base ref and the one built from the working tree (or another ref), each on a
// fresh in-memory database, and compares every response. Used before/after refactors of the server
// routes, which must not change any response (docs/ENGINEERING.md section 4).
//
//   node scripts/api-golden.mjs                       # base = merge-base(HEAD, origin/main), head = working tree
//   node scripts/api-golden.mjs --base origin/main --head HEAD
//   node scripts/api-golden.mjs --print [--head <ref>] # print one transcript
//
// Both runs are deterministic: time is frozen, Math.random / crypto random values are seeded, and
// outbound fetch is answered by fixtures (LXNS) or 503, and recorded. VERSION.json values and build
// revisions are masked (see releaseMasks).
// Exit codes: 0 identical, 1 differences found, 2 usage or build error.
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { REPO_ROOT, composeInMemory, sha256Hex } from './dx-runtime.mjs';
import { extractRef, mergeBase } from './build-fingerprint.mjs';
import { SCENARIO, lxnsFixture } from './api-golden-scenario.mjs';

// Beyond what compose reads, a run needs the database layer and migrations of the same ref.
const RUNTIME_INPUTS = ['drizzle', 'scripts/local-db.mjs', 'scripts/jacket-assets90.mjs'];
const ORIGIN = 'https://golden.test';
const FIXED_TIME = Date.UTC(2030, 0, 1, 0, 0, 0);
const INLINE_TEXT_LIMIT = 4000;
const MAX_DIFFS_PER_STEP = 12;
// Documentation-range addresses (RFC 5737), one per user, so rate limits and IP parsing see real IPs.
const CLIENT_IPS = { '': '192.0.2.1', alice: '192.0.2.11', bob: '192.0.2.12' };
let runCounter = 0;

// ---------- determinism ----------

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Freezes time and seeds every random source the worker uses; returns a restore function.
export function installDeterminism(seed = 1) {
  const rand = mulberry32(seed);
  const RealDate = Date;
  const realRandom = Math.random;
  const realNow = performance.now;
  const FrozenDate = new Proxy(RealDate, {
    construct: (target, args, newTarget) => (args.length ? Reflect.construct(target, args, newTarget) : Reflect.construct(target, [FIXED_TIME], newTarget)),
    apply: () => new RealDate(FIXED_TIME).toString(),
    get: (target, prop, receiver) => (prop === 'now' ? () => FIXED_TIME : Reflect.get(target, prop, receiver)),
  });
  globalThis.Date = FrozenDate;
  Math.random = rand;
  Object.defineProperty(performance, 'now', { value: () => 0, configurable: true, writable: true });
  const fill = (arr) => {
    const bytes = new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength);
    for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(rand() * 256);
    return arr;
  };
  const uuid = () => {
    const b = fill(new Uint8Array(16));
    b[6] = (b[6] & 0x0f) | 0x40; b[8] = (b[8] & 0x3f) | 0x80;
    const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('');
    return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
  };
  Object.defineProperty(globalThis.crypto, 'getRandomValues', { value: fill, configurable: true, writable: true });
  Object.defineProperty(globalThis.crypto, 'randomUUID', { value: uuid, configurable: true, writable: true });
  return () => {
    globalThis.Date = RealDate;
    Math.random = realRandom;
    Object.defineProperty(performance, 'now', { value: realNow, configurable: true, writable: true });
    delete globalThis.crypto.getRandomValues;
    delete globalThis.crypto.randomUUID;
  };
}

// ---------- one run ----------

// Values that change with every release or every front-end edit, so they are not differences here:
// VERSION.json fields, and the build revisions in buildInfo (16-hex content hashes that end up in
// /api/build, ETags and asset URLs). Revisions are judged by npm run dx:fingerprint instead.
// The version and the hashes are replaced wherever they occur; date and baseline only as whole strings.
export function releaseMasks(versionJson, buildInfo = {}) {
  const masks = [];
  for (const [k, v] of Object.entries(versionJson)) if (typeof v === 'string' && v) masks.push({ label: k, value: v, anywhere: k === 'version' });
  const walk = (v, at) => {
    if (typeof v === 'string' && /^[0-9a-f]{16}$/.test(v)) masks.push({ label: at, value: v, anywhere: true });
    else if (v && typeof v === 'object' && !Array.isArray(v)) for (const [k, x] of Object.entries(v)) walk(x, at ? `${at}.${k}` : k);
  };
  walk(buildInfo, '');
  return masks;
}

export function maskRelease(value, masks) {
  const walk = (v) => {
    if (typeof v === 'string') {
      let s = v;
      for (const m of masks) if (m.anywhere ? s.includes(m.value) : s === m.value) s = s.split(m.value).join(`<${m.label}>`);
      return s;
    }
    if (Array.isArray(v)) return v.map(walk);
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)]));
    return v;
  };
  return walk(value);
}

async function record(response, release) {
  const type = response.headers.get('Content-Type') || '';
  // Every response header (security headers, Vary, ETag and CORS included); repeated ones keep their order.
  const headers = {};
  for (const [k, v] of response.headers) headers[k] = k in headers ? headers[k] + '\n' + v : v;
  const buf = Buffer.from(await response.arrayBuffer());
  let body;
  let json;
  if (/json/.test(type)) {
    try { json = JSON.parse(buf.toString('utf8')); } catch {}
  }
  if (json !== undefined) {
    body = { json: maskRelease(json, release) };
  } else if (/^text\/|javascript|xml|yaml|json/.test(type) && buf.length <= INLINE_TEXT_LIMIT) {
    body = { text: maskRelease(buf.toString('utf8'), release) };
  } else {
    const text = /^text\/|javascript|xml|yaml|json/.test(type) ? maskRelease(buf.toString('utf8'), release) : buf;
    body = { bytes: buf.length, sha256: sha256Hex(text) };
  }
  return { rec: { status: response.status, headers: maskRelease(headers, release), body }, json };
}

function stubFetch(fixture, outbound) {
  return async (input, init = {}) => {
    const url = typeof input === 'string' ? input : input.url;
    const method = (init.method || (typeof input === 'object' && input.method) || 'GET').toUpperCase();
    outbound.push(`${method} ${url}`);
    const u = new URL(url);
    if (/lxns/.test(u.hostname)) {
      let data = fixture.player;
      if (u.pathname.endsWith('/bests')) data = fixture.bests;
      else if (u.pathname.endsWith('/recents')) data = fixture.recents;
      else if (u.pathname.endsWith('/scores')) data = fixture.scores;
      return Response.json({ success: true, code: 200, data });
    }
    return new Response('{"error":"offline in api-golden"}', { status: 503, headers: { 'Content-Type': 'application/json' } });
  };
}

// Builds and loads one side; root is the checkout or extracted ref the code and migrations come from.
async function loadSide(root, dir) {
  const composed = await composeInMemory(root);
  mkdirSync(dir, { recursive: true });
  const appFile = path.join(dir, 'app.mjs');
  writeFileSync(appFile, composed.workerCode);
  const release = releaseMasks(JSON.parse(readFileSync(path.join(root, 'VERSION.json'), 'utf8')), composed.buildInfo);
  const { localDB } = await import(pathToFileURL(path.join(root, 'scripts/local-db.mjs')).href);
  const { jacketAssets90 } = await import(pathToFileURL(path.join(root, 'scripts/jacket-assets90.mjs')).href);
  return { appFile, release, localDB, jacketAssets90, root };
}

export async function runScenario(side, { scenario = SCENARIO, seed = 1 } = {}) {
  const fixture = lxnsFixture(JSON.parse(readFileSync(path.join(REPO_ROOT, 'src/catalog-24000.json'), 'utf8')));
  const realFetch = globalThis.fetch;
  // The worker keeps caches on globalThis (__dcAliasCache222, ...); drop them after each run so one
  // run (base) never feeds another (head) in the same process.
  const globalsBefore = new Set(Object.getOwnPropertyNames(globalThis));
  const restore = installDeterminism(seed);
  let outbound = [];
  globalThis.fetch = stubFetch(fixture, outbound);
  const DB = side.localDB(':memory:');
  try {
    // Import after seeding so module-level randomness is deterministic too. The query string gives each
    // run its own module instance (module-level caches such as lbMemoryCache108 start empty); it must not
    // come from the seeded Math.random, or two runs would share one instance.
    const worker = (await import(pathToFileURL(side.appFile).href + `?run=${++runCounter}`)).default;
    const env = { DB, DATA_KEY: '67'.repeat(32), LXNS_CATALOG_VERSION: '24000', ASSETS: side.jacketAssets90(pathToFileURL(path.join(side.root, 'src/assets/jackets90') + path.sep)) };
    const ctx = {};
    const sessions = {};
    const transcript = [];
    for (const step of scenario) {
      const p = typeof step.path === 'function' ? step.path(ctx) : step.path;
      const method = (step.method || 'GET').toUpperCase();
      const who = step.as || step.session || '';
      const headers = { 'CF-Connecting-IP': CLIENT_IPS[who] || CLIENT_IPS[''], ...(step.headers || {}) };
      if (step.as && sessions[step.as]) headers.Cookie = sessions[step.as];
      let body;
      if (method !== 'GET' && method !== 'HEAD') {
        headers.Origin = step.origin === 'evil' ? 'https://evil.example' : (step.origin || ORIGIN);
        if (step.body !== undefined) { headers['Content-Type'] = 'application/json'; body = JSON.stringify(typeof step.body === 'function' ? step.body(ctx) : step.body); }
      }
      outbound.length = 0;
      const pending = [];
      const background = [];
      const waitUntil = (pr) => pending.push(Promise.resolve(pr).catch((e) => { background.push(String(e?.message || e)); }));
      let rec;
      let json;
      try {
        const response = await worker.fetch(new Request(ORIGIN + p, { method, headers, body }), env, { waitUntil, passThroughOnException() {} });
        ({ rec, json } = await record(response, side.release));
      } catch (e) {
        rec = { threw: String(e?.message || e) };
      }
      // Background work can register more background work; wait until none is left.
      for (let done = 0; done < pending.length; done = pending.length) await Promise.all(pending.slice(done));
      rec.outbound = [...outbound];
      if (background.length) rec.backgroundErrors = background;
      const cookie = rec.headers?.['set-cookie'];
      if (step.session && cookie) sessions[step.session] = cookie.split(';')[0];
      if (step.after) step.after({ ...rec, json }, ctx);
      transcript.push({ name: step.name, request: `${method} ${p}`, ...rec });
    }
    return transcript;
  } finally {
    restore();
    globalThis.fetch = realFetch;
    for (const key of Object.getOwnPropertyNames(globalThis)) {
      if (!globalsBefore.has(key) && Object.getOwnPropertyDescriptor(globalThis, key)?.configurable) delete globalThis[key];
    }
    try { DB.close?.(); } catch {}
  }
}

// ---------- comparison ----------

function diffValues(a, b, at = '', out = []) {
  if (a === b) return out;
  const ta = Array.isArray(a) ? 'array' : typeof a, tb = Array.isArray(b) ? 'array' : typeof b;
  if (ta !== tb || ta !== 'object' && ta !== 'array' || a === null || b === null) {
    out.push({ at: at || '(root)', before: short(a), after: short(b) });
    return out;
  }
  const keys = ta === 'array' ? [...Array(Math.max(a.length, b.length)).keys()] : [...new Set([...Object.keys(a), ...Object.keys(b)])].sort();
  for (const k of keys) {
    const sub = ta === 'array' ? `${at}[${k}]` : `${at}.${k}`;
    if (!(k in a)) out.push({ at: sub, before: '∅', after: short(b[k]) });
    else if (!(k in b)) out.push({ at: sub, before: short(a[k]), after: '∅' });
    else diffValues(a[k], b[k], sub, out);
  }
  return out;
}

function short(v) {
  const s = v === undefined ? 'undefined' : JSON.stringify(v);
  return s.length > 120 ? s.slice(0, 117) + '...' : s;
}

// Key order inside JSON objects is not a difference (clients cannot see it); array order is.
export function compareTranscripts(before, after) {
  const report = { identical: true, steps: before.length, diffs: [] };
  const n = Math.max(before.length, after.length);
  for (let i = 0; i < n; i++) {
    const a = before[i], b = after[i];
    const changes = diffValues(a, b);
    if (!changes.length) continue;
    report.diffs.push({ name: (a || b).name, request: (b || a).request, total: changes.length, changes: changes.slice(0, MAX_DIFFS_PER_STEP) });
  }
  report.identical = report.diffs.length === 0;
  return report;
}

// Steps whose status is not the one the scenario expects: the step no longer reaches what it was
// written for (wrong path, lost session), so its "identical" proves less than it seems.
export function statusDrift(transcript, scenario = SCENARIO) {
  return transcript.flatMap((rec, i) => (rec.status === scenario[i]?.expect ? [] : [{ name: rec.name, expect: scenario[i]?.expect, got: rec.status ?? 'threw' }]));
}

export function printReport(report, labels) {
  console.log(`API 金样本对比：${labels.before} → ${labels.after}（${report.steps} 个请求）`);
  for (const [side, drift] of Object.entries(report.drift || {})) {
    for (const d of drift) console.log(`注意：${labels[side]} 上 [${d.name}] 返回 ${d.got}，请求脚本预期 ${d.expect}；该请求可能没有走到原定的路由，需更新 scripts/api-golden-scenario.mjs`);
  }
  if (report.identical) { console.log('结果：全部响应一致（状态码、响应头、响应体与对外请求；版本号与构建 revision 已屏蔽）'); return; }
  for (const d of report.diffs) {
    console.log(`\n[${d.name}] ${d.request}`);
    for (const c of d.changes) console.log(`  ${c.at}: ${c.before} → ${c.after}`);
    if (d.total > d.changes.length) console.log(`  …另有 ${d.total - d.changes.length} 处`);
  }
  console.log(`\n结果：${report.diffs.length} 个请求的响应不同。每一处都必须能对应到本次改动，否则判定失败。`);
}

// ---------- CLI ----------

export function parseArgs(argv) {
  const opts = { base: null, head: null, print: false, json: false, help: false };
  const value = (i, flag) => {
    const v = argv[i];
    if (!v || v.startsWith('--')) throw new Error(flag + ' 需要一个 git ref');
    return v;
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--base') opts.base = value(++i, a);
    else if (a === '--head') opts.head = value(++i, a);
    else if (a === '--print') opts.print = true;
    else if (a === '--json') opts.json = true;
    else if (a === '--help' || a === '-h') opts.help = true;
    else throw new Error('未知参数：' + a);
  }
  if (opts.print && opts.base) throw new Error('--print 只输出一侧的记录，用 --head 指定提交（默认工作区），不接受 --base');
  return opts;
}

async function side(ref, parent, label) {
  if (!ref) return { label: '工作区', side: await loadSide(REPO_ROOT, path.join(parent, label)) };
  const { dir, sha } = extractRef(ref, parent, RUNTIME_INPUTS);
  return { label: `${ref} (${sha.slice(0, 9)})`, side: await loadSide(dir, path.join(parent, label)) };
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    console.log('用法：node scripts/api-golden.mjs [--base <ref>] [--head <ref>] [--json]\n      node scripts/api-golden.mjs --print [--head <ref>]\n默认 base = merge-base(HEAD, origin/main)，head = 当前工作区。');
    return 0;
  }
  mkdirSync(path.join(REPO_ROOT, '.work'), { recursive: true });
  const parent = mkdtempSync(path.join(REPO_ROOT, '.work', 'api-golden-'));
  try {
    if (opts.print) {
      const cur = await side(opts.head, parent, 'head');
      console.log(JSON.stringify(await runScenario(cur.side), null, 2));
      return 0;
    }
    const before = await side(opts.base || mergeBase(), parent, 'base');
    const after = await side(opts.head, parent, 'head');
    const baseRun = await runScenario(before.side);
    const headRun = await runScenario(after.side);
    const report = compareTranscripts(baseRun, headRun);
    report.drift = { before: statusDrift(baseRun), after: statusDrift(headRun) };
    if (opts.json) console.log(JSON.stringify(report, null, 2));
    else printReport(report, { before: before.label, after: after.label });
    return report.identical ? 0 : 1;
  } finally {
    rmSync(parent, { recursive: true, force: true });
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().then((code) => { process.exitCode = code; }, (err) => { console.error('api-golden: ' + (process.env.DEBUG ? err?.stack : err?.message || err)); process.exitCode = 2; });
}
