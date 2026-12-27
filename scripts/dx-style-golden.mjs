#!/usr/bin/env node
// Visual and computed-style judge: builds the front end of a base ref and of the working tree (or
// another ref), opens each in Chromium with the same deterministic data, visits the page list in
// scripts/dx-style-golden-pages.mjs (themes × viewports × page states) and compares, element by
// element, the computed styles of everything visible; screenshots are an optional second signal.
// Used before/after CSS consolidation and front-end refactors, which must not change any computed
// style (docs/ENGINEERING.md section 4).
//
//   node scripts/dx-style-golden.mjs                       # smoke plan; base = merge-base(HEAD, origin/main), head = working tree
//   node scripts/dx-style-golden.mjs --base origin/main --head HEAD
//   node scripts/dx-style-golden.mjs --full                # the full plan (CI: about 16 GB and plenty of time)
//   node scripts/dx-style-golden.mjs --themes xvx,clean-dark --viewports 375x812 --states home,tab-records
//   node scripts/dx-style-golden.mjs --screenshots         # also compare screenshots
//   node scripts/dx-style-golden.mjs --explain             # differences the diff announces do not fail (feature work)
//   node scripts/dx-style-golden.mjs --shard 1/3           # a part of the plan, to spread it over machines
//   node scripts/dx-style-golden.mjs --list                # print the capture plan
//
// Memory: the sides run strictly one after the other, and only one of each thing is alive at a time:
// a short-lived child process extracts the ref and composes the worker (about 450 MiB), then one
// server child (about 400 MiB) and one Chromium with one page capture every state, writing each
// page load's states to an NDJSON file; the files are compared afterwards, one state at a time.
// The smoke plan runs near 1.2 GiB in all, with peaks near 1.45 GiB (tests/style-golden.mjs warns
// above 1.5 GiB and fails above 2 GiB).
//
// Determinism: the server child runs with frozen time and seeded randomness (api-golden's
// installDeterminism) on a fresh in-memory database; the browser gets a paused page clock that this
// script advances in fixed steps, seeded Math.random, a fresh profile (so the built-in demo player),
// and no network beyond the local server. Animations are stopped before each capture. Subtrees in
// MASK are left out, and digits in FREEZE_TEXT are zeroed.
// Computed styles and layout boxes decide the result. Screenshots are a supporting signal: a state
// whose screenshots differ while every computed style and box is the same is reported as a warning
// (a font or image that finished rendering at a different moment), not as a difference.
// Exit codes: 0 identical, 1 differences found, 2 usage or build error, or a page state that opened
// on neither side.
import { spawn } from 'node:child_process';
import http from 'node:http';
import { createReadStream, createWriteStream, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { REPO_ROOT, composeInMemory } from './dx-runtime.mjs';
import { extractRef, mergeBase } from './build-fingerprint.mjs';
import { changedNames, explainState } from './dx-style-explain.mjs';
import { MASK, FREEZE_TEXT, THEMES, VIEWPORTS, STATES, plan as buildPlan } from './dx-style-golden-pages.mjs';

const SELF = fileURLToPath(import.meta.url);
const trace = process.env.STYLE_GOLDEN_TRACE ? (m) => process.stderr.write(`[${(performance.now() / 1000).toFixed(1)}] ${m}\n`) : () => {};
// Beyond what compose reads, a side's server needs the database layer and migrations of the same ref.
const RUNTIME_INPUTS = ['drizzle', 'scripts/local-db.mjs', 'scripts/jacket-assets90.mjs'];
const FIXED_TIME = Date.UTC(2030, 0, 1, 4, 0, 0);
const SEED = 1;
// Element differences kept per state (all are counted): a change to a global rule touches every element.
const MAX_KEPT_DIFFS = 300;
// Page clock: advanced in STEP_MS steps, SETTLE_STEPS after loading and after each state change.
const STEP_MS = 500;
const SETTLE_STEPS = 4;
const LOAD_STEPS = 12;
const CLOSE_STEPS = 2;
const NETWORK_QUIET_MS = 60;
// Per screenshot; generous because a busy machine renders slowly.
const SHOT_TIMEOUT_MS = 120000;
// Network and image waits; generous for the same reason.
const SETTLE_TIMEOUT_MS = 60000;
// Chromium is restarted after this many jobs (page loads), so a long run cannot grow without bound.
const BROWSER_RESTART_JOBS = 6;
// A page's memory grows with every state it opens, so a job with more states than this is split
// over several page loads.
const STATES_PER_LOAD = 7;
const pageLoads = (jobs) => jobs.flatMap((job) => Array.from({ length: Math.ceil(job.states.length / STATES_PER_LOAD) }, (_, i) => ({ ...job, states: job.states.slice(i * STATES_PER_LOAD, (i + 1) * STATES_PER_LOAD) })));
const PIXEL_TOLERANCE = 8;
const PIXEL_THRESHOLD = 0.0005;

// Computed properties compared for every element and for ::before / ::after: box and layout,
// typography, colours and painting, visibility. Shorthands are left out; their longhands are here.
export const PROPS = [
  'display', 'position', 'float', 'clear', 'box-sizing', 'top', 'right', 'bottom', 'left', 'z-index',
  'width', 'height', 'min-width', 'min-height', 'max-width', 'max-height', 'aspect-ratio',
  'margin-top', 'margin-right', 'margin-bottom', 'margin-left',
  'padding-top', 'padding-right', 'padding-bottom', 'padding-left',
  'border-top-width', 'border-right-width', 'border-bottom-width', 'border-left-width',
  'border-top-style', 'border-right-style', 'border-bottom-style', 'border-left-style',
  'border-top-color', 'border-right-color', 'border-bottom-color', 'border-left-color',
  'border-top-left-radius', 'border-top-right-radius', 'border-bottom-right-radius', 'border-bottom-left-radius',
  'border-image-source', 'outline-style', 'outline-width', 'outline-color', 'outline-offset',
  'flex-direction', 'flex-wrap', 'flex-grow', 'flex-shrink', 'flex-basis', 'order',
  'align-items', 'align-self', 'align-content', 'justify-content', 'justify-items', 'justify-self', 'row-gap', 'column-gap',
  'grid-template-columns', 'grid-template-rows', 'grid-template-areas', 'grid-auto-flow', 'grid-auto-columns', 'grid-auto-rows',
  'grid-column-start', 'grid-column-end', 'grid-row-start', 'grid-row-end',
  'overflow-x', 'overflow-y', 'text-overflow', 'table-layout', 'border-collapse', 'vertical-align', 'list-style-type', 'list-style-position',
  'transform', 'transform-origin', 'translate', 'rotate', 'scale', 'perspective',
  'opacity', 'visibility', 'isolation', 'mix-blend-mode', 'filter', 'backdrop-filter', 'clip-path', 'mask-image', '-webkit-mask-image',
  'font-family', 'font-size', 'font-weight', 'font-style', 'font-stretch', 'font-variant-numeric', 'font-feature-settings',
  'line-height', 'letter-spacing', 'word-spacing', 'text-align', 'text-transform', 'text-indent',
  'text-decoration-line', 'text-decoration-style', 'text-decoration-color', 'text-underline-offset',
  'white-space-collapse', 'text-wrap-mode', 'word-break', 'overflow-wrap', 'line-break', 'writing-mode', '-webkit-line-clamp',
  'color', '-webkit-text-fill-color', '-webkit-text-stroke-width', '-webkit-text-stroke-color', 'text-shadow',
  'background-color', 'background-image', 'background-size', 'background-position-x', 'background-position-y',
  'background-repeat', 'background-clip', 'background-origin', 'background-attachment', 'background-blend-mode',
  'box-shadow', 'object-fit', 'object-position', 'image-rendering', 'color-scheme', 'accent-color', 'caret-color',
  'scrollbar-width', 'scrollbar-color', 'cursor', 'pointer-events', 'user-select', 'touch-action', 'appearance', 'resize',
  'text-decoration-thickness', 'text-rendering', 'will-change', 'contain', 'content-visibility',
  'overscroll-behavior-x', 'overscroll-behavior-y',
  'fill', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-opacity', 'stroke-dasharray',
  // Motion is stopped before capture, so its definition is compared instead.
  'animation-name', 'animation-duration', 'animation-delay', 'animation-timing-function', 'animation-iteration-count',
  'animation-direction', 'animation-fill-mode', 'transition-property', 'transition-duration', 'transition-delay',
  'transition-timing-function',
  'content',
];

// ---------- server (child process, one per side) ----------

function stubBucket() {
  const objects = new Map();
  return {
    async get(key) { return objects.get(key) ?? null; },
    async head(key) { return objects.get(key) ?? null; },
    async put(key) { objects.set(key, null); return { key }; },
    async delete() {},
    async list() { return { objects: [], truncated: false }; },
  };
}

async function serve(appFile, root) {
  const { installDeterminism } = await import('./api-golden.mjs');
  installDeterminism(SEED);
  const { localDB } = await import(pathToFileURL(path.join(root, 'scripts/local-db.mjs')).href);
  const { jacketAssets90 } = await import(pathToFileURL(path.join(root, 'scripts/jacket-assets90.mjs')).href);
  const worker = (await import(pathToFileURL(appFile).href)).default;
  const env = {
    DB: localDB(':memory:'),
    DATA_KEY: '67'.repeat(32),
    LXNS_CATALOG_VERSION: '24000',
    ASSETS: jacketAssets90(pathToFileURL(path.join(root, 'src/assets/jackets90') + path.sep)),
    SOCIAL_IMAGES: stubBucket(),
  };
  // The worker never reaches the network here; anything it tries gets a 503.
  globalThis.fetch = async () => new Response('{"error":"offline in style-golden"}', { status: 503, headers: { 'Content-Type': 'application/json' } });
  const server = http.createServer(async (req, res) => {
    try {
      const chunks = [];
      for await (const c of req) chunks.push(c);
      const headers = new Headers();
      for (const [k, v] of Object.entries(req.headers)) if (v !== undefined) headers.set(k, Array.isArray(v) ? v.join(', ') : v);
      headers.set('CF-Connecting-IP', '192.0.2.1');
      const init = { method: req.method, headers };
      if (!['GET', 'HEAD'].includes(req.method)) { init.body = Buffer.concat(chunks); init.duplex = 'half'; }
      const origin = 'http://' + (req.headers.host || '127.0.0.1');
      const response = await worker.fetch(new Request(origin + req.url, init), { ...env, PUBLIC_ORIGIN: origin }, { waitUntil: (p) => Promise.resolve(p).catch(() => {}), passThroughOnException() {} });
      const out = new Headers(response.headers);
      if (out.has('Set-Cookie')) out.set('Set-Cookie', out.get('Set-Cookie').replace(/;\s*Secure/gi, ''));
      res.writeHead(response.status, Object.fromEntries(out));
      res.end(Buffer.from(await response.arrayBuffer()));
    } catch (e) {
      res.writeHead(500, { 'Content-Type': 'text/plain' });
      res.end('style-golden server error: ' + (e?.message || e));
    }
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  process.stdin.on('end', () => process.exit(0)).resume();
  process.stdout.write(JSON.stringify({ port: server.address().port }) + '\n');
}

function startServer(appFile, root) {
  return new Promise((resolve, reject) => {
    // stdin stays open as a lifeline: the server exits when this process goes away.
    // --optimize-for-size: the worker module is large, and this keeps the server near 360 MiB.
    const child = spawn(process.execPath, ['--optimize-for-size', SELF, '--serve', appFile, root], { stdio: ['pipe', 'pipe', 'pipe'] });
    // close() resolves once the child is gone, so its files can be removed right after.
    const exited = new Promise((done) => child.once('exit', done));
    let out = '', err = '';
    child.stderr.on('data', (d) => { err = (err + d).slice(-4000); });
    child.stdout.on('data', (d) => {
      out += d;
      const line = out.split('\n').find((l) => l.startsWith('{'));
      if (line) resolve({ url: 'http://127.0.0.1:' + JSON.parse(line).port, close: () => { child.kill(); return exited; } });
    });
    child.on('exit', (code) => reject(new Error(`服务进程退出（${code}）：${err.trim().slice(-800)}`)));
  });
}

// ---------- browser side ----------

// Runs in the page before any of its scripts: seeded Math.random.
function pageInit({ seed, storage }) {
  // Kept before the fake clock replaces it: settle() waits for real rendering frames with it.
  if (!window.__sgFrame) {
    const raf = window.requestAnimationFrame.bind(window);
    window.__sgFrame = (n = 2) => new Promise((resolve) => { const next = () => (n-- > 0 ? raf(next) : resolve()); next(); });
  }
  let a = seed >>> 0;
  Math.random = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  try { if (!sessionStorage.getItem('__sg')) { for (const [k, v] of Object.entries(storage)) localStorage.setItem(k, v); sessionStorage.setItem('__sg', '1'); } } catch {}
}

// Runs in the page: computed styles of every rendered element, keyed by a selector path that only
// uses ids (when unique) and :nth-of-type, so it does not change when classes change.
export function snapshotStyles({ props, mask }) {
  const SKIP = new Set(['HEAD', 'SCRIPT', 'STYLE', 'LINK', 'META', 'TEMPLATE', 'NOSCRIPT', 'TITLE', 'BASE']);
  const ids = new Map();
  for (const el of document.querySelectorAll('[id]')) ids.set(el.id, (ids.get(el.id) || 0) + 1);
  const maskSel = mask.join(',');
  const out = {};
  const sx = scrollX, sy = scrollY;
  const round = (n) => Math.round(n * 100) / 100;
  // Each side has its own port; URLs in values are compared without the origin.
  const origin = location.origin;
  // Values repeat a lot; each distinct string is sent once and elements carry indices into it.
  const strings = [], index = new Map();
  const intern = (v) => { let i = index.get(v); if (i === undefined) { i = strings.length; strings.push(v); index.set(v, i); } return i; };
  const read = (cs) => props.map((p) => { const v = cs.getPropertyValue(p); return intern(v.includes(origin) ? v.split(origin).join('') : v); });
  const visit = (el, key) => {
    const cs = getComputedStyle(el);
    if (cs.display === 'none') return;
    const masked = maskSel && el.matches(maskSel);
    const rects = el.getClientRects().length > 0;
    if ((rects || cs.display === 'contents') && cs.visibility !== 'hidden') {
      const r = el.getBoundingClientRect();
      const box = [round(r.left + sx), round(r.top + sy), round(r.width), round(r.height)].join(',');
      out[key] = masked ? { box, masked: true } : { tag: el.tagName.toLowerCase(), cls: typeof el.className === 'string' ? el.className.trim() : '', box, v: read(cs) };
      if (!masked) {
        // Chromium sometimes reports 0px for a centered auto margin (#160).
        // Compare the computed keyword and the actual box independently. Explicit
        // margins still use resolved pixels, even when they match today's centering.
        if (el.matches('main.wrap > .layout') && el.computedStyleMap) {
          const style = el.computedStyleMap();
          for (const prop of ['margin-left', 'margin-right']) {
            const index = props.indexOf(prop);
            if (index >= 0 && style.get(prop)?.value === 'auto') out[key].v[index] = intern('auto');
          }
        }
        for (const pseudo of ['::before', '::after', ...(el.tagName === 'DIALOG' && el.open ? ['::backdrop'] : [])]) {
          const ps = getComputedStyle(el, pseudo);
          if (pseudo === '::backdrop' || (ps.content !== 'none' && ps.content !== 'normal' && ps.display !== 'none')) out[key + pseudo] = { v: read(ps) };
        }
      }
    }
    if (masked) return;
    const counts = {};
    for (const child of el.children) {
      if (SKIP.has(child.tagName)) continue;
      const tag = child.tagName.toLowerCase();
      counts[tag] = (counts[tag] || 0) + 1;
      const k = child.id && ids.get(child.id) === 1 ? '#' + child.id : `${key}>${tag}:nth-of-type(${counts[tag]})`;
      visit(child, k);
    }
  };
  visit(document.documentElement, 'html');
  return { strings, elements: out };
}

// Expands snapshotStyles() output: property values back to strings (shared, so this is cheap).
export function expandSnapshot({ strings, elements }) {
  for (const e of Object.values(elements)) if (e.v) e.v = e.v.map((i) => strings[i]);
  return elements;
}

// The page clock is paused (see openPage), so timers, intervals, requestAnimationFrame and idle
// callbacks run only when this advances it: the same fake time on both sides, in the same steps,
// whatever the machine's speed. After each step it waits for the network to go quiet, so a
// response always lands between the same two steps. Then fonts and images near the viewport, and
// every animation stopped at a fixed point (finite ones finished, infinite ones paused at 0).
async function settle(page, net, errors, steps = SETTLE_STEPS) {
  const waitNetwork = async () => {
    const deadline = Date.now() + SETTLE_TIMEOUT_MS;
    while ((net.pending || Date.now() - net.last < NETWORK_QUIET_MS) && Date.now() < deadline) await new Promise((r) => setTimeout(r, 20));
    if (net.pending) throw new Error(`请求超过 ${SETTLE_TIMEOUT_MS / 1000} 秒未完成：${[...net.urls].slice(0, 3).join(', ')}`);
  };
  for (let i = 0; i < steps; i++) {
    trace(`settle step ${i} pending=${net.pending}`);
    await waitNetwork();
    // A timer that throws is a page error, not a failure of the run: the clock runs every other
    // due timer first and rethrows only the first error afterwards.
    await page.clock.runFor(STEP_MS).catch((e) => errors.push('timer: ' + String(e?.message || e).split('\n')[0].slice(0, 200)));
    // Rendering still runs in real time: IntersectionObserver / ResizeObserver callbacks fire on
    // rendering frames, so two real frames pass after each step.
    await page.evaluate(() => window.__sgFrame(2));
  }
  await waitNetwork();
  trace('settle: fonts, images, animations');
  // Page timers are frozen, so the waits for fonts and images are polled from here, in real time.
  const deadline = Date.now() + SETTLE_TIMEOUT_MS;
  for (;;) {
    const busy = await page.evaluate(() => {
      // Rendered images only (a lazy image in a hidden tab never loads), and lazy ones near the viewport.
      const near = (r) => r.bottom > -innerHeight && r.top < innerHeight * 2;
      const imgs = [...document.images].filter((i) => {
        if (i.complete || !i.getClientRects().length) return false;
        return i.loading !== 'lazy' || near(i.getBoundingClientRect());
      }).map((i) => i.currentSrc || i.src);
      return document.fonts?.status === 'loading' ? ['fonts', ...imgs] : imgs;
    });
    if (!busy.length) break;
    if (Date.now() > deadline) { trace('busy: ' + busy.slice(0, 5).join(' ')); errors.push('未加载完成：' + busy.slice(0, 3).join(', ')); break; }
    await new Promise((r) => setTimeout(r, 50));
  }
  await page.evaluate(async () => {
    await window.__sgFrame(2);
    for (const a of document.getAnimations()) {
      try {
        if (a.effect?.getComputedTiming().endTime === Infinity) { a.pause(); a.currentTime = 0; } else a.finish();
      } catch {}
    }
  });
  await waitNetwork();
}

function trackNetwork(page) {
  const net = { pending: 0, last: Date.now(), urls: new Set() };
  const done = (req) => { net.urls.delete(req.url()); net.pending = net.urls.size; net.last = Date.now(); };
  page.on('request', (req) => { net.urls.add(req.url()); net.pending = net.urls.size; net.last = Date.now(); });
  page.on('requestfinished', done);
  page.on('requestfailed', done);
  return net;
}

async function openPage(browser, server, job) {
  const context = await browser.newContext({
    viewport: { width: job.viewport.width, height: job.viewport.height },
    deviceScaleFactor: 1,
    locale: 'zh-CN',
    timezoneId: 'Asia/Shanghai',
    colorScheme: 'light',
    reducedMotion: 'no-preference',
    serviceWorkers: 'block',
  });
  await context.route('**/*', (route) => (route.request().url().startsWith(server.url + '/') ? route.continue() : route.abort('internetdisconnected')));
  await context.addInitScript(pageInit, { seed: SEED, storage: job.theme.storage });
  const page = await context.newPage();
  await page.clock.install({ time: FIXED_TIME });
  await page.clock.pauseAt(FIXED_TIME + 1000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e?.message || e).slice(0, 200)));
  const net = trackNetwork(page);
  await page.goto(server.url + '/', { waitUntil: 'load', timeout: 60000 });
  await settle(page, net, errors, LOAD_STEPS);
  return { context, page, net, errors };
}

// Opens one state, captures it, and undoes it. Returns the snapshot in its compact (interned) form
// as a JSON string, as written to the NDJSON file; the screenshot, if asked for, goes straight to
// `shotFile`.
async function captureState(side, state, mask, shotFile) {
  const { page, net, errors } = side;
  trace('state ' + state.id);
  if (state.open) await page.evaluate(state.open);
  await settle(page, net, errors);
  const reached = !state.ready || await page.evaluate((sel) => !!document.querySelector(sel), state.ready);
  // The clock stays paused from here to the screenshot, so the frozen text is not rewritten.
  if (FREEZE_TEXT.length) await page.evaluate((sel) => { for (const el of document.querySelectorAll(sel)) el.textContent = el.textContent.replace(/\d/g, '0'); }, FREEZE_TEXT.join(','));
  // Serialised in the page and passed on as one string: Playwright's structured transfer of the
  // object (hundreds of thousands of values) would cost this process a few hundred MiB.
  const snap = await page.evaluate(`JSON.stringify((${snapshotStyles})(${JSON.stringify({ props: PROPS, mask })}))`);
  if (shotFile) await page.screenshot({ path: shotFile, animations: 'disabled', caret: 'hide', mask: mask.map((m) => page.locator(m)), maskColor: '#ff00ff', timeout: SHOT_TIMEOUT_MS });
  if (state.close) {
    await page.evaluate(state.close);
    await settle(page, net, errors, CLOSE_STEPS);
  }
  return { snap, reached };
}

// ---------- comparison ----------

// Element-level differences between two snapshots: added, removed, and changed properties.
export function diffStyles(before, after, props = PROPS) {
  const diffs = [];
  const keys = [...new Set([...Object.keys(before), ...Object.keys(after)])];
  for (const key of keys) {
    const a = before[key], b = after[key];
    if (!a) { diffs.push({ key, kind: 'added', cls: b.cls, box: b.box }); continue; }
    if (!b) { diffs.push({ key, kind: 'removed', cls: a.cls, box: a.box }); continue; }
    const changes = [];
    if (a.box !== b.box) changes.push({ prop: 'box', before: a.box, after: b.box });
    if (a.masked !== b.masked) changes.push({ prop: 'masked', before: String(!!a.masked), after: String(!!b.masked) });
    if (a.v && b.v) for (let i = 0; i < props.length; i++) if (a.v[i] !== b.v[i]) changes.push({ prop: props[i], before: a.v[i], after: b.v[i] });
    if (a.cls !== undefined && a.cls !== b.cls) changes.push({ prop: 'class', before: a.cls, after: b.cls });
    if (changes.length) diffs.push({ key, kind: 'changed', cls: (b.cls ?? a.cls) || '', changes });
  }
  return diffs;
}

// Element-level diffs whose only change is the layout box are reported apart from those that change
// a style property: a style change usually moves many boxes, and the moved boxes are a consequence.
function summarize(diffs) {
  const styled = diffs.filter((d) => d.kind !== 'changed' || d.changes.some((c) => c.prop !== 'box'));
  return { total: diffs.length, styled: styled.length, boxOnly: diffs.length - styled.length };
}

// Pixel comparison in the browser (no image library needed): counts pixels whose channels differ by
// more than PIXEL_TOLERANCE, and draws a diff image (changed pixels red over a faded copy of the base).
async function comparePixels(util, a, b) {
  if (a.equals(b)) return { changed: 0, ratio: 0 };
  return util.evaluate(async ({ a, b, tolerance }) => {
    const load = async (s) => createImageBitmap(await (await fetch('data:image/png;base64,' + s)).blob());
    const [ia, ib] = await Promise.all([load(a), load(b)]);
    const w = Math.max(ia.width, ib.width), h = Math.max(ia.height, ib.height);
    const px = (img) => { const c = new OffscreenCanvas(w, h); const x = c.getContext('2d'); x.drawImage(img, 0, 0); return x.getImageData(0, 0, w, h).data; };
    const da = px(ia), db = px(ib);
    const out = new OffscreenCanvas(w, h), ctx = out.getContext('2d'), img = ctx.createImageData(w, h);
    let changed = 0;
    for (let i = 0; i < da.length; i += 4) {
      const diff = Math.abs(da[i] - db[i]) > tolerance || Math.abs(da[i + 1] - db[i + 1]) > tolerance || Math.abs(da[i + 2] - db[i + 2]) > tolerance || Math.abs(da[i + 3] - db[i + 3]) > tolerance;
      if (diff) { changed++; img.data.set([255, 0, 0, 255], i); }
      else { const g = (da[i] + da[i + 1] + da[i + 2]) / 3; img.data.set([g, g, g, 60], i); }
    }
    ctx.putImageData(img, 0, 0);
    const blob = await out.convertToBlob({ type: 'image/png' });
    const bytes = new Uint8Array(await blob.arrayBuffer());
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return { changed, ratio: changed / (w * h), diffPng: btoa(bin) };
  }, { a: a.toString('base64'), b: b.toString('base64'), tolerance: PIXEL_TOLERANCE });
}

// ---------- run ----------

const shotName = (id) => id.replace(/\//g, '__') + '.png';

// One job: a fresh browser context loaded at the job's theme and viewport, then each state in turn.
// Returns the NDJSON lines, so that a job that fails can be run again without leaving half a job.
async function captureJob(browser, server, job, { mask, shotsDir }) {
  const side = await openPage(browser, server, job);
  try {
    const lines = [];
    for (const state of job.states) {
      const id = `${job.theme.id}/${job.viewport.id}/${state.id}`;
      const { snap, reached } = await captureState(side, state, mask, shotsDir && path.join(shotsDir, shotName(id)));
      lines.push(`{"id":${JSON.stringify(id)},"reached":${reached},"snap":${snap}}`);
    }
    return { lines, errors: side.errors };
  } finally {
    await side.context.close().catch(() => {});
  }
}

// Captures every job of the plan for one build into `file` (NDJSON: one line per state, then
// {"end":true,"errors":[...]}). One server, one browser, one page at a time. A job's lines are
// written when the job (one page load: all its states) is done, so a failed job can run again
// whole; `onState(n)` reports n more states written.
export async function captureSide({ appFile, root, jobs, file, shotsDir = null, mask = MASK, onState }) {
  if (shotsDir) mkdirSync(shotsDir, { recursive: true });
  mkdirSync(path.dirname(file), { recursive: true });
  const out = createWriteStream(file);
  const write = (line) => new Promise((resolve, reject) => out.write(line + '\n', (e) => (e ? reject(e) : resolve())));
  const server = await startServer(appFile, root);
  const errors = new Set();
  let browser = null, jobsOnBrowser = 0;
  try {
    for (const job of pageLoads(jobs)) {
      for (let attempt = 0; ; attempt++) {
        if (!browser || jobsOnBrowser >= BROWSER_RESTART_JOBS) {
          await browser?.close();
          browser = await launchBrowser();
          jobsOnBrowser = 0;
        }
        jobsOnBrowser++;
        try {
          const done = await captureJob(browser, server, job, { mask, shotsDir });
          for (const line of done.lines) await write(line);
          onState?.(done.lines.length);
          done.errors.forEach((e) => errors.add(e));
          break;
        } catch (e) {
          // A job that fails (a timeout on a busy machine) runs once more, in a fresh browser.
          await browser.close().catch(() => {});
          browser = null;
          if (attempt) throw new Error(`${job.theme.id}/${job.viewport.id}：${e?.message || e}`);
          trace(`retry ${job.theme.id}/${job.viewport.id}: ${String(e?.message || e).split('\n')[0]}`);
        }
      }
    }
    await write(JSON.stringify({ end: true, errors: [...errors] }));
  } finally {
    await browser?.close().catch(() => {});
    await server.close();
    // 'close', not 'finish': the file must be closed before its directory can be removed.
    await new Promise((resolve) => { out.once('close', resolve); out.end(); });
  }
}

function lineReader(file) {
  const input = createReadStream(file);
  const rl = readline.createInterface({ input, crlfDelay: Infinity });
  const it = rl[Symbol.asyncIterator]();
  // Closed explicitly: reading stops at the end line, and an open file keeps its directory busy.
  it.close = () => new Promise((resolve) => {
    rl.close();
    if (input.closed) return resolve();
    input.once('close', resolve);
    input.destroy();
  });
  return it;
}

// Compares two capture files state by state (only one state of each side is in memory at a time).
// With `shots` = {base, head, out}, screenshots are compared too and diff images written to `out`.
// With `names` (from changedNames), differences the diff does not explain are listed per state.
export async function compareCaptures(baseFile, headFile, { shots = null, names = null } = {}) {
  const a = lineReader(baseFile), b = lineReader(headFile);
  const captures = [], unreached = [];
  let pageErrors = null, browser = null;
  try {
    browser = shots ? await launchBrowser() : null;
    const util = browser ? await browser.newPage() : null;
    for (;;) {
      const [la, lb] = await Promise.all([a.next(), b.next()]);
      if (la.done || lb.done) break;
      const ra = JSON.parse(la.value), rb = JSON.parse(lb.value);
      if (ra.end || rb.end) {
        if (!(ra.end && rb.end)) throw new Error('两侧记录的状态数不同');
        pageErrors = { before: ra.errors, after: rb.errors };
        break;
      }
      if (ra.id !== rb.id) throw new Error(`两侧记录的状态顺序不同：${ra.id} / ${rb.id}`);
      const before = expandSnapshot(ra.snap), after = expandSnapshot(rb.snap);
      const diffs = diffStyles(before, after);
      let pixels = null;
      if (util) {
        const px = await comparePixels(util, readFileSync(path.join(shots.base, shotName(ra.id))), readFileSync(path.join(shots.head, shotName(ra.id))));
        pixels = { changed: px.changed, ratio: px.ratio, differs: px.ratio > PIXEL_THRESHOLD };
        if (px.diffPng && pixels.differs) {
          mkdirSync(shots.out, { recursive: true });
          writeFileSync(path.join(shots.out, shotName(ra.id)), Buffer.from(px.diffPng, 'base64'));
        }
      }
      if (!ra.reached || !rb.reached) unreached.push({ id: ra.id, before: ra.reached, after: rb.reached });
      captures.push({ id: ra.id, elements: [Object.keys(before).length, Object.keys(after).length], ...summarize(diffs), diffs: diffs.slice(0, MAX_KEPT_DIFFS), pixels, ...(names && { unexplained: explainState(before, after, diffs, names) }) });
    }
  } finally {
    await Promise.all([a.close(), b.close()]);
    await browser?.close();
  }
  if (!pageErrors) throw new Error('记录文件不完整（缺少结尾行），捕获过程可能中断了');
  const styleDiffs = captures.filter((c) => c.total > 0);
  const pixelDiffs = captures.filter((c) => c.pixels?.differs);
  return {
    // Screenshot differences count only together with a style or box difference (see the header).
    identical: styleDiffs.length === 0 && unreached.every((u) => u.before === u.after),
    ...(names && { unexplained: captures.reduce((n, c) => n + c.unexplained.length, 0) }),
    unreached,
    captures: captures.length,
    elements: captures.reduce((n, c) => n + c.elements[0], 0),
    styleDiffs: styleDiffs.length,
    pixelDiffs: shots ? pixelDiffs.length : null,
    pageErrors,
    diffs: captures.filter((c) => c.total > 0 || c.pixels?.differs),
  };
}

// Two captures of identical builds can differ in a state or two (for example the used value of an auto
// margin). When only a few states are in question, their page loads are captured again from the start, and
// an element whose difference is gone counts as noise: listed separately, not in the result. An element
// that differs again in any way keeps its difference, and so does a state that could not be compared
// again. More states than this are not noise. `again` captures the given jobs and returns their report.
const MAX_RECAPTURED_STATES = 10;
export async function confirmDifferences(report, jobs, names, again) {
  const list = (c) => (names ? c.unexplained : c.diffs);
  const states = new Set(report.diffs.filter((c) => list(c).length).map((c) => c.id));
  if (!states.size || states.size > MAX_RECAPTURED_STATES) return report;
  const second = await again(pageLoads(jobs).filter((j) => j.states.some((s) => states.has(`${j.theme.id}/${j.viewport.id}/${s.id}`))));
  const unconfirmed = [];
  for (const c of report.diffs) {
    const now = second.diffs.find((d) => d.id === c.id);
    if (!states.has(c.id) || second.unreached.some((u) => u.id === c.id) || [c, now].some((d) => d && d.total > d.diffs.length)) continue;
    const back = new Set((now?.diffs || []).map((d) => d.key)), gone = list(c).filter((d) => !back.has(d.key));
    // Without attribution a state counts as a whole.
    if (!gone.length || (!names && gone.length < c.diffs.length)) continue;
    unconfirmed.push({ id: c.id, diffs: gone });
    if (names) c.unexplained = c.unexplained.filter((d) => back.has(d.key));
    else Object.assign(c, summarize([]), { diffs: [] });
  }
  const diffs = report.diffs.filter((c) => c.total > 0 || c.pixels?.differs), styleDiffs = diffs.filter((c) => c.total > 0).length;
  return { ...report, diffs, styleDiffs, unconfirmed,
    identical: styleDiffs === 0 && report.unreached.every((u) => u.before === u.after),
    ...(names && { unexplained: diffs.reduce((n, c) => n + c.unexplained.length, 0) }) };
}

// Peak resident memory of this process and all its descendants (server child, Chromium), sampled
// from /proc once a second. Linux only; elsewhere it reports nothing.
export function memorySampler(rootPid = process.pid) {
  let peak = 0;
  const sample = () => {
    try {
      const procs = new Map();
      for (const d of readdirSync('/proc')) {
        if (!/^\d+$/.test(d)) continue;
        try {
          const stat = readFileSync(`/proc/${d}/stat`, 'utf8');
          const ppid = Number(stat.slice(stat.lastIndexOf(')') + 2).split(' ')[1]);
          procs.set(Number(d), { ppid, rss: Number(readFileSync(`/proc/${d}/statm`, 'utf8').split(' ')[1]) * 4096 });
        } catch {}
      }
      let total = 0;
      const stack = [rootPid];
      while (stack.length) {
        const pid = stack.pop();
        total += procs.get(pid)?.rss || 0;
        for (const [child, p] of procs) if (p.ppid === pid) stack.push(child);
      }
      peak = Math.max(peak, total);
    } catch {}
  };
  const timer = process.platform === 'linux' ? setInterval(sample, 1000) : null;
  timer?.unref();
  return { stop: () => { if (timer) { clearInterval(timer); sample(); } return timer ? peak : null; } };
}

// The same (element, property, before → after) usually shows up in many captures; group by it.
function groupDiffs(report) {
  const groups = new Map();
  for (const c of report.diffs) {
    for (const d of c.diffs) {
      const sig = d.kind === 'changed'
        ? d.changes.filter((x) => x.prop !== 'box').map((x) => `${x.prop}: ${x.before} → ${x.after}`).join('; ') || 'box'
        : d.kind;
      const k = d.key + '\u0000' + sig;
      if (!groups.has(k)) groups.set(k, { key: d.key, cls: d.cls, sig, captures: [] });
      groups.get(k).captures.push(c.id);
    }
  }
  return [...groups.values()].sort((a, b) => (a.sig === 'box') - (b.sig === 'box') || b.captures.length - a.captures.length);
}

export function printReport(report, labels, outDir) {
  console.log(`计算样式与截图对比：${labels.before} → ${labels.after}（${report.captures} 个状态，基准侧 ${report.elements} 个元素）`);
  const errs = (side) => report.pageErrors[side];
  if (errs('before').join() !== errs('after').join()) {
    for (const side of ['before', 'after']) for (const e of errs(side)) if (!errs(side === 'before' ? 'after' : 'before').includes(e)) console.log(`注意：只在${labels[side]}出现的页面脚本错误：${e}`);
  }
  if (report.unconfirmed?.length) console.log(`复查：${report.unconfirmed.map((c) => c.id).join('、')} 的差异重新截取后没有再出现，按截取误差处理，不计入结果。`);
  for (const u of report.unreached) {
    if (u.before === u.after) console.log(`注意：两侧都没有打开状态 ${u.id}（页面清单的 ready 选择器不匹配），这一项没有覆盖到，需更新 scripts/dx-style-golden-pages.mjs（退出码 2）`);
    else console.log(`状态 ${u.id} 只在${u.before ? labels.before : labels.after}打开了`);
  }
  const pix = report.diffs.filter((c) => c.pixels?.differs);
  const shotsAt = () => path.relative(REPO_ROOT, path.join(outDir || '', 'shots'));
  if (report.identical) {
    if (pix.length) {
      console.log(`注意：${pix.length} 个状态只有截图不同（计算样式与布局框一致，通常是字体或图片渲染时机不同），不计为差异，请看差异图确认（${shotsAt()}）：`);
      for (const c of pix.slice(0, 20)) console.log(`  ${c.id}: ${c.pixels.changed} 像素（${(c.pixels.ratio * 100).toFixed(3)}%）`);
    }
    console.log(`结果：全部一致（每个可见元素的计算样式与布局框${report.pixelDiffs === null ? '' : pix.length ? '' : '、每张截图'}）`);
    return;
  }
  const groups = groupDiffs(report);
  const styled = groups.filter((g) => g.sig !== 'box');
  const boxOnly = groups.filter((g) => g.sig === 'box');
  const where = (g) => g.captures.length > 3 ? `${g.captures.slice(0, 3).join(', ')} 等 ${g.captures.length} 处` : g.captures.join(', ');
  for (const g of styled.slice(0, 40)) {
    console.log(`\n${g.key}${g.cls ? `  (.${g.cls.split(/\s+/).join('.')})` : ''}`);
    console.log(`  ${g.sig.length > 400 ? g.sig.slice(0, 397) + '...' : g.sig}`);
    console.log(`  出现在：${where(g)}`);
  }
  if (styled.length > 40) console.log(`\n…另有 ${styled.length - 40} 组样式差异（--json 查看全部）`);
  const cut = report.diffs.filter((c) => c.total > c.diffs.length).length;
  if (cut) console.log(`\n${cut} 个状态的元素差异超过 ${MAX_KEPT_DIFFS} 个，只记录了前 ${MAX_KEPT_DIFFS} 个（计数是完整的）。`);
  if (boxOnly.length) console.log(`\n另有 ${boxOnly.length} 个元素只有布局框（位置或尺寸）变化，通常是上面样式差异的连带结果。`);
  if (pix.length) {
    console.log(`\n截图不同的状态（${pix.length} 个；截图与差异图在 ${shotsAt()}）：`);
    for (const c of pix.slice(0, 20)) console.log(`  ${c.id}: ${c.pixels.changed} 像素（${(c.pixels.ratio * 100).toFixed(3)}%）${c.total ? '' : '，计算样式一致'}`);
    if (pix.length > 20) console.log(`  …另有 ${pix.length - 20} 个`);
  }
  console.log(`\n结果：${report.styleDiffs} 个状态计算样式不同${report.pixelDiffs === null ? '' : `，${report.pixelDiffs} 个状态截图不同`}。每一处都必须能对应到本次改动，否则判定失败。`);
}

function printUnexplained(report) {
  if (!report.unexplained) {
    if (!report.identical) console.log('\n归因：以上差异都能对应到本次改动的选择器或标记，或是它们造成的位置变化。请看截图确认效果符合预期。');
    return;
  }
  console.log(`\n归因：${report.unexplained} 处差异对应不到本次改动的选择器或标记（全局规则的改动也列在这里），请确认是否为意外影响：`);
  for (const g of groupDiffs({ diffs: report.diffs.map((c) => ({ id: c.id, diffs: c.unexplained })) }).slice(0, 30)) {
    console.log(`  ${g.key}${g.cls ? `  (.${g.cls.split(/\s+/).join('.')})` : ''}\n    ${g.sig.slice(0, 300)}\n    ${g.captures.length} 个状态，如 ${g.captures.slice(0, 2).join(', ')}`);
  }
}

// ---------- CLI ----------

export function parseArgs(argv) {
  const opts = { base: null, head: null, themes: null, viewports: null, states: null, full: false, screenshots: false, json: false, list: false, help: false, explain: false, shard: [1, 1] };
  const value = (i, flag) => {
    const v = argv[i];
    if (!v || v.startsWith('--')) throw new Error(flag + ' 需要一个值');
    return v;
  };
  const list = (v, known, flag) => {
    const items = v.split(',').map((s) => s.trim()).filter(Boolean);
    const bad = items.filter((x) => !known.includes(x));
    if (bad.length) throw new Error(`${flag} 未知取值：${bad.join(', ')}（可选：${known.join(', ')}）`);
    return items;
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--base') opts.base = value(++i, a);
    else if (a === '--head') opts.head = value(++i, a);
    else if (a === '--themes') opts.themes = list(value(++i, a), THEMES.map((t) => t.id), a);
    else if (a === '--viewports') opts.viewports = list(value(++i, a), VIEWPORTS.map((v) => v.id), a);
    else if (a === '--states') opts.states = list(value(++i, a), STATES.map((s) => s.id), a);
    else if (a === '--full') opts.full = true;
    else if (a === '--screenshots') opts.screenshots = true;
    else if (a === '--explain') opts.explain = true;
    else if (a === '--shard') {
      const [k, n] = value(++i, a).split('/').map(Number);
      if (!(Number.isInteger(k) && Number.isInteger(n) && k >= 1 && k <= n)) throw new Error('--shard 需要 k/n，且 1 <= k <= n');
      opts.shard = [k, n];
    }
    else if (a === '--json') opts.json = true;
    else if (a === '--list') opts.list = true;
    else if (a === '--help' || a === '-h') opts.help = true;
    else throw new Error('未知参数：' + a);
  }
  return opts;
}

// Prepares one side in a short-lived child process: extracts `ref` (null = the working tree) into
// `dir`/src, composes its worker into `dir`/app.mjs, and returns {appFile, root, sha}. Extraction
// buffers the whole archive and compose peaks near 450 MiB; in a child, none of that stays here.
export function prepareSide(ref, dir) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [SELF, '--prepare', ref || '', dir], { stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '', err = '';
    child.stdout.on('data', (d) => { out += d; });
    child.stderr.on('data', (d) => { err = (err + d).slice(-4000); });
    // 'close', not 'exit': only then has all of stdout been read.
    child.on('close', (code) => (code === 0 ? resolve(JSON.parse(out.trim().split('\n').pop())) : reject(new Error(`准备 ${ref || '工作区'} 失败（${code}）：${err.trim().slice(-800)}`))));
  });
}

async function prepareChild(ref, dir) {
  let root = REPO_ROOT, sha = null;
  if (ref) ({ dir: root, sha } = extractRef(ref, path.join(dir, 'src'), RUNTIME_INPUTS));
  const appFile = path.join(dir, 'app.mjs');
  const { workerCode } = await composeInMemory(root);
  mkdirSync(dir, { recursive: true });
  writeFileSync(appFile, workerCode);
  process.stdout.write(JSON.stringify({ appFile, root, sha }) + '\n');
}

export async function launchBrowser() {
  const { chromium } = await import('playwright');
  // Smaller: a size-optimised JS heap in the pages, and software rendering in the browser process
  // instead of a separate GPU process (about 170 MiB less in all). Both sides run the same way.
  const args = ['--js-flags=--optimize-for-size', '--disable-gpu', '--disable-software-rasterizer', '--in-process-gpu'];
  const explicit = process.env.CHROMIUM_CHANNEL;
  if (explicit) return chromium.launch({ channel: explicit, headless: true, args });
  try {
    return await chromium.launch({ headless: true, args });
  } catch (err) {
    if (process.platform === 'win32') {
      for (const channel of ['chrome', 'msedge']) {
        try { return await chromium.launch({ channel, headless: true, args }); } catch {}
      }
    }
    throw err;
  }
}

// Retries cover file systems (network mounts) where a just-closed file briefly keeps its directory busy.
const RM = { recursive: true, force: true, maxRetries: 5, retryDelay: 300 };
const mib = (n) => (n / 2 ** 20).toFixed(0) + ' MiB';

// The k-th of n parts with about the same number of states each (largest page loads first).
export function shardJobs(jobs, k, n) {
  const parts = Array.from({ length: n }, () => ({ states: 0, jobs: [] }));
  for (const job of [...jobs].sort((a, b) => b.states.length - a.states.length)) {
    const part = parts.reduce((m, p) => (p.states < m.states ? p : m));
    part.states += job.states.length;
    part.jobs.push(job);
  }
  return jobs.filter((j) => parts[k - 1].jobs.includes(j));
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    console.log('用法：node scripts/dx-style-golden.mjs [--base <ref>] [--head <ref>] [--full] [--screenshots]\n      [--themes a,b] [--viewports 375x812,…] [--states home,…] [--json] [--list]\n默认 base = merge-base(HEAD, origin/main)，head = 当前工作区，冒烟范围；--full 为完整范围（在 CI 上跑）。页面清单见 scripts/dx-style-golden-pages.mjs。');
    return 0;
  }
  const jobs = shardJobs(buildPlan(opts), ...opts.shard);
  const total = jobs.reduce((n, j) => n + j.states.length, 0);
  if (opts.list) {
    for (const j of jobs) console.log(`${j.theme.id.padEnd(12)} ${j.viewport.id.padEnd(9)} ${j.states.map((s) => s.id).join(' ')}`);
    console.log(`共 ${total} 个状态`);
    return 0;
  }
  if (!jobs.length) throw new Error('筛选后没有要截取的状态');
  mkdirSync(path.join(REPO_ROOT, '.work'), { recursive: true });
  const work = mkdtempSync(path.join(REPO_ROOT, '.work', 'style-golden-build-'));
  const outDir = path.join(REPO_ROOT, '.work', 'style-golden', new Date().toISOString().replace(/[:.]/g, '-'));
  const memory = memorySampler();
  const started = Date.now();
  const labels = {};
  const sides = {};
  try {
    for (const [name, ref, key] of [['base', opts.base || mergeBase(), 'before'], ['head', opts.head, 'after']]) {
      const { appFile, root, sha } = await prepareSide(ref, path.join(work, name));
      labels[key] = ref ? `${ref} (${sha.slice(0, 9)})` : '工作区';
      sides[name] = { appFile, root };
      let n = 0;
      await captureSide({
        appFile, root, jobs,
        file: path.join(work, name + '.ndjson'),
        shotsDir: opts.screenshots ? path.join(outDir, 'shots', name) : null,
        onState: (k) => { n += k; if (!opts.json && process.stderr.isTTY) process.stderr.write(`\r${name} ${n}/${total}`); },
      });
      if (!opts.json && process.stderr.isTTY) process.stderr.write('\r\x1b[K');
    }
    const names = opts.explain ? changedNames(opts.base || mergeBase(), opts.head, { readHead: (f) => readFileSync(path.join(REPO_ROOT, f), 'utf8') }) : null;
    let report = await compareCaptures(path.join(work, 'base.ndjson'), path.join(work, 'head.ndjson'), {
      names,
      shots: opts.screenshots ? { base: path.join(outDir, 'shots', 'base'), head: path.join(outDir, 'shots', 'head'), out: path.join(outDir, 'shots', 'diff') } : null,
    });
    report = await confirmDifferences(report, jobs, names, async (some) => {
      for (const name of ['base', 'head']) await captureSide({ ...sides[name], jobs: some, file: path.join(work, name + '-again.ndjson') });
      return compareCaptures(path.join(work, 'base-again.ndjson'), path.join(work, 'head-again.ndjson'), { names });
    });
    report.seconds = Math.round((Date.now() - started) / 1000);
    report.peakMemoryBytes = memory.stop();
    mkdirSync(outDir, { recursive: true });
    writeFileSync(path.join(outDir, 'report.json'), JSON.stringify(report, null, 2));
    if (opts.json) console.log(JSON.stringify(report, null, 2));
    else {
      printReport(report, labels, outDir);
      console.log(`用时 ${report.seconds} 秒${report.peakMemoryBytes ? `，峰值内存 ${mib(report.peakMemoryBytes)}（本进程及子进程合计）` : ''}；完整报告：${path.relative(REPO_ROOT, path.join(outDir, 'report.json'))}`);
    }
    // Pixels alone do not fail (see the header), but nobody should miss them in CI.
    if (process.env.GITHUB_ACTIONS) for (const c of report.diffs) if (!c.total && c.pixels?.differs) console.log(`::warning::${c.id}：计算样式一致，但截图有 ${c.pixels.changed} 个像素不同，请查看差异图`);
    // A state reached on neither side was not captured at all: the page list needs fixing.
    if (report.unreached.some((u) => !u.before && !u.after)) return 2;
    if (names) {
      printUnexplained(report);
      return report.unexplained || report.unreached.some((u) => u.before !== u.after) ? 1 : 0;
    }
    return report.identical ? 0 : 1;
  } finally {
    memory.stop();
    rmSync(work, RM);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === SELF) {
  const fail = (err) => { console.error(err?.stack || err); process.exit(1); };
  if (process.argv[2] === '--serve') serve(process.argv[3], process.argv[4]).catch(fail);
  else if (process.argv[2] === '--prepare') prepareChild(process.argv[3], process.argv[4]).catch(fail);
  else main().then((code) => { process.exitCode = code; }, (err) => { console.error('style-golden: ' + (process.env.DEBUG ? err?.stack : err?.message || err)); process.exitCode = 2; });
}
