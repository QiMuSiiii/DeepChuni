import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { REPO_ROOT } from './dx-runtime.mjs';

/**
 * Extracts the exact ordered test suite list from `scripts/test.mjs`
 * so `dx-test.mjs` never drifts from the official release gate.
 */
async function loadOfficialTestList() {
  const src = await fs.readFile(path.join(REPO_ROOT, 'scripts/test.mjs'), 'utf8');
  const files = [];
  const initMatch = src.match(/const\s+files\s*=\s*\[([\s\S]*?)\];/);
  if (initMatch) {
    for (const m of initMatch[1].matchAll(/['"]([^'"]+)['"]/g)) files.push(m[1]);
  }
  for (const pushMatch of src.matchAll(/files\.push\(([\s\S]*?)\);/g)) {
    for (const m of pushMatch[1].matchAll(/['"]([^'"]+)['"]/g)) files.push(m[1]);
  }
  return files;
}

function parseArgs(argv) {
  const opts = {
    filters: [],
    unitOnly: false,
    browserOnly: false,
    recent: 0,
    jobs: 0,
    bail: false,
    list: false,
    json: false,
    timeoutMs: 90000,
    writeReport: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--unit') opts.unitOnly = true;
    else if (a === '--browser') opts.browserOnly = true;
    else if (a === '--bail') opts.bail = true;
    else if (a === '--list') opts.list = true;
    else if (a === '--json') opts.json = true;
    else if (a === '--write-report') opts.writeReport = true;
    else if (a === '--recent') {
      const next = argv[i + 1];
      if (next && /^\d+$/.test(next)) {
        opts.recent = Number(next);
        i++;
      } else {
        opts.recent = 15;
      }
    } else if (a === '--jobs' || a === '-j') {
      opts.jobs = Math.max(1, Number(argv[++i]) || 4);
    } else if (a === '--timeout') {
      opts.timeoutMs = Math.max(5000, Number(argv[++i]) || 90000);
    } else if (a === '--filter' || a === '-f') {
      if (argv[i + 1]) opts.filters.push(argv[++i]);
    } else if (a === '--help' || a === '-h') {
      console.log(`Usage: node scripts/dx-test.mjs [patterns...] [options]

Options:
  --unit             Run only fast non-browser Node tests
  --browser          Run only Playwright *-browser tests
  --recent [N]       Run the last N test suites (default 15)
  --jobs, -j <N>     Parallel concurrency (default: auto 6 unit / 2 browser)
  --bail             Stop as soon as a test fails
  --list             Print matching test suites without running
  --timeout <ms>     Per-suite timeout in ms (default: 90000)
  --json             Output structured JSON summary
  --write-report     Also update docs/validation/<version>/test-results.json`);
      process.exit(0);
    } else if (!a.startsWith('-')) {
      opts.filters.push(a);
    }
  }
  return opts;
}

const isBrowserSuite = (name) => name.includes('browser');

function runSingleTest(name, timeoutMs) {
  const relFile = `tests/${name}.mjs`;
  const absFile = path.join(REPO_ROOT, relFile);
  const t0 = performance.now();
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [absFile], {
      cwd: REPO_ROOT,
      env: process.env,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      child.kill();
    }, timeoutMs);

    child.stdout.on('data', (d) => { stdout += d.toString(); });
    child.stderr.on('data', (d) => { stderr += d.toString(); });
    child.on('close', (code) => {
      clearTimeout(timer);
      const durationMs = Math.round(performance.now() - t0);
      resolve({
        name,
        file: relFile,
        passed: !timedOut && code === 0,
        timedOut,
        exitCode: code,
        durationMs,
        output: stdout + stderr,
      });
    });
  });
}

const opts = parseArgs(process.argv.slice(2));
let suites = await loadOfficialTestList();

if (opts.unitOnly) suites = suites.filter((s) => !isBrowserSuite(s));
if (opts.browserOnly) suites = suites.filter((s) => isBrowserSuite(s));
if (opts.recent > 0) suites = suites.slice(-opts.recent);
if (opts.filters.length > 0) {
  const regexes = opts.filters.map((p) => new RegExp(p, 'i'));
  suites = suites.filter((s) => regexes.some((re) => re.test(s)));
}

if (opts.list) {
  console.log(`Matched ${suites.length} suite(s):`);
  for (const s of suites) console.log(`  - tests/${s}.mjs (${isBrowserSuite(s) ? 'browser' : 'unit'})`);
  process.exit(0);
}

if (suites.length === 0) {
  console.error('No test suites matched the given filters.');
  process.exit(1);
}

// Separate unit vs browser concurrency to avoid starving Playwright Chromium instances
const cpuDefault = Math.min(6, Math.max(2, Math.floor(os.cpus().length / 2)));
const unitConcurrency = opts.jobs || cpuDefault;
const browserConcurrency = opts.jobs ? Math.min(opts.jobs, 3) : 2;

const tStart = performance.now();
const results = new Array(suites.length);
let aborted = false;

async function runPool(indices, limit) {
  let cursor = 0;
  const workers = Array.from({ length: Math.min(limit, indices.length) }, async () => {
    while (!aborted) {
      const pos = cursor++;
      if (pos >= indices.length) break;
      const idx = indices[pos];
      const res = await runSingleTest(suites[idx], opts.timeoutMs);
      results[idx] = res;
      if (!opts.json) {
        const badge = res.passed ? 'PASS' : res.timedOut ? 'TIME' : 'FAIL';
        console.log(`${badge} [${String(res.durationMs).padStart(5, ' ')}ms] ${res.file}`);
        if (!res.passed) {
          console.log(res.output.slice(-3000));
        }
      }
      if (!res.passed && opts.bail) {
        aborted = true;
        break;
      }
    }
  });
  await Promise.all(workers);
}

const unitIndices = [];
const browserIndices = [];
suites.forEach((s, i) => (isBrowserSuite(s) ? browserIndices : unitIndices).push(i));

if (!opts.json) {
  console.log(`Running ${suites.length} suite(s) (${unitIndices.length} unit @ ${unitConcurrency}x, ${browserIndices.length} browser @ ${browserConcurrency}x)...`);
}

await runPool(unitIndices, unitConcurrency);
if (!aborted && browserIndices.length > 0) {
  await runPool(browserIndices, browserConcurrency);
}

const finished = results.filter(Boolean);
const passed = finished.filter((r) => r.passed).length;
const failed = finished.filter((r) => !r.passed);
const totalMs = Math.round(performance.now() - tStart);

if (opts.writeReport && !aborted) {
  const version = JSON.parse(await fs.readFile(path.join(REPO_ROOT, 'VERSION.json'), 'utf8')).version;
  const build = JSON.parse(await fs.readFile(path.join(REPO_ROOT, 'build-info.json'), 'utf8'));
  const outDir = path.join(REPO_ROOT, 'docs/validation', version);
  await fs.mkdir(outDir, { recursive: true });
  await fs.writeFile(
    path.join(outDir, 'test-results.json'),
    JSON.stringify({ build, passed, total: finished.length, results: finished.map(({ file, passed: ok, output }) => ({ file, passed: ok, output })) }, null, 2) + '\n',
    'utf8'
  );
}

if (opts.json) {
  console.log(JSON.stringify({ passed, failed: failed.length, total: finished.length, totalMs, failures: failed }, null, 2));
} else {
  console.log(`\nSummary: ${passed}/${finished.length} passed in ${(totalMs / 1000).toFixed(2)}s.`);
  if (failed.length > 0) {
    console.log('Failed suites:');
    for (const f of failed) console.log(`  X ${f.file} (${f.durationMs}ms)`);
  }
}

if (failed.length > 0) process.exitCode = 1;
