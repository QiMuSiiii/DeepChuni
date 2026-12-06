import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright';
import { REPO_ROOT, buildIsolatedRuntime, createDxEnv } from './dx-runtime.mjs';

function parseArgs(argv) {
  const opts = {
    url: '',
    usePrebuilt: false,
    themes: ['xvx', 'mate', 'paradiselost'],
    widths: [320, 360, 390, 1440],
    tabs: ['profile', 'records', 'categories', 'version', 'calculator', 'community', 'leaderboard'],
    checkLowMotion: true,
    screenshots: true,
    json: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--url') opts.url = argv[++i] || '';
    else if (a === '--prebuilt') opts.usePrebuilt = true;
    else if (a === '--themes') opts.themes = argv[++i].split(',').map((s) => s.trim()).filter(Boolean);
    else if (a === '--widths') opts.widths = argv[++i].split(',').map((s) => Number(s.trim())).filter(Boolean);
    else if (a === '--tabs') opts.tabs = argv[++i].split(',').map((s) => s.trim()).filter(Boolean);
    else if (a === '--no-lowmotion') opts.checkLowMotion = false;
    else if (a === '--no-screenshots') opts.screenshots = false;
    else if (a === '--json') opts.json = true;
    else if (a === '--help' || a === '-h') {
      console.log(`Usage: node scripts/dx-ui-audit.mjs [options]

Automated Playwright visual & layout auditor across DeepChuni's 3 themes and mobile/desktop viewports.

Options:
  --prebuilt                Audit prebuilt worker/index.js instead of live src/*
  --url <http(s)://...>     Audit an already-running local or remote URL (read-only)
  --themes <list>           Comma-separated themes (default: xvx,mate,paradiselost)
  --widths <list>           Comma-separated viewport widths (default: 320,360,390,1440)
  --tabs <list>             Comma-separated main tabs (default: profile,records,categories,version,calculator,community,leaderboard)
  --no-lowmotion            Skip low-motion static check pass
  --no-screenshots          Skip saving PNG screenshots
  --json                    Print JSON report to stdout`);
      process.exit(0);
    }
  }
  return opts;
}

async function startEphemeralServer(usePrebuilt) {
  const runtime = await buildIsolatedRuntime({ usePrebuilt });
  const env = createDxEnv({ dbFile: ':memory:' });
  const server = http.createServer(async (req, res) => {
    try {
      const host = req.headers.host || '127.0.0.1';
      const headers = new Headers();
      for (const [k, v] of Object.entries(req.headers)) {
        if (v !== undefined) headers.set(k, Array.isArray(v) ? v.join(', ') : v);
      }
      if (headers.get('origin')?.startsWith('http://')) {
        headers.set('origin', headers.get('origin').replace(/^http:\/\//, 'https://'));
      }
      const chunks = [];
      for await (const c of req) chunks.push(c);
      const init = { method: req.method, headers };
      if (!['GET', 'HEAD'].includes(req.method || 'GET')) {
        init.body = Buffer.concat(chunks);
        init.duplex = 'half';
      }
      const response = await runtime.entry.fetch(new Request(`https://${host}${req.url}`, init), { ...env, PUBLIC_ORIGIN: `https://${host}` }, {
        waitUntil: (p) => Promise.resolve(p).catch(() => {}),
      });
      const outHeaders = Object.fromEntries(response.headers);
      if (outHeaders['set-cookie']) outHeaders['set-cookie'] = String(outHeaders['set-cookie']).replace(/;\s*Secure/gi, '');
      res.writeHead(response.status, outHeaders);
      res.end(Buffer.from(await response.arrayBuffer()));
    } catch (err) {
      res.writeHead(500);
      res.end(String(err));
    }
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  return {
    baseUrl: `http://127.0.0.1:${port}`,
    buildInfo: runtime.buildInfo,
    mode: runtime.mode,
    close: () => new Promise((resolve) => {
      server.closeAllConnections?.();
      server.close(resolve);
    }),
  };
}

const opts = parseArgs(process.argv.slice(2));
const stamp = new Date().toISOString().replace(/[:.]/g, '-');
const outDir = path.join(REPO_ROOT, '.work/dx-ui-audit', stamp);
await fs.mkdir(outDir, { recursive: true });

let ephemeral = null;
const targetUrl = opts.url || (ephemeral = await startEphemeralServer(opts.usePrebuilt)).baseUrl;

async function launchChromium() {
  for (const channel of ['chrome', 'msedge', undefined]) {
    try {
      return await chromium.launch(channel ? { channel, headless: true } : { headless: true });
    } catch {}
  }
  return chromium.launch({ headless: true });
}

const browser = await launchChromium();
const findings = [];
const checks = [];
const pageErrors = [];
const consoleErrors = [];

try {
  for (const width of opts.widths) {
    const height = width >= 1024 ? 900 : 844;
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: width < 600 ? 2 : 1 });
    const page = await context.newPage();

    page.on('pageerror', (err) => pageErrors.push({ width, message: err.message }));
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push({ width, text: msg.text() });
    });

    await page.goto(targetUrl, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForSelector('#profilePage, .tab', { timeout: 15000 });

    for (const theme of opts.themes) {
      // Switch theme cleanly through localStorage + applyVisualTheme() so tab renders preserve it
      await page.evaluate((t) => {
        try { localStorage.setItem('chuni-art-theme', t); } catch {}
        if (typeof applyVisualTheme === 'function') applyVisualTheme();
        else document.body.dataset.artTheme = t;
      }, theme);
      await page.waitForTimeout(80);

      for (const tabName of opts.tabs) {
        const clicked = await page.evaluate((tb) => {
          const btn = document.querySelector(`.tab[data-tab="${tb}"], [data-nav-tab="${tb}"]`);
          if (btn) {
            btn.click();
            return true;
          }
          return false;
        }, tabName);
        if (!clicked) continue;
        await page.waitForTimeout(100);

        const inspection = await page.evaluate(({ expectedTheme, vw }) => {
          const docOverflow = document.documentElement.scrollWidth - vw;
          const offenders = [];
          if (docOverflow > 1) {
            for (const el of document.querySelectorAll('body *')) {
              const st = getComputedStyle(el);
              if (st.display === 'none' || st.visibility === 'hidden') continue;
              const r = el.getBoundingClientRect();
              if (r.width > 0 && r.right > vw + 1.5) {
                offenders.push({
                  selector: el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : ''),
                  right: Math.round(r.right * 10) / 10,
                  width: Math.round(r.width * 10) / 10,
                });
                if (offenders.length >= 5) break;
              }
            }
          }

          // Check unintended large opaque white slabs in PARADISE LOST dark theme
          const whiteSlabs = [];
          if (expectedTheme === 'paradiselost') {
            for (const el of document.querySelectorAll('section, article, .panel, .card, table, .dialog')) {
              const r = el.getBoundingClientRect();
              if (r.width < 180 || r.height < 80) continue;
              // Skip intentional SEGA metallic possession profile/leaderboard plates
              if (el.closest('[data-board="silver"],[data-board="gold"],[data-board="platina"],[data-board="rainbow"],.board-silver,.board-gold,.board-platina,.board-rainbow')) continue;
              const bg = getComputedStyle(el).backgroundColor;
              const m = bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
              if (m) {
                const [rv, gv, bv, av = '1'] = m.slice(1).map(Number);
                if (rv >= 242 && gv >= 242 && bv >= 245 && av >= 0.85) {
                  whiteSlabs.push({
                    selector: el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/)[0] : ''),
                    bg,
                    size: `${Math.round(r.width)}x${Math.round(r.height)}`,
                  });
                }
              }
            }
          }

          // Check avatar crop boundary rules when elements are present
          const myCharaImg = document.querySelector('.net-chara-img137');
          const myCharaBadFit = myCharaImg && getComputedStyle(myCharaImg).objectFit !== 'contain';
          const myCharaHasHeadParam = Boolean(myCharaImg && myCharaImg.src.includes('head=1'));

          return {
            activeTheme: document.body.dataset.artTheme || '',
            overflowPx: Math.max(0, Math.round(docOverflow * 10) / 10),
            offenders,
            whiteSlabs,
            myCharaBadFit,
            myCharaHasHeadParam,
          };
        }, { expectedTheme: theme, vw: width });

        const item = { width, theme, tab: tabName, ...inspection };
        checks.push(item);

        if (inspection.overflowPx > 1) {
          findings.push({ severity: 'ERROR', kind: 'horizontal-overflow', width, theme, tab: tabName, overflowPx: inspection.overflowPx, offenders: inspection.offenders });
        }
        if (inspection.whiteSlabs.length > 0) {
          findings.push({ severity: 'ERROR', kind: 'paradiselost-white-slab', width, theme, tab: tabName, slabs: inspection.whiteSlabs });
        }
        if (inspection.myCharaBadFit || inspection.myCharaHasHeadParam) {
          findings.push({ severity: 'ERROR', kind: 'avatar-fullbody-violation', width, theme, tab: tabName });
        }

        if (opts.screenshots && (tabName === 'profile' || inspection.overflowPx > 1 || inspection.whiteSlabs.length > 0)) {
          const shotName = `${width}px-${theme}-${tabName}.png`;
          await page.screenshot({ path: path.join(outDir, shotName) });
        }
      }

      if (opts.checkLowMotion && width === 390) {
        await page.evaluate(() => document.body.classList.add('lowmotion'));
        await page.waitForTimeout(50);
        const lowMotionShot = `390px-${theme}-lowmotion.png`;
        if (opts.screenshots) await page.screenshot({ path: path.join(outDir, lowMotionShot) });
        await page.evaluate(() => document.body.classList.remove('lowmotion'));
      }
    }

    await context.close();
  }
} finally {
  await browser.close();
  if (ephemeral) await ephemeral.close();
}

for (const pe of pageErrors) findings.push({ severity: 'ERROR', kind: 'pageerror', ...pe });
for (const ce of consoleErrors) {
  // Ignore harmless offline external asset fallback warnings in isolated memory env
  if (/ERR_NAME_NOT_RESOLVED|assets2\.lxns\.net|chunithm\.sega\.jp/i.test(ce.text)) continue;
  findings.push({ severity: 'WARN', kind: 'console.error', ...ce });
}

const summary = {
  checkedAt: new Date().toISOString(),
  targetUrl,
  mode: ephemeral?.mode || 'external-url',
  buildInfo: ephemeral?.buildInfo || null,
  totalChecks: checks.length,
  errors: findings.filter((f) => f.severity === 'ERROR').length,
  warnings: findings.filter((f) => f.severity === 'WARN').length,
  artifactDir: outDir,
  findings,
};

await fs.writeFile(path.join(outDir, 'audit-report.json'), JSON.stringify({ ...summary, checks }, null, 2) + '\n', 'utf8');

if (opts.json) {
  console.log(JSON.stringify(summary, null, 2));
} else {
  console.log(`=== DeepChuni UI Audit [${summary.errors === 0 ? 'PASS' : 'FAIL'}] ===`);
  console.log(`Checked ${summary.totalChecks} state(s) across widths [${opts.widths.join(', ')}] × themes [${opts.themes.join(', ')}]`);
  console.log(`Errors: ${summary.errors} | Warnings: ${summary.warnings}`);
  console.log(`Screenshots & JSON saved to: ${outDir}`);
  for (const f of findings) {
    console.log(`  [${f.severity}] ${f.kind} @ ${f.width}px ${f.theme || ''} ${f.tab || ''}: ${JSON.stringify(f.offenders || f.slabs || f.message || f.text || '')}`);
  }
}

if (summary.errors > 0) process.exitCode = 1;
