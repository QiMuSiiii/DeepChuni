// Tests for scripts/bump-version.mjs: each case copies the script into a throwaway git repo with a fake remote.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'scripts', 'bump-version.mjs');
const temps = [];
// Never inherit GIT_DIR & co. (git hooks, rebase --exec): `reset --hard` below must only touch the temp repo.
const ENV = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('GIT_')));

// Local main at `local`; when `remote` is given, origin/main is one commit ahead at that version.
function repo({ local = 'v10', remote = null, withOrigin = true } = {}) {
  const top = mkdtempSync(path.join(tmpdir(), 'bump-version-'));
  temps.push(top);
  const dir = path.join(top, 'work');
  const bare = path.join(top, 'remote.git');
  mkdirSync(path.join(dir, 'scripts'), { recursive: true });
  const git = (...a) => execFileSync('git', a, { cwd: dir, env: ENV, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  const setVersion = (v) => {
    writeFileSync(path.join(dir, 'VERSION.json'), JSON.stringify({ version: v, date: '2026-01-01', baseline: 'v1' }) + '\n');
    writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ name: 't', version: v.slice(1) + '.0.0' }, null, 2) + '\n');
  };
  copyFileSync(SCRIPT, path.join(dir, 'scripts/bump-version.mjs'));
  writeFileSync(path.join(dir, 'CHANGELOG.md'), '# old\n');
  writeFileSync(path.join(dir, 'DEVELOPMENT_PROGRESS.md'), '# status\n');
  setVersion(local);
  git('init', '-q', '-b', 'main');
  git('config', 'user.email', 't@example.com'); git('config', 'user.name', 't'); git('config', 'core.autocrlf', 'false');
  git('add', '-A'); git('commit', '-qm', 'base');
  if (withOrigin) {
    execFileSync('git', ['init', '-q', '--bare', '-b', 'main', bare], { env: ENV });
    git('remote', 'add', 'origin', bare);
    if (remote) {
      setVersion(remote); git('commit', '-qam', 'collaborator release');
      git('push', '-q', 'origin', 'main');
      git('reset', '-q', '--hard', 'HEAD~1');
    } else git('push', '-q', 'origin', 'main');
    git('fetch', '-q', 'origin');
  }
  return { dir, git };
}

function bump(r) {
  const run = spawnSync(process.execPath, [path.join(r.dir, 'scripts/bump-version.mjs'), 'title'], { cwd: r.dir, env: ENV, encoding: 'utf8' });
  return { code: run.status, out: run.stdout + run.stderr };
}
const version = (r) => JSON.parse(readFileSync(path.join(r.dir, 'VERSION.json'), 'utf8'));

const cases = {
  'next number follows a collaborator release on origin/main'() {
    const r = repo({ local: 'v10', remote: 'v12' });
    const res = bump(r); assert.equal(res.code, 0, res.out);
    assert.deepEqual([version(r).version, version(r).baseline], ['v13', 'v12']);
    assert.match(readFileSync(path.join(r.dir, 'package.json'), 'utf8'), /"version": "13.0.0"/);
  },
  'release notes go to CHANGELOG.md only'() {
    const r = repo({ local: 'v10' });
    const res = bump(r); assert.equal(res.code, 0, res.out);
    const notes = readFileSync(path.join(r.dir, 'CHANGELOG.md'), 'utf8');
    assert.match(notes, /^# v11 · title\n\n\d{4}-\d{2}-\d{2}，基于 v10。\n\n- 变更：\n- 验证：\n- 部署：\n- 已知限制：\n\n# old\n$/);
    assert.equal(readFileSync(path.join(r.dir, 'DEVELOPMENT_PROGRESS.md'), 'utf8'), '# status\n');
    assert.deepEqual(r.git('status', '--porcelain', '--untracked-files=all').split('\n').filter(Boolean).map((l) => l.slice(3)).sort(), ['CHANGELOG.md', 'VERSION.json', 'package.json']);
  },
  'local ahead of origin/main keeps counting from local'() {
    const r = repo({ local: 'v10' });
    writeFileSync(path.join(r.dir, 'VERSION.json'), JSON.stringify({ version: 'v12', date: '2026-01-01', baseline: 'v11' }) + '\n');
    const res = bump(r); assert.equal(res.code, 0, res.out);
    assert.deepEqual([version(r).version, version(r).baseline], ['v13', 'v12']);
  },
  'git failure other than a missing ref stops instead of falling back to the local version'() {
    const r = repo({ local: 'v10', remote: 'v12' });
    rmSync(path.join(r.dir, '.git'), { recursive: true, force: true }); // rev-parse now exits 128, not 1
    // Stop git from finding an enclosing repository (e.g. a dotfiles repo above the temp dir).
    const run = spawnSync(process.execPath, [path.join(r.dir, 'scripts/bump-version.mjs'), 'title'], { cwd: r.dir, env: { ...ENV, GIT_CEILING_DIRECTORIES: path.dirname(r.dir) }, encoding: 'utf8' });
    const res = { code: run.status, out: run.stdout + run.stderr }; assert.equal(res.code, 2, res.out);
    assert.match(res.out, /Cannot resolve origin\/main/);
    assert.equal(version(r).version, 'v10');
  },
  'no origin/main warns and uses the local version'() {
    const r = repo({ local: 'v10', withOrigin: false });
    const res = bump(r); assert.equal(res.code, 0, res.out);
    assert.match(res.out, /origin\/main not found/);
    assert.equal(version(r).version, 'v11');
  },
  'unreadable origin/main VERSION.json stops without changing anything'() {
    const r = repo({ local: 'v10', remote: 'v12' });
    const blob = r.git('rev-parse', 'origin/main:VERSION.json').trim();
    rmSync(path.join(r.dir, '.git', 'objects', blob.slice(0, 2), blob.slice(2)));
    const res = bump(r); assert.equal(res.code, 2, res.out);
    assert.match(res.out, /Cannot read origin\/main:VERSION\.json/);
    assert.equal(version(r).version, 'v10');
    assert.equal(readFileSync(path.join(r.dir, 'CHANGELOG.md'), 'utf8'), '# old\n');
  },
};

let failed = 0;
for (const [name, fn] of Object.entries(cases)) {
  try { fn(); console.log('ok   ' + name); }
  catch (e) { failed++; console.log('FAIL ' + name + '\n' + (e.message || e)); }
}
for (const t of temps) { try { rmSync(t, { recursive: true, force: true }); } catch {} }
if (failed) { console.log(failed + ' failed'); process.exitCode = 1; }
