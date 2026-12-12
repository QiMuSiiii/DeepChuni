#!/usr/bin/env node
// Build fingerprint judge: compares the composed build (worker + build-info + render bundle)
// of a base ref with the working tree (or another ref) and explains every difference.
// Used before/after pure move or merge refactors (docs/ENGINEERING.md section 4).
//
//   node scripts/build-fingerprint.mjs                     # base = merge-base(HEAD, origin/main), head = working tree
//   node scripts/build-fingerprint.mjs --base origin/main --head HEAD
//   node scripts/build-fingerprint.mjs --print [--head <ref>]  # only print one fingerprint
//
// Exit codes: 0 identical, 1 differences found, 2 usage or build error.
// VERSION.json fields (version/date/baseline) are excluded, so a version bump alone is not a difference.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { REPO_ROOT, composeInMemory, sha256Hex } from './dx-runtime.mjs';

// Inputs scripts/compose.mjs reads; a ref is extracted with exactly these paths.
export const COMPOSE_INPUTS = ['VERSION.json', 'scripts/compose.mjs', 'src', 'services/render-node'];
const RELEASE_KEYS = ['version', 'date', 'baseline'];
const TEXT_ASSET_TYPE = /^text\/(css|javascript)/;
const MAX_SAMPLES = 8;

const short = h => h.slice(0, 16);

function stripRelease(obj) {
  const out = { ...obj };
  for (const k of RELEASE_KEYS) delete out[k];
  return out;
}

// Splits the worker into named segments: leading `const X=<json>;` data constants (a JSON value
// cannot contain ";\n", so the first one ends the value), then everything else as server code.
export function splitWorker(workerCode) {
  const segments = {};
  const head = /^(?:const|let) ([A-Z][A-Z0-9_]*)=/;
  let pos = 0;
  for (;;) {
    const m = head.exec(workerCode.slice(pos, pos + 80));
    if (!m) break;
    const end = workerCode.indexOf(';\n', pos);
    if (end < 0) break;
    const raw = workerCode.slice(pos + m[0].length, end);
    try { JSON.parse(raw); } catch { break; }
    segments[m[1]] = raw;
    pos = end + 2;
  }
  segments.SERVER_CODE = workerCode.slice(pos);
  return segments;
}

// Turns composeInMemory() output into comparable parts. Each part: {hash, kind, value}.
export function fingerprint(composed) {
  const parts = {};
  const add = (name, kind, value) => { parts[name] = { hash: sha256Hex(typeof value === 'string' ? value : JSON.stringify(value)), kind, value }; };
  for (const [name, raw] of Object.entries(splitWorker(composed.workerCode))) {
    if (name === 'BUILD_INFO') continue; // compared field by field below
    if (name === 'SERVER_CODE') { add('worker:SERVER_CODE', 'text', raw); continue; }
    const parsed = JSON.parse(raw);
    if (typeof parsed === 'string') add('worker:' + name, 'text', parsed);
    else if (name === 'ASSETS' || name === 'THEME_ASSETS') add('worker:' + name, 'assets', parsed);
    else add('worker:' + name, 'json', parsed);
  }
  for (const [file, content] of Object.entries(composed.renderFiles || {})) {
    if (file.endsWith('render-build-info.json')) { add(file, 'json', stripRelease(JSON.parse(String(content)))); continue; }
    const isText = /\.(js|html|css|json)$/.test(file);
    add(file, isText ? 'text' : 'binary', isText ? String(content) : Buffer.from(content));
  }
  return { buildInfo: stripRelease(composed.buildInfo), parts };
}

export function digest(fp) {
  const lines = Object.keys(fp.parts).sort().map(k => k + ' ' + fp.parts[k].hash);
  lines.push('buildInfo ' + sha256Hex(JSON.stringify(flatten(fp.buildInfo))));
  return sha256Hex(lines.join('\n'));
}

function flatten(obj, prefix = '', out = {}) {
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? prefix + '.' + k : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) flatten(v, key, out);
    else out[key] = JSON.stringify(v);
  }
  return out;
}

function changedKeys(a, b) {
  const fa = flatten(a), fb = flatten(b);
  const keys = [...new Set([...Object.keys(fa), ...Object.keys(fb)])].sort();
  return keys.filter(k => fa[k] !== fb[k]).map(k => ({ key: k, before: fa[k], after: fb[k] }));
}

function countLines(lines) {
  const m = new Map();
  for (const l of lines) m.set(l, (m.get(l) || 0) + 1);
  return m;
}

// Line diff without LCS: trims the common prefix/suffix, then compares the middle as multisets.
export function diffText(before, after) {
  const a = before.split('\n'), b = after.split('\n');
  let p = 0;
  while (p < a.length && p < b.length && a[p] === b[p]) p++;
  let s = 0;
  while (s < a.length - p && s < b.length - p && a[a.length - 1 - s] === b[b.length - 1 - s]) s++;
  const midA = a.slice(p, a.length - s), midB = b.slice(p, b.length - s);
  const ca = countLines(midA), cb = countLines(midB);
  const removed = [], added = [];
  for (const [l, n] of ca) for (let i = n - (cb.get(l) || 0); i > 0; i--) removed.push(l);
  for (const [l, n] of cb) for (let i = n - (ca.get(l) || 0); i > 0; i--) added.push(l);
  // Only indentation / trailing whitespace counts: inner spacing can change behavior (`let a` vs `leta`, strings, CSS content).
  const norm = l => l.trim();
  const wsOnly = removed.length > 0 && removed.map(norm).filter(Boolean).sort().join('\n') === added.map(norm).filter(Boolean).sort().join('\n');
  let verdict = 'content';
  if (!removed.length && !added.length) verdict = 'reorder';
  else if (wsOnly) verdict = 'whitespace';
  return { firstLine: p + 1, beforeLines: [p + 1, a.length - s], afterLines: [p + 1, b.length - s], removed, added, verdict };
}

// Maps changed lines back to src/ files that contain them (exact trimmed-line match).
export function sourceIndex(root) {
  const index = new Map();
  const walk = dir => {
    for (const ent of readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) { if (ent.name !== 'assets') walk(full); continue; }
      if (!/\.(js|css|html)$/.test(ent.name) || statSync(full).size > 8 * 1024 * 1024) continue;
      const rel = path.relative(root, full).replaceAll('\\', '/');
      for (const line of readFileSync(full, 'utf8').split(/\r?\n/)) {
        const t = line.trim();
        if (t.length < 12) continue;
        const set = index.get(t);
        if (set) set.add(rel); else index.set(t, new Set([rel]));
      }
    }
  };
  for (const sub of ['src', 'services/render-node']) {
    try { walk(path.join(root, sub)); } catch {}
  }
  return index;
}

function attribute(lines, index) {
  const counts = new Map();
  for (const l of lines) {
    const files = index?.get(l.trim());
    const key = files ? [...files].sort().join(' | ') : '(无对应源码行：构建生成或过短)';
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  return [...counts].sort((x, y) => y[1] - x[1]).map(([files, n]) => ({ files, lines: n }));
}

const DERIVED_HTML = s => s.replace(/\?v=[^"'\s]+/g, '?v=*');
const DERIVED_APP_HEAD = /^const CLIENT_ASSET_REVS141=/;

function explainText(name, before, after, idx) {
  const d = diffText(before, after);
  const derivedOnly =
    (name === 'worker:HTML' && DERIVED_HTML(before) === DERIVED_HTML(after)) ||
    (name === 'worker:APP' && d.removed.length + d.added.length > 0 && d.removed.concat(d.added).every(l => DERIVED_APP_HEAD.test(l)));
  return {
    verdict: derivedOnly ? 'derived' : d.verdict,
    beforeLines: d.beforeLines,
    afterLines: d.afterLines,
    removed: d.removed.length,
    added: d.added.length,
    removedFrom: attribute(d.removed, idx.before),
    addedFrom: attribute(d.added, idx.after),
    samples: {
      removed: d.removed.slice(0, MAX_SAMPLES).map(l => l.slice(0, 160)),
      added: d.added.slice(0, MAX_SAMPLES).map(l => l.slice(0, 160)),
    },
  };
}

function decodeAsset(item) {
  return Buffer.from(item.b64, 'base64').toString('utf8');
}

export function compareFingerprints(before, after, idx = {}) {
  const report = { identical: true, buildInfo: changedKeys(before.buildInfo, after.buildInfo), parts: [] };
  const names = [...new Set([...Object.keys(before.parts), ...Object.keys(after.parts)])].sort();
  for (const name of names) {
    const a = before.parts[name], b = after.parts[name];
    if (a && b && a.hash === b.hash) continue;
    const entry = { name, before: a ? short(a.hash) : null, after: b ? short(b.hash) : null };
    if (!a || !b) entry.verdict = a ? 'removed' : 'added';
    else if (a.kind === 'text') Object.assign(entry, explainText(name, a.value, b.value, idx));
    else if (a.kind === 'assets') {
      entry.keys = changedKeys(Object.fromEntries(Object.entries(a.value).map(([k, v]) => [k, sha256Hex(JSON.stringify(v))])),
        Object.fromEntries(Object.entries(b.value).map(([k, v]) => [k, sha256Hex(JSON.stringify(v))]))).map(x => x.key);
      entry.textAssets = entry.keys
        .filter(k => a.value[k] && b.value[k] && TEXT_ASSET_TYPE.test(a.value[k].type))
        .map(k => ({ key: k, ...explainText(k, decodeAsset(a.value[k]), decodeAsset(b.value[k]), idx) }));
      entry.verdict = 'assets';
    } else if (a.kind === 'json') {
      entry.keys = changedKeys(a.value && typeof a.value === 'object' ? a.value : { value: a.value },
        b.value && typeof b.value === 'object' ? b.value : { value: b.value }).slice(0, 40).map(x => x.key);
      entry.verdict = 'data';
    } else entry.verdict = 'binary';
    report.parts.push(entry);
  }
  report.identical = report.parts.length === 0 && report.buildInfo.length === 0;
  return report;
}

const VERDICT_TEXT = {
  reorder: '仅行顺序变化（行集合相同；拼接构建中顺序可能改变覆盖结果，需确认）',
  whitespace: '仅缩进或行尾空白变化',
  derived: '仅派生变化（资源版本号随其他段落变化）',
  content: '内容变化',
  added: '新增',
  removed: '删除',
  assets: '资源变化',
  data: '数据变化',
  binary: '二进制变化',
};

function printText(e, indent) {
  console.log(`${indent}判定：${VERDICT_TEXT[e.verdict]}；变动区 旧 ${e.beforeLines.join('–')} 行 / 新 ${e.afterLines.join('–')} 行；移出 ${e.removed} 行，新增 ${e.added} 行`);
  for (const [label, list] of [['移出', e.removedFrom], ['新增', e.addedFrom]]) {
    for (const x of list.slice(0, 6)) console.log(`${indent}  ${label} ${x.lines} 行 ← ${x.files}`);
  }
  if (e.verdict === 'content') {
    for (const l of e.samples.removed) console.log(`${indent}  - ${l}`);
    for (const l of e.samples.added) console.log(`${indent}  + ${l}`);
  }
}

export function printReport(report, labels) {
  console.log(`构建指纹对比：${labels.before} → ${labels.after}`);
  if (report.identical) { console.log('结果：一致（不含 VERSION.json 字段）'); return; }
  if (report.buildInfo.length) {
    console.log(`buildInfo 字段变化 ${report.buildInfo.length} 项：`);
    for (const x of report.buildInfo) console.log(`  ${x.key}: ${x.before} → ${x.after}`);
  }
  for (const e of report.parts) {
    console.log(`\n[${e.name}] ${e.before ?? '∅'} → ${e.after ?? '∅'}`);
    if (e.beforeLines) printText(e, '  ');
    else if (e.verdict === 'assets') {
      console.log(`  变化的资源键：${e.keys.join(', ')}`);
      for (const t of e.textAssets) { console.log(`  · ${t.key}`); printText(t, '    '); }
    } else if (e.verdict === 'data') console.log(`  变化的键（前 40）：${e.keys.join(', ')}`);
    else console.log(`  ${VERDICT_TEXT[e.verdict]}`);
  }
  console.log(`\n结果：有差异（${report.parts.length} 段${report.buildInfo.length ? `，buildInfo ${report.buildInfo.length} 项` : ''}）。每一处都必须能对应到本次改动，否则判定失败。`);
}

function git(args, opts = {}) {
  return execFileSync('git', args, { cwd: REPO_ROOT, encoding: 'utf8', maxBuffer: 1 << 30, stdio: ['ignore', 'pipe', 'pipe'], ...opts });
}

export const mergeBase = () => git(['merge-base', 'HEAD', 'origin/main']).trim();

// Extracts the compose inputs of a ref (plus `extra` paths) into a fresh directory under `parent`.
export function extractRef(ref, parent, extra = []) {
  const sha = git(['rev-parse', '--verify', ref + '^{commit}']).trim();
  const dir = path.join(parent, sha.slice(0, 12));
  mkdirSync(dir, { recursive: true });
  const present = [...COMPOSE_INPUTS, ...extra].filter(p => {
    try { git(['cat-file', '-e', `${sha}:${p}`]); return true; } catch { return false; }
  });
  const tar = execFileSync('git', ['archive', '--format=tar', sha, '--', ...present], { cwd: REPO_ROOT, maxBuffer: 1 << 30 });
  execFileSync('tar', ['-x', '-C', dir], { input: tar, maxBuffer: 1 << 30 });
  return { dir, sha };
}

async function side(ref, parent) {
  if (!ref) return { label: '工作区', root: REPO_ROOT, composed: await composeInMemory(REPO_ROOT) };
  const { dir, sha } = extractRef(ref, parent);
  return { label: `${ref} (${sha.slice(0, 9)})`, root: dir, composed: await composeInMemory(dir) };
}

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
  if (opts.print && opts.base) throw new Error('--print 只输出一侧的指纹，用 --head 指定提交（默认工作区），不接受 --base');
  return opts;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    console.log('用法：node scripts/build-fingerprint.mjs [--base <ref>] [--head <ref>] [--json]\n      node scripts/build-fingerprint.mjs --print [--head <ref>]\n默认 base = merge-base(HEAD, origin/main)，head = 当前工作区。');
    return 0;
  }
  mkdirSync(path.join(REPO_ROOT, '.work'), { recursive: true });
  const parent = mkdtempSync(path.join(REPO_ROOT, '.work', 'fingerprint-'));
  try {
    if (opts.print) {
      const cur = await side(opts.head, parent);
      const fp = fingerprint(cur.composed);
      const out = { digest: digest(fp), workerSha256: cur.composed.sha256, parts: Object.fromEntries(Object.entries(fp.parts).map(([k, v]) => [k, v.hash])), buildInfo: fp.buildInfo };
      console.log(JSON.stringify(out, null, 2));
      return 0;
    }
    const baseRef = opts.base || mergeBase();
    const before = await side(baseRef, parent);
    const after = await side(opts.head, parent);
    const report = compareFingerprints(fingerprint(before.composed), fingerprint(after.composed), {
      before: sourceIndex(before.root),
      after: sourceIndex(after.root),
    });
    if (opts.json) console.log(JSON.stringify(report, null, 2));
    else printReport(report, { before: before.label, after: after.label });
    return report.identical ? 0 : 1;
  } finally {
    rmSync(parent, { recursive: true, force: true });
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().then(code => { process.exitCode = code; }, err => { console.error('build-fingerprint: ' + (process.env.DEBUG ? err?.stack : err?.message || err)); process.exitCode = 2; });
}
