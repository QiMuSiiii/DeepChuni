// Tests for scripts/dx-style-golden.mjs: comparison helpers and the page plan, then real captures in
// Chromium: the same build twice is identical, a no-op CSS rewrite is identical, a changed rule is
// found at the element and property it changes (and in the screenshots), masked subtrees are left
// out, and the whole run stays within the memory budget.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { REPO_ROOT } from '../scripts/dx-runtime.mjs';
import { PROPS, captureSide, compareCaptures, diffStyles, expandSnapshot, launchBrowser, memorySampler, parseArgs, prepareSide, snapshotStyles } from '../scripts/dx-style-golden.mjs';
import { STATES, THEMES, VIEWPORTS, plan } from '../scripts/dx-style-golden-pages.mjs';

// The judge is built to stay near 1.5 GiB (summed RSS of the process tree, which counts Chromium's
// shared pages more than once). Above that it warns; above 2 GiB it fails, leaving room for a busy
// machine without false alarms.
const MEMORY_TARGET = 1.5 * 2 ** 30;
const MEMORY_LIMIT = 2 * 2 ** 30;

// diffStyles: added, removed, changed property, changed box, class change.
{
  const el = (v, extra = {}) => ({ tag: 'div', cls: 'a', box: '0,0,10,10', v, ...extra });
  const base = PROPS.map(() => 'x');
  const color = PROPS.indexOf('color');
  const changedV = base.map((x, i) => (i === color ? 'red' : x));
  assert.deepEqual(diffStyles({ a: el(base) }, { a: el(base) }), []);
  const d = diffStyles({ a: el(base), gone: el(base) }, { a: el(changedV, { box: '0,0,10,12' }), fresh: el(base) });
  assert.deepEqual(d.map((x) => [x.key, x.kind]), [['a', 'changed'], ['gone', 'removed'], ['fresh', 'added']]);
  assert.deepEqual(d[0].changes, [{ prop: 'box', before: '0,0,10,10', after: '0,0,10,12' }, { prop: 'color', before: 'x', after: 'red' }]);
  assert.deepEqual(diffStyles({ a: el(base) }, { a: el(base, { cls: 'b' }) })[0].changes, [{ prop: 'class', before: 'a', after: 'b' }]);
  // A masked element compares only its box; a pseudo-element only its properties.
  assert.deepEqual(diffStyles({ m: { box: '1', masked: true } }, { m: { box: '1', masked: true } }), []);
  assert.deepEqual(diffStyles({ 'a::before': { v: base } }, { 'a::before': { v: changedV } })[0].changes.map((c) => c.prop), ['color']);
  assert.deepEqual(expandSnapshot({ strings: ['p', 'q'], elements: { a: { v: [1, 0, 1] }, m: { box: '', masked: true } } }), { a: { v: ['q', 'p', 'q'] }, m: { box: '', masked: true } });
}

// parseArgs: filters are checked against the page list.
assert.deepEqual(parseArgs(['--themes', 'xvx,clean-dark', '--viewports', '375x812']).themes, ['xvx', 'clean-dark']);
assert.throws(() => parseArgs(['--themes', 'nope']), /未知取值/);
assert.throws(() => parseArgs(['--states']), /需要一个值/);
assert.throws(() => parseArgs(['--concurrency', '2']), /未知参数/);
assert.equal(parseArgs(['--full', '--screenshots']).screenshots, true);

// The page plan: unique ids; the smoke plan stays small; the full plan has every theme, every
// required viewport and every state; --states replaces the plan.
for (const list of [THEMES, VIEWPORTS, STATES]) assert.equal(new Set(list.map((x) => x.id)).size, list.length);
assert.deepEqual(VIEWPORTS.map((v) => v.id), ['320x568', '375x812', '812x375', '768x1024', '1024x768', '1440x900']);
{
  const count = (jobs) => jobs.reduce((n, j) => n + j.states.length, 0);
  const smoke = plan();
  assert.ok(count(smoke) <= 100, `the smoke plan stays small (${count(smoke)} states)`);
  assert.deepEqual([...new Set(smoke.map((j) => j.viewport.id))], ['375x812', '812x375', '1440x900']);
  const full = plan({ full: true });
  assert.deepEqual([...new Set(full.map((j) => j.theme.id))], THEMES.map((t) => t.id), 'every theme is in the full plan');
  assert.deepEqual([...new Set(full.map((j) => j.viewport.id))], VIEWPORTS.map((v) => v.id), 'every viewport is in the full plan');
  assert.deepEqual([...new Set(full.flatMap((j) => j.states.map((s) => s.id)))].sort(), STATES.map((s) => s.id).sort(), 'every state is in the full plan');
  assert.ok(full.every((j) => j.states.some((s) => s.id === 'home')));
  assert.deepEqual(plan({ themes: ['mate'], viewports: ['320x568'], states: ['tab-op'] }).map((j) => [j.theme.id, j.viewport.id, j.states.map((s) => s.id)]), [['mate', '320x568', ['tab-op']]]);
}

// Writes a copy of a composed worker with its stylesheet (const CSS=<json>;) edited by `edit`, in a
// child process: the worker is 57 MB, and string work on it would stay in this process's memory.
function writeVariant(appFile, outFile, edit) {
  mkdirSync(path.dirname(outFile), { recursive: true });
  execFileSync(process.execPath, ['--input-type=module', '-e', `
    import { readFileSync, writeFileSync } from 'node:fs';
    const [src, out] = process.argv.slice(1);
    const code = readFileSync(src, 'utf8');
    const m = /\\nconst CSS=("(?:[^"\\\\]|\\\\.)*");\\n/.exec(code);
    if (!m) throw new Error('the worker carries the stylesheet as const CSS');
    const css = (${edit})(JSON.parse(m[1]));
    writeFileSync(out, code.slice(0, m.index) + '\\nconst CSS=' + JSON.stringify(css) + ';\\n' + code.slice(m.index + m[0].length));
  `, appFile, outFile], { stdio: ['ignore', 'inherit', 'inherit'] });
  return outFile;
}

mkdirSync(path.join(REPO_ROOT, '.work'), { recursive: true });
const tmp = mkdtempSync(path.join(REPO_ROOT, '.work', 'style-golden-test-'));
const memory = memorySampler();
let peak = null;
try {
  // Masking: a masked subtree contributes only its box, so changes inside it are not differences.
  {
    const browser = await launchBrowser();
    const page = await browser.newPage();
    const html = (color) => `<body><div id="m" class="x"><span style="color:${color}">a</span></div><p style="color:${color}">b</p><div hidden>c</div></body>`;
    const snap = async (color) => { await page.setContent(html(color)); return expandSnapshot(await page.evaluate(snapshotStyles, { props: PROPS, mask: ['.x'] })); };
    const red = await snap('red'), blue = await snap('blue');
    const centered = async (margin, width = 208) => {
      await page.setContent(`<main class="wrap" style="width:${width}px"><div id="layout" class="layout" style="width:100px;height:10px;margin:0 ${margin}"></div></main>`);
      return expandSnapshot(await page.evaluate(snapshotStyles, { props: PROPS, mask: [] }))['#layout'];
    };
    const auto = await centered('auto'), fixed = await centered('54px');
    assert.equal(auto.box, fixed.box);
    for (const prop of ['margin-left', 'margin-right']) {
      assert.equal(auto.v[PROPS.indexOf(prop)], 'auto');
      assert.equal(fixed.v[PROPS.indexOf(prop)], '54px');
    }
    assert.notEqual(auto.box, (await centered('auto', 240)).box);
    await browser.close();
    assert.equal(red['#m'].masked, true);
    assert.ok(!Object.keys(red).some((k) => k.startsWith('#m>')), 'nothing inside a masked element is recorded');
    assert.ok(!Object.keys(red).some((k) => k.includes('div:nth-of-type(2)')), 'display:none elements are not recorded');
    const diff = diffStyles(red, blue);
    assert.deepEqual(diff.map((d) => d.key), ['html>body:nth-of-type(1)>p:nth-of-type(1)'], 'only the unmasked paragraph differs');
    assert.ok(diff[0].changes.some((c) => c.prop === 'color' && c.after === 'rgb(0, 0, 255)'));
  }

  // Builds: the working tree, a no-op rewrite of its stylesheet, and one changed rule. Written to
  // disk and served one at a time, like the judge does.
  const { appFile: appA } = await prepareSide(null, path.join(tmp, 'a'));
  // Comments and line breaks between rules, and the last top-level block (a rule or an @media
  // block) repeated at the end.
  const appNoop = writeVariant(appA, path.join(tmp, 'noop', 'app.mjs'), `(css) => {
    let depth = 0, open = -1;
    for (let i = css.trimEnd().length - 1; i >= 0 && open < 0; i--) {
      if (css[i] === '}') depth++;
      else if (css[i] === '{' && --depth === 0) open = i;
    }
    const last = css.slice(css.lastIndexOf('}', open) + 1).trim();
    if (!(last.length > 10 && last.endsWith('}'))) throw new Error('last block not found');
    return css.replace(/\\}(?=[.#a-z])/g, '}\\n/* moved */\\n') + '\\n' + last;
  }`);
  const appMutated = writeVariant(appA, path.join(tmp, 'mutated', 'app.mjs'), `(css) => css + '\\n.tab[data-tab="records"]{word-spacing:7px;outline:3px solid rgb(255,0,0)!important}'`);

  const jobs = plan({ themes: ['xvx', 'clean-dark'], viewports: ['375x812'], states: ['home', 'tab-records', 'dialog-helpDialog'] });
  const capture = async (name, appFile) => {
    const file = path.join(tmp, name + '.ndjson'), shotsDir = path.join(tmp, 'shots', name);
    await captureSide({ appFile, root: REPO_ROOT, jobs, file, shotsDir });
    return { file, shotsDir };
  };
  const compare = (a, b) => compareCaptures(a.file, b.file, { shots: { base: a.shotsDir, head: b.shotsDir, out: path.join(tmp, 'shots', 'diff') } });
  const first = await capture('first', appA);
  const again = await capture('again', appA);

  const same = await compare(first, again);
  assert.equal(same.captures, 6);
  assert.ok(same.elements > 1000, `captures cover the page (${same.elements} elements)`);
  assert.deepEqual(same.unreached, [], 'every state in the page list is reached');
  assert.equal(same.identical, true, 'the same build twice is identical: ' + JSON.stringify(same.diffs.slice(0, 2)).slice(0, 1500));
  assert.equal(same.pixelDiffs, 0);

  const moved = await compare(first, await capture('noop', appNoop));
  assert.equal(moved.identical, true, 'a no-op CSS rewrite is identical: ' + JSON.stringify(moved.diffs.slice(0, 2)).slice(0, 1500));

  const changed = await compare(first, await capture('mutated', appMutated));
  assert.equal(changed.identical, false, 'a changed rule is detected');
  assert.equal(changed.styleDiffs, 6, 'in every state, since the tab bar is always visible');
  for (const c of changed.diffs) {
    const hit = c.diffs.find((d) => d.kind === 'changed' && d.changes.some((x) => x.prop === 'word-spacing' && x.after === '7px'));
    assert.ok(hit, `word-spacing on the records tab is reported in ${c.id}`);
    assert.match(hit.cls, /\btab\b/);
  }
  assert.ok(changed.pixelDiffs > 0, 'and the screenshots differ');

  // Every state in the page list opens (its `ready` selector matches), on one theme and viewport.
  const all = path.join(tmp, 'all.ndjson');
  await captureSide({ appFile: appA, root: REPO_ROOT, jobs: plan({ themes: ['xvx'], viewports: ['1440x900'], states: STATES.map((st) => st.id) }), file: all });
  const reach = await compareCaptures(all, all);
  assert.equal(reach.captures, STATES.length);
  assert.deepEqual(reach.unreached.map((u) => u.id), [], 'every state in the page list opens');
} finally {
  peak = memory.stop();
  rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
}
// Checked after the run, so that a failure above is not hidden by this one.
if (peak !== null) {
  console.log(`style-golden: peak memory ${(peak / 2 ** 20).toFixed(0)} MiB`);
  if (peak >= MEMORY_TARGET) console.warn(`style-golden: warning: peak memory is above the 1.5 GiB target`);
  assert.ok(peak < MEMORY_LIMIT, `peak memory ${(peak / 2 ** 20).toFixed(0)} MiB is within the 2 GiB limit`);
}
console.log('style-golden ok');
