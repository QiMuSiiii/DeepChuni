#!/usr/bin/env node
// Structural-debt gate for DeepChuni. One script for CI, local runs and any agent.
//
//   node scripts/debt-check.mjs                 full check (composes the front-end bundle in memory)
//   node scripts/debt-check.mjs --worker worker/index.js   reuse a bundle built by `npm run build`
//   node scripts/debt-check.mjs --fast          skip the bundle lint (<1 s; quick local check)
//   node scripts/debt-check.mjs --update        lower the baseline to the current counts (never raises)
//   node scripts/debt-check.mjs --init          write the baseline if it does not exist yet
//   --base <ref>  diff base for change checks (default: merge-base with origin/main; required in CI)
//   --root <dir>  repository or worktree to check (default: this script's repository)
//   --baseline <file>  baseline outside the repository (local mode, before the governance PR is merged)
//
// Exit 0 pass, 1 debt increased / gate weakened, 3 tool or configuration error.
// Raising or deleting a baseline entry, or excluding a test that was not excluded before, fails
// unless DEBT_BASELINE_RAISE_APPROVED=1 (CI sets it only when the PR carries the
// `debt-baseline-raise` label).
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const argv = process.argv.slice(2);
const flag = (f) => argv.includes(f);
const opt = (f) => { const i = argv.indexOf(f); return i >= 0 ? argv[i + 1] : undefined; };
const ROOT = path.resolve(opt('--root') || path.join(path.dirname(fileURLToPath(import.meta.url)), '..'));
const BASELINE_REL = 'scripts/debt-baseline.json';
const BASELINE = opt('--baseline') ? path.resolve(opt('--baseline')) : path.join(ROOT, BASELINE_REL);
const GATE_FILES = ['scripts/debt-check.mjs', '.github/workflows/ci.yml', 'scripts/dx-ci.mjs', 'scripts/test-suite.mjs', 'tests/suite.json', BASELINE_REL];
const METRICS = ['versionedFiles', 'cssImportant', 'cssNotIdHack', 'testExclusions', 'frontendOverrides'];
const FAST_METRICS = METRICS.filter((k) => k !== 'frontendOverrides');

class ConfigError extends Error {}
const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', maxBuffer: 512 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] });
const gitErr = (e) => String(e?.stderr || e?.message || e).trim().split('\n')[0];
// A file as it was at `ref`; null only when the path does not exist there. Any other git failure
// (unreadable object, bad ref, mount errors) is a config error, so the checks below never skip silently.
// cat-file, not show: `git show REF:path` stats the argument as a file first, which fails with EPERM on
// mounts that reject ':' in names (Windows drives over sshfs).
const gitShow = (ref, file) => {
  let listed;
  try { listed = git('ls-tree', '--name-only', ref, '--', file).trim(); }
  catch (e) { throw new ConfigError(`读取 ${ref} 的文件列表失败（${file}）：${gitErr(e)}`); }
  if (listed !== file) return null;
  try { return git('cat-file', 'blob', `${ref}:${file}`); }
  catch (e) { throw new ConfigError(`读取 ${ref}:${file} 失败：${gitErr(e)}`); }
};

// A "versioned" name carries a release number: features105.js, theme-xvx203.css, v276-op.mjs, v62_b50.mjs.
const VERSIONED = /(^v\d+[-_])|([a-z]\d{1,4}([-_][a-z0-9-]+)?\.(m?js|css|html)$)/i;
const NOT_A_VERSION = /^(base64|base32|sha\d+|md5|utf\d+|es20\d\d|h26\d|x86|x64|i18n|l10n|a11y)\b/i;
const isVersioned = (f) => VERSIONED.test(path.basename(f)) && !NOT_A_VERSION.test(path.basename(f));
const inScope = (f) => (f.startsWith('src/') || f.startsWith('tests/')) && /\.(m?js|css|html)$/.test(f) &&
  !/^src\/(assets|vendor)\//.test(f);
const HACKS = { cssImportant: /!important/g, cssNotIdHack: /:not\(#/g };
const count = (text, re) => (text.match(re) || []).length;

const untracked = () => git('ls-files', '--others', '--exclude-standard', '--', 'src', 'tests').split('\n').filter(Boolean);
const readSuite = (text) => { try { return JSON.parse(text).exclude || {}; } catch { throw new ConfigError('tests/suite.json 不是合法 JSON'); } };

function countMetrics() {
  const files = git('ls-files', '-co', '--exclude-standard', '--', 'src', 'tests').split('\n').filter(Boolean).filter(inScope);
  const m = { versionedFiles: 0, cssImportant: 0, cssNotIdHack: 0 };
  for (const f of files) {
    const abs = path.join(ROOT, f);
    if (!existsSync(abs)) continue; // deleted in the working tree
    if (isVersioned(f)) m.versionedFiles++;
    if (!f.startsWith('src/')) continue;
    const text = readFileSync(abs, 'utf8');
    for (const [k, re] of Object.entries(HACKS)) m[k] += count(text, re);
  }
  m.testExclusions = Object.keys(readSuite(readFileSync(path.join(ROOT, 'tests/suite.json'), 'utf8'))).length;
  return m;
}

// Front-end override layers: the concatenated APP bundle is one global scope, so a later file
// "patching" an earlier function shows up as a reassigned or redeclared function in ESLint.
async function frontendOverrides() {
  let worker;
  const prebuilt = opt('--worker');
  if (prebuilt) worker = readFileSync(path.resolve(ROOT, prebuilt), 'utf8');
  else {
    const { composeInMemory } = await import(pathToFileURL(path.join(ROOT, 'scripts/dx-runtime.mjs')).href);
    worker = (await composeInMemory(ROOT)).workerCode;
  }
  const start = worker.indexOf('\nconst APP=');
  if (start < 0) throw new ConfigError('worker 代码里找不到 APP 包');
  const line = worker.slice(start + 1, worker.indexOf('\n', start + 1));
  const app = JSON.parse(line.slice('const APP='.length).replace(/;$/, ''));
  const { Linter } = await import('eslint');
  const msgs = new Linter({ configType: 'flat' }).verify(app, [{
    languageOptions: { ecmaVersion: 'latest', sourceType: 'script' },
    rules: { 'no-func-assign': 'error', 'no-redeclare': 'error', 'no-class-assign': 'error' },
  }]);
  const fatal = msgs.find((x) => x.fatal);
  if (fatal) throw new ConfigError('ESLint 无法解析 APP 包：' + fatal.message);
  const byName = {};
  for (const x of msgs) { const n = (x.message.match(/'([^']+)'/) || [])[1] || '?'; byName[n] = (byName[n] || 0) + 1; }
  return { count: msgs.length, byName };
}

function validateBaseline(obj, where) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) throw new ConfigError(`${where} 不是对象`);
  const missing = METRICS.filter((k) => !(k in obj));
  const bad = METRICS.filter((k) => k in obj && !(Number.isInteger(obj[k]) && obj[k] >= 0));
  const extra = Object.keys(obj).filter((k) => !METRICS.includes(k));
  if (missing.length || bad.length || extra.length) {
    throw new ConfigError(`${where} 不完整或格式错误` +
      (missing.length ? `；缺少 ${missing.join(', ')}` : '') +
      (bad.length ? `；不是非负整数：${bad.join(', ')}` : '') +
      (extra.length ? `；未知字段：${extra.join(', ')}` : ''));
  }
  return obj;
}

function resolveBase() {
  const explicit = opt('--base');
  if (explicit) {
    try { git('rev-parse', '--verify', '--quiet', explicit + '^{commit}'); } catch { throw new ConfigError(`--base ${explicit} 不存在`); }
    return explicit;
  }
  try { git('rev-parse', '--verify', '--quiet', 'origin/main'); }
  catch {
    if (process.env.CI) throw new ConfigError('CI 中找不到 origin/main，无法做变更检查（checkout 需要 fetch-depth: 0）');
    return null;
  }
  try { return git('merge-base', 'origin/main', 'HEAD').trim(); } catch { return 'origin/main'; }
}

function changeChecks(base, baseline) {
  const fails = [], warns = [];
  if (!base) { warns.push('找不到 origin/main，跳过变更检查（先 git fetch origin main）'); return { fails, warns }; }

  // 1. new versioned files (added, or renamed into a new versioned name)
  const added = [];
  for (const l of git('diff', '--name-status', '-M', base, '--', 'src', 'tests').split('\n')) {
    const c = l.split('\t');
    if (c[0] === 'A') added.push(c[1]);
    else if (/^[RC]/.test(c[0]) && path.basename(c[1]) !== path.basename(c[2])) added.push(c[2]);
  }
  const fresh = untracked();
  added.push(...fresh);
  const newVersioned = [...new Set(added)].filter((f) => inScope(f) && isVersioned(f));
  if (newVersioned.length) fails.push('本次新增了带版本号的文件（应修改原文件，测试按功能命名）：' + newVersioned.join(', '));

  // 2. newly excluded tests, by name (restoring one test must not hide excluding another)
  // A base without tests/suite.json had no exclusions, so every current one is new.
  const baseSuite = gitShow(base, 'tests/suite.json');
  const excludedBefore = baseSuite === null ? {} : readSuite(baseSuite);
  const excludedNow = readSuite(readFileSync(path.join(ROOT, 'tests/suite.json'), 'utf8'));
  const newly = Object.keys(excludedNow).filter((k) => !(k in excludedBefore));
  if (newly.length) {
    const msg = '新增了测试排除项：' + newly.join(', ');
    if (process.env.DEBT_BASELINE_RAISE_APPROVED === '1') warns.push(msg + '（已由 PR 标签批准）');
    else fails.push(msg + '（能修就修；确需排除时由所有者给 PR 加 debt-baseline-raise 标签）');
  }

  // 3. baseline raised or entries removed relative to the base
  const baseBaselineText = gitShow(base, BASELINE_REL);
  if (baseBaselineText !== null) {
    let before;
    try { before = JSON.parse(baseBaselineText); } catch { before = undefined; }
    if (!before || typeof before !== 'object' || Array.isArray(before)) {
      throw new ConfigError(`${base} 中的 ${BASELINE_REL} 不是 JSON 对象，无法检查基线是否被上调`);
    }
    const raised = Object.keys(before).filter((k) => !(k in baseline) || baseline[k] > before[k]);
    if (raised.length) {
      const msg = '基线被上调或删除：' + raised.map((k) => `${k} ${before[k]}→${k in baseline ? baseline[k] : '(删除)'}`).join(', ');
      if (process.env.DEBT_BASELINE_RAISE_APPROVED === '1') warns.push(msg + '（已由 PR 标签批准）');
      else fails.push(msg + '（需要所有者给 PR 加 debt-baseline-raise 标签）');
    }
  }

  // 4. gate files edited: not mechanically judgeable, make it visible
  const touchedGate = git('diff', '--name-only', base, '--', ...GATE_FILES).split('\n').filter((f) => f && f !== BASELINE_REL);
  if (touchedGate.length) warns.push('门禁本身被修改：' + touchedGate.join(', ') + '（审查时确认没有放宽检查）');

  // 5. gross new priority hacks (tracked diff + full content of untracked src files)
  const gross = { cssImportant: 0, cssNotIdHack: 0 };
  for (const l of git('diff', '-U0', '--no-color', base, '--', 'src').split('\n')) {
    if (!l.startsWith('+') || l.startsWith('+++')) continue;
    for (const k of Object.keys(gross)) gross[k] += count(l, HACKS[k]);
  }
  for (const f of fresh) {
    if (!f.startsWith('src/') || !inScope(f) || !existsSync(path.join(ROOT, f))) continue;
    const text = readFileSync(path.join(ROOT, f), 'utf8');
    for (const k of Object.keys(gross)) gross[k] += count(text, HACKS[k]);
  }
  for (const [k, n] of Object.entries(gross)) if (n > 0) warns.push(`本次新写了 ${n} 处 ${k === 'cssImportant' ? '!important' : ':not(#'}（总数未超基线则不阻塞，审查时需说明理由）`);
  return { fails, warns };
}

async function main() {
  const current = countMetrics();
  let overrides = null;
  if (!flag('--fast')) { overrides = await frontendOverrides(); current.frontendOverrides = overrides.count; }

  if (flag('--init')) {
    if (existsSync(BASELINE)) { console.log('基线已存在，未覆盖：' + BASELINE); return 0; }
    if (!overrides) throw new ConfigError('--init 需要完整检查（不要加 --fast）');
    writeFileSync(BASELINE, JSON.stringify(current, null, 2) + '\n');
    console.log('已写入基线：', current); return 0;
  }
  if (!existsSync(BASELINE)) throw new ConfigError(`缺少基线 ${BASELINE}，先运行 --init`);
  let baseline;
  try { baseline = JSON.parse(readFileSync(BASELINE, 'utf8')); } catch { throw new ConfigError(`${BASELINE_REL} 不是合法 JSON`); }
  validateBaseline(baseline, BASELINE_REL);

  const fails = [];
  const checked = overrides ? METRICS : FAST_METRICS;
  console.log('指标'.padEnd(20) + '当前'.padStart(8) + '基线'.padStart(8));
  for (const k of checked) {
    const mark = current[k] > baseline[k] ? '  ✗ 增加' : current[k] < baseline[k] ? '  ↓ 可下调' : '';
    console.log(k.padEnd(20) + String(current[k]).padStart(8) + String(baseline[k]).padStart(8) + mark);
    if (current[k] > baseline[k]) fails.push(`${k} 从 ${baseline[k]} 增加到 ${current[k]}`);
  }
  if (overrides && current.frontendOverrides > baseline.frontendOverrides) {
    const top = Object.entries(overrides.byName).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([n, c]) => `${n}×${c}`).join(' ');
    console.log('覆盖次数最多的函数：' + top);
  }
  const change = changeChecks(resolveBase(), baseline);
  fails.push(...change.fails);

  if (flag('--update')) {
    if (fails.length) console.error('存在增加项，拒绝更新基线。');
    else {
      const next = { ...baseline };
      for (const k of checked) next[k] = Math.min(next[k], current[k]);
      writeFileSync(BASELINE, JSON.stringify(next, null, 2) + '\n');
      console.log('基线已下调。');
    }
  } else if (!fails.length && checked.some((k) => current[k] < baseline[k])) {
    console.log('有指标下降，可运行 --update 下调基线（可选）。');
  }
  for (const w of change.warns) console.log('⚠ ' + w);
  if (fails.length) { console.error('\n✗ 结构债务检查未通过：\n- ' + fails.join('\n- ')); return 1; }
  console.log('\n✓ 结构债务未增加'); return 0;
}

main().then((code) => { process.exitCode = code; }, (err) => {
  console.error('debt-check 配置或工具错误：' + (err instanceof ConfigError ? err.message : (err?.stack || err)));
  process.exitCode = 3;
});
