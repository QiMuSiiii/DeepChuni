// Tests for scripts/debt-check.mjs: each case builds a throwaway git repo with a fake remote.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, renameSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'scripts', 'debt-check.mjs');
const BASELINE = { versionedFiles: 2, cssImportant: 2, cssNotIdHack: 1, testExclusions: 1, frontendOverrides: 1 };
const temps = [];
// Never inherit GIT_DIR & co. (git hooks, rebase --exec): every git call must stay in the temp repo.
const ENV = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('GIT_')));

function repo() {
  const top = mkdtempSync(path.join(tmpdir(), 'debt-check-'));
  temps.push(top);
  const remote = path.join(top, 'remote.git');
  const dir = path.join(top, 'work');
  const git = (...a) => execFileSync('git', a, { cwd: dir, env: ENV, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  execFileSync('git', ['init', '-q', '--bare', '-b', 'main', remote], { env: ENV });
  mkdirSync(path.join(dir, 'src'), { recursive: true });
  mkdirSync(path.join(dir, 'tests'), { recursive: true });
  mkdirSync(path.join(dir, 'scripts'), { recursive: true });
  git('init', '-q', '-b', 'main');
  git('config', 'user.email', 't@example.com'); git('config', 'user.name', 't'); git('config', 'core.autocrlf', 'false');
  const write = (f, s) => { mkdirSync(path.dirname(path.join(dir, f)), { recursive: true }); writeFileSync(path.join(dir, f), s); };
  write('src/interface87.css', '.a{color:red!important}\n.b:not(#_){x:1}\n');
  write('src/base.css', '.c{x:1!important}\n');
  write('tests/v100-old.mjs', '');
  write('tests/suite.json', JSON.stringify({ exclude: { 'v100-old': 'reason' } }));
  write('scripts/debt-baseline.json', JSON.stringify(BASELINE));
  git('add', '-A'); git('commit', '-qm', 'base');
  git('remote', 'add', 'origin', remote); git('push', '-q', 'origin', 'main'); git('fetch', '-q', 'origin');
  git('checkout', '-qb', 'work');
  return { dir, git, write };
}

function check(r, args = ['--fast'], env = {}) {
  const run = spawnSync(process.execPath, [SCRIPT, '--root', r.dir, ...args], {
    encoding: 'utf8', env: { ...ENV, CI: '', DEBT_BASELINE_RAISE_APPROVED: '', ...env },
  });
  return { code: run.status, out: run.stdout + run.stderr };
}

const cases = {
  'clean tree passes'() { assert.equal(check(repo()).code, 0); },
  'empty baseline is a config error, not a pass'() {
    const r = repo(); r.write('scripts/debt-baseline.json', '{}');
    const res = check(r); assert.equal(res.code, 3, res.out);
  },
  'non-integer baseline value is rejected'() {
    const r = repo(); r.write('scripts/debt-baseline.json', JSON.stringify({ ...BASELINE, cssImportant: '2' }));
    assert.equal(check(r).code, 3);
  },
  'raising the baseline fails without approval, passes with it'() {
    const r = repo(); r.write('scripts/debt-baseline.json', JSON.stringify({ ...BASELINE, cssImportant: 9 }));
    r.write('src/more.css', '.x{a:1!important}\n');
    assert.equal(check(r).code, 1);
    assert.equal(check(r, ['--fast'], { DEBT_BASELINE_RAISE_APPROVED: '1' }).code, 0);
  },
  'swapping one test exclusion for another fails'() {
    const r = repo(); r.write('tests/suite.json', JSON.stringify({ exclude: { 'v200-other': 'reason' } }));
    const res = check(r); assert.equal(res.code, 1, res.out); assert.match(res.out, /v200-other/);
  },
  'a new test exclusion passes with approval'() {
    const r = repo(); r.write('tests/suite.json', JSON.stringify({ exclude: { 'v200-other': 'reason' } }));
    const res = check(r, ['--fast'], { DEBT_BASELINE_RAISE_APPROVED: '1' }); assert.equal(res.code, 0, res.out); assert.match(res.out, /v200-other/);
  },
  'new versioned file fails even when it offsets a removed one'() {
    const r = repo(); r.git('mv', 'src/interface87.css', 'src/interface.css'); r.write('tests/v300-new.mjs', '');
    const res = check(r); assert.equal(res.code, 1, res.out); assert.match(res.out, /v300-new/);
  },
  'same-name copy in a subdirectory fails'() {
    const r = repo(); r.write('src/x/interface87.css', '.y{}\n');
    assert.equal(check(r).code, 1);
  },
  'one-digit version number counts'() {
    const r = repo(); r.write('tests/upgrade9.mjs', '');
    assert.equal(check(r).code, 1);
  },
  'moving a rule keeps the net count and only warns, including untracked files'() {
    const r = repo(); r.write('src/base.css', ''); r.write('src/new-place.css', '.c{x:1!important}\n');
    const res = check(r); assert.equal(res.code, 0, res.out); assert.match(res.out, /新写了 1 处 !important/);
  },
  'CI without a diff base is an error'() {
    const r = repo(); r.git('remote', 'remove', 'origin');
    assert.equal(check(r, ['--fast'], { CI: 'true' }).code, 3);
    assert.equal(check(r).code, 0); // locally it only warns
  },
  'baseline outside the repo (local mode) is used and validated'() {
    const r = repo(); const ext = path.join(path.dirname(r.dir), 'outside-baseline.json');
    writeFileSync(ext, JSON.stringify({ ...BASELINE, cssImportant: 1 }));
    assert.equal(check(r, ['--fast', '--baseline', ext]).code, 1); // repo has 2, outside baseline says 1
    writeFileSync(ext, '{}');
    assert.equal(check(r, ['--fast', '--baseline', ext]).code, 3);
  },
  'unreadable base file is a config error, not a skipped check'() {
    const r = repo();
    // The base copy of the baseline exists but cannot be read: previously treated as absent, skipping the raise check.
    const blob = r.git('rev-parse', 'origin/main:scripts/debt-baseline.json').trim();
    rmSync(path.join(r.dir, '.git', 'objects', blob.slice(0, 2), blob.slice(2)));
    const res = check(r); assert.equal(res.code, 3, res.out); assert.match(res.out, /debt-baseline\.json 失败/);
  },
  'invalid baseline JSON in the base is a config error, not a skipped check'() {
    const r = repo();
    r.write('scripts/debt-baseline.json', '{broken'); r.git('commit', '-qam', 'broken baseline');
    const base = r.git('rev-parse', 'HEAD').trim();
    r.write('scripts/debt-baseline.json', JSON.stringify({ ...BASELINE, cssImportant: 9 })); // a raise
    const res = check(r, ['--fast', '--base', base]); assert.equal(res.code, 3, res.out); assert.match(res.out, /不是 JSON 对象/);
    for (const bad of ['null', '[1]', '7']) { // valid JSON, but not a baseline object
      r.write('scripts/debt-baseline.json', bad); r.git('commit', '-qam', 'bad ' + bad);
      const b = r.git('rev-parse', 'HEAD').trim();
      r.write('scripts/debt-baseline.json', JSON.stringify(BASELINE));
      assert.equal(check(r, ['--fast', '--base', b]).code, 3, bad);
    }
  },
  'base without suite.json: every current exclusion is new'() {
    const r = repo();
    r.git('rm', '-q', 'tests/suite.json'); r.git('commit', '-qm', 'drop suite');
    const base = r.git('rev-parse', 'HEAD').trim();
    r.write('tests/suite.json', JSON.stringify({ exclude: { 'v300-skip': 'reason' } }));
    const res = check(r, ['--fast', '--base', base]); assert.equal(res.code, 1, res.out); assert.match(res.out, /v300-skip/);
  },
  'update lowers but never raises'() {
    const r = repo(); r.write('src/base.css', '');
    assert.equal(check(r, ['--fast', '--update']).code, 0);
    const res = check(r); assert.match(res.out, /cssImportant\s+1\s+1/);
  },
};

let failed = 0;
for (const [name, fn] of Object.entries(cases)) {
  try { fn(); console.log('ok   ' + name); }
  catch (e) { failed++; console.log('FAIL ' + name + '\n' + (e.message || e)); }
}
for (const t of temps) { try { rmSync(t, { recursive: true, force: true }); } catch {} }
if (failed) { console.log(failed + ' failed'); process.exitCode = 1; }
