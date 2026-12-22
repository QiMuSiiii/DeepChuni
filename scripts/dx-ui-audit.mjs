import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash, pbkdf2Sync, randomBytes } from 'node:crypto';
import { chromium } from 'playwright';
import { REPO_ROOT, buildIsolatedRuntime, createDxEnv } from './dx-runtime.mjs';

const ALL_ART_THEMES = ['xvx', 'mate', 'luminous', 'sun', 'new', 'paradiselost', 'crystal', 'amazon', 'star', 'air', 'origin'];
const ALL_THEMES = [...ALL_ART_THEMES, 'clean-light', 'clean-dark'];
const DARK_THEMES = new Set(['paradiselost', 'star', 'origin', 'clean-dark']);
const ALL_6_VIEWPORTS = [
  { id: '320x568', width: 320, height: 568 },
  { id: '375x812', width: 375, height: 812 },
  { id: '812x375', width: 812, height: 375 },
  { id: '768x1024', width: 768, height: 1024 },
  { id: '1024x768', width: 1024, height: 768 },
  { id: '1440x900', width: 1440, height: 900 },
];
const AUDIT_DIALOGS = [
  { id: 'appearanceDialog', trigger: '#appearanceBtn' },
  { id: 'siteAccountDialog', trigger: '#siteAccountBtn, #bindBtn, #accountBtn, #accountCenterBtn' },
  { id: 'bindDialog', trigger: '#quickBindTopBtn226' },
  { id: 'profileEditor', trigger: '#editProfile' },
  { id: 'toolboxDialog', trigger: '#openToolboxBtn' },
  { id: 'accountsDialog', trigger: '#accountsBtn' },
  { id: 'detailDialog', openMode: 'first-score-card' },
];

function parseViewportToken(token) {
  const m = String(token || '').trim().match(/^(\d+)x(\d+)$/i);
  if (m) return { id: `${m[1]}x${m[2]}`, width: Number(m[1]), height: Number(m[2]) };
  const w = Number(token);
  if (Number.isFinite(w) && w > 0) {
    const h = w >= 1024 ? 900 : 844;
    return { id: `${w}x${h}`, width: w, height: h };
  }
  return null;
}

function parseArgs(argv) {
  const opts = {
    url: '',
    usePrebuilt: false,
    themes: ['xvx', 'mate', 'paradiselost'],
    viewports: [320, 360, 390, 1440].map(parseViewportToken),
    tabs: ['profile', 'records', 'op', 'versions', 'calculator', 'community', 'leaderboard', 'games'],
    personas: ['guest'],
    checkDialogs: false,
    checkContrast: true,
    checkLowMotion: true,
    screenshots: true,
    json: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--url') opts.url = argv[++i] || '';
    else if (a === '--prebuilt') opts.usePrebuilt = true;
    else if (a === '--all-themes') opts.themes = [...ALL_THEMES];
    else if (a === '--all-viewports') opts.viewports = [...ALL_6_VIEWPORTS];
    else if (a === '--themes') opts.themes = argv[++i].split(',').map((s) => s.trim()).filter(Boolean);
    else if (a === '--widths') opts.viewports = argv[++i].split(',').map(parseViewportToken).filter(Boolean);
    else if (a === '--viewports') opts.viewports = argv[++i].split(',').map(parseViewportToken).filter(Boolean);
    else if (a === '--tabs') opts.tabs = argv[++i].split(',').map((s) => s.trim()).filter(Boolean);
    else if (a === '--personas') opts.personas = argv[++i].split(',').map((s) => s.trim()).filter(Boolean);
    else if (a === '--dialogs') opts.checkDialogs = true;
    else if (a === '--no-contrast') opts.checkContrast = false;
    else if (a === '--no-lowmotion') opts.checkLowMotion = false;
    else if (a === '--no-screenshots') opts.screenshots = false;
    else if (a === '--json') opts.json = true;
    else if (a === '--help' || a === '-h') {
      console.log(`Usage: node scripts/dx-ui-audit.mjs [options]

Automated Playwright visual, layout, dark-mode & contrast auditor for DeepChuni.

Options:
  --prebuilt                Audit prebuilt worker/index.js instead of live src/*
  --url <http(s)://...>     Audit an already-running local or remote URL
  --themes <list>           Comma-separated themes (default: xvx,mate,paradiselost; supports all 11 art themes + clean-light,clean-dark)
  --all-themes              Audit all 13 themes (11 classic art themes + clean-light + clean-dark)
  --widths <list>           Comma-separated viewport widths (default: 320,360,390,1440)
  --viewports <list>        Comma-separated WxH viewports (e.g. 320x568,375x812,812x375,768x1024,1024x768,1440x900)
  --all-viewports           Audit all 6 required viewports (docs/UI_DESIGN_SYSTEM.md section 6)
  --tabs <list>             Comma-separated main tabs (default: profile,records,op,versions,calculator,community,leaderboard,games)
  --personas <list>         Comma-separated user states: guest,player (default: guest)
  --dialogs                 Also open and inspect core dialogs (appearance, account, toolbox, accounts, detail)
  --no-contrast             Skip WCAG contrast & empty-pill checks
  --no-lowmotion            Skip low-motion static check pass
  --no-screenshots          Skip saving PNG screenshots
  --json                    Print JSON report to stdout`);
      process.exit(0);
    }
  }
  return opts;
}

async function seedPlayerSession(env) {
  const now = Date.now();
  const userId = 'dx-audit-player-01';
  const username = 'dx_audit_player';
  const displayName = 'DeepChuni测试虹底';
  const salt = randomBytes(16).toString('hex');
  const peppered = env.PASSWORD_PEPPER ? `dx-local-pass-12345\u0000${env.PASSWORD_PEPPER}` : 'dx-local-pass-12345';
  const pwdHash = pbkdf2Sync(peppered, Buffer.from(salt, 'hex'), 100000, 32, 'sha256').toString('hex');

  await env.DB.prepare(
    `INSERT INTO users(id,username,password_hash,password_salt,display_name,created_at,login_count,visit_count,last_login_at,last_visit_at)
     VALUES(?,?,?,?,?,?,1,1,?,?)
     ON CONFLICT(id) DO UPDATE SET username=excluded.username,display_name=excluded.display_name,last_visit_at=excluded.last_visit_at`
  ).bind(userId, username, pwdHash, salt, displayName, now, now, now).run();

  const sourceId = `${userId}-lxns`;
  const existingSource = await env.DB.prepare('SELECT id FROM sources WHERE id=?').bind(sourceId).first();
  if (!existingSource) {
    const cat = JSON.parse(await fs.readFile(path.join(REPO_ROOT, 'src/catalog-24000.json'), 'utf8'));
    const highCharts = [];
    for (const s of cat.songs || []) {
      if (s.disabled) continue;
      for (const d of s.difficulties || []) {
        if ((d.difficulty === 3 || d.difficulty === 4) && Number.isFinite(d.level_value) && d.level_value >= 14.0) {
          highCharts.push({ id: s.id, level_index: d.difficulty, c: d.level_value });
        }
      }
    }
    highCharts.sort((a, b) => b.c - a.c);
    const scores = highCharts.slice(0, 140).map((ch, idx) => {
      const sc = idx % 5 === 0 ? 1010000 : idx % 3 === 0 ? 1009350 : idx % 2 === 0 ? 1008200 : 1005800;
      const lamp = sc === 1010000 ? 'alljusticecritical' : sc >= 1008500 ? 'alljustice' : 'fullcombo';
      return { id: ch.id, level_index: ch.level_index, score: sc, full_combo: lamp, full_chain: null, clear: 'clear' };
    });
    const payload = {
      player: {
        name: displayName,
        rating: 16.88,
        rating_possession: 'rainbow',
        friend_code: '888888888888',
        level: 65,
        reborn_count: 1,
        character: { id: 480, name: 'ミithra', level: 55 },
      },
      scores,
      partial: false,
      meta: { readAt: new Date(now).toISOString(), cnRating: 16.88 },
    };
    const preferences = { displayName, board: 'rainbow', showCharacterLevel: true, quickSyncPriority: true };
    await env.DB.prepare(
      `INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,preferences,synced_at,bound_at,source_tag,sample_eligible,summary_meta)
       VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)`
    ).bind(
      sourceId, userId, 'lxns', 'personal', '888888888888', '',
      JSON.stringify(payload), JSON.stringify(preferences), now, now, 'cn_arcade', 1,
      JSON.stringify({ player: payload.player, cnRating: 16.88, cnRatingChecked: true, scoreCount: scores.length, partial: false })
    ).run();
    await env.DB.prepare('UPDATE users SET active_source_id=? WHERE id=?').bind(sourceId, userId).run();
  }

  const rawSessionToken = randomBytes(32).toString('hex');
  const tokenHash = createHash('sha256').update(rawSessionToken).digest('hex');
  await env.DB.prepare('INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,?)')
    .bind(tokenHash, userId, now + 30 * 86400000)
    .run();

  return { cookieName: 'chuni_session', cookieValue: rawSessionToken };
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
    env,
    buildInfo: runtime.buildInfo,
    mode: runtime.mode,
    close: () => new Promise((resolve) => {
      server.closeAllConnections?.();
      server.close(resolve);
    }),
  };
}

function themeStorageSpec(theme) {
  if (theme === 'clean-light') return { 'chuni-ui-style': 'clean', 'chuni-clean-scheme': 'light' };
  if (theme === 'clean-dark') return { 'chuni-ui-style': 'clean', 'chuni-clean-scheme': 'dark' };
  return { 'chuni-ui-style': 'classic', 'chuni-art-theme': theme };
}

async function launchChromium() {
  for (const channel of ['chrome', 'msedge', undefined]) {
    try {
      return await chromium.launch(channel ? { channel, headless: true } : { headless: true });
    } catch {}
  }
  return chromium.launch({ headless: true });
}

async function waitForStylesAndApp(page, theme) {
  await page.waitForSelector('#profilePage, .tab', { timeout: 15000 });
  await page.waitForFunction(() => typeof current !== 'undefined' && current, { timeout: 15000 }).catch(() => {});
  // Ensure split theme/clean stylesheets finish loading
  await page.waitForFunction((t) => {
    const links = [...document.querySelectorAll('link[rel="stylesheet"]')];
    const allLoaded = links.every((l) => l.sheet !== null);
    if (!allLoaded) return false;
    if (t === 'clean-light' || t === 'clean-dark') {
      return document.documentElement.dataset.uiStyle === 'clean';
    }
    return true;
  }, theme, { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(160);
}

async function runPageInspection(page, { expectedTheme, vw, checkContrast, scopeSelector = '' }) {
  return page.evaluate(({ expectedTheme, vw, checkContrast, scopeSelector, darkThemesList }) => {
    const isDark = darkThemesList.includes(expectedTheme);
    const root = scopeSelector ? document.querySelector(scopeSelector) : document.body;
    if (!root) return { missingRoot: true, overflowPx: 0, offenders: [], whiteSlabs: [], contrastIssues: [], emptyPills: [], tinyTextCount: 0 };

    const docOverflow = scopeSelector
      ? Math.max(0, root.getBoundingClientRect().right - vw, root.scrollWidth - root.clientWidth)
      : document.documentElement.scrollWidth - vw;

    const offenders = [];
    if (docOverflow > 1.5) {
      const scanNodes = scopeSelector ? root.querySelectorAll('*') : document.querySelectorAll('body *');
      for (const el of scanNodes) {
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

    const parseRgba = (str) => {
      if (!str || str === 'transparent') return null;
      const m = str.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
      if (!m) return null;
      return { r: Number(m[1]), g: Number(m[2]), b: Number(m[3]), a: m[4] === undefined ? 1 : Number(m[4]) };
    };
    const compositeOver = (fg, bg) => {
      const a = fg.a + bg.a * (1 - fg.a);
      if (a <= 0) return { r: 0, g: 0, b: 0, a: 0 };
      return {
        r: (fg.r * fg.a + bg.r * bg.a * (1 - fg.a)) / a,
        g: (fg.g * fg.a + bg.g * bg.a * (1 - fg.a)) / a,
        b: (fg.b * fg.a + bg.b * bg.a * (1 - fg.a)) / a,
        a,
      };
    };
    const relLum = ({ r, g, b }) => {
      const ch = [r, g, b].map((v) => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
    };
    const contrastRatio = (c1, c2) => {
      const l1 = relLum(c1);
      const l2 = relLum(c2);
      return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    };
    const describeEl = (el) => el.tagName.toLowerCase() +
      (el.id ? '#' + el.id : '') +
      (typeof el.className === 'string' && el.className.trim() ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : '');

    // Check unintended large opaque white slabs across ALL dark themes
    const whiteSlabs = [];
    if (isDark) {
      const slabNodes = scopeSelector
        ? [root, ...root.querySelectorAll('section, article, .panel, .card, table, .dialog, .social-card100, .wish-card100, .wish-thread101, .encyclopedia-card158, .pcm-panel')]
        : document.querySelectorAll('section, article, .panel, .card, table, .dialog, dialog[open], .social-card100, .wish-card100, .wish-thread101');
      for (const el of slabNodes) {
        const st = getComputedStyle(el);
        if (st.display === 'none' || st.visibility === 'hidden' || Number(st.opacity) < 0.1) continue;
        const r = el.getBoundingClientRect();
        if (r.width < 160 || r.height < 64) continue;
        // Skip intentional SEGA metallic possession profile/leaderboard plates
        if (el.closest('[data-board="silver"],[data-board="gold"],[data-board="platina"],[data-board="rainbow"],.board-silver,.board-gold,.board-platina,.board-rainbow,.possession-silver,.possession-gold,.possession-platina,.possession-rainbow')) continue;
        const bg = parseRgba(st.backgroundColor);
        const isSolidWhite = Boolean(bg && bg.r >= 235 && bg.g >= 235 && bg.b >= 240 && bg.a >= 0.8);
        let isLightGrad = false;
        if (!isSolidWhite && st.backgroundImage && /linear-gradient/i.test(st.backgroundImage)) {
          const stops = [...st.backgroundImage.matchAll(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/g)].map((m) => ({
            r: Number(m[1]), g: Number(m[2]), b: Number(m[3]), a: m[4] === undefined ? 1 : Number(m[4]),
          }));
          if (stops.length >= 2 && stops.every((c) => c.r >= 225 && c.g >= 225 && c.b >= 230 && c.a >= 0.65)) {
            isLightGrad = true;
          }
        }
        if (isSolidWhite || isLightGrad) {
          whiteSlabs.push({
            selector: describeEl(el),
            bg: isSolidWhite ? st.backgroundColor : st.backgroundImage.slice(0, 96),
            size: `${Math.round(r.width)}x${Math.round(r.height)}`,
          });
          if (whiteSlabs.length >= 10) break;
        }
      }
    }

    // Check empty visible pills / orphan badges (e.g. empty #modeLabel)
    const emptyPills = [];
    for (const el of root.querySelectorAll('#modeLabel, .pill, .badge, .chip, .tag')) {
      const st = getComputedStyle(el);
      if (st.display === 'none' || st.visibility === 'hidden' || Number(st.opacity) < 0.05) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 8 || r.height < 8) continue;
      const hasContent = (el.textContent || '').trim().length > 0 || el.querySelector('img, svg, input, select, canvas');
      if (!hasContent) {
        const bg = parseRgba(st.backgroundColor);
        const hasVisibleChrome = (bg && bg.a > 0.08) || (parseFloat(st.borderTopWidth) > 0 && st.borderTopStyle !== 'none');
        if (hasVisibleChrome) {
          emptyPills.push({ selector: describeEl(el), size: `${Math.round(r.width)}x${Math.round(r.height)}` });
        }
      }
    }

    // Check contrast on solid/semi-opaque surfaces & tiny text telemetry
    const contrastIssues = [];
    let tinyTextCount = 0;
    if (checkContrast) {
      const textTargets = root.querySelectorAll('h1, h2, h3, h4, p, a, button, label, th, td, span, strong, b, small');
      const seen = new Set();
      for (const el of textTargets) {
        // Only inspect leaf-ish elements with direct non-empty text
        let directText = '';
        for (const n of el.childNodes) {
          if (n.nodeType === 3) directText += n.textContent;
        }
        directText = directText.trim();
        if (!directText) continue;

        const st = getComputedStyle(el);
        if (st.display === 'none' || st.visibility === 'hidden' || Number(st.opacity) < 0.2) continue;
        const r = el.getBoundingClientRect();
        if (r.width < 4 || r.height < 4) continue;
        if (r.bottom < 0 || r.top > window.innerHeight * 2.5) continue;

        const fontSize = parseFloat(st.fontSize) || 14;
        if (fontSize < 10.9) tinyTextCount++;

        // Skip gradient-clipped text (e.g. rainbow scores) where CSS color is transparent
        if (st.webkitBackgroundClip === 'text' || st.backgroundClip === 'text') continue;
        const fg = parseRgba(st.color);
        if (!fg || fg.a < 0.4) continue;

        // Walk up ancestors to resolve effective solid background
        const layers = [];
        let cur = el;
        let hasBgImage = false;
        while (cur && cur.nodeType === 1) {
          const cst = getComputedStyle(cur);
          if (cst.backgroundImage && cst.backgroundImage !== 'none') {
            hasBgImage = true;
            // Stop at gradient/image surface unless it also has an opaque solid fill
            const cbg = parseRgba(cst.backgroundColor);
            if (cbg && cbg.a >= 0.85) layers.push(cbg);
            break;
          }
          const cbg = parseRgba(cst.backgroundColor);
          if (cbg && cbg.a > 0.02) {
            layers.push(cbg);
            if (cbg.a >= 0.96) break;
          }
          cur = cur.parentElement;
        }
        if (layers.length === 0) continue;
        let effBg = isDark ? { r: 16, g: 20, b: 36, a: 1 } : { r: 245, g: 248, b: 255, a: 1 };
        for (let idx = layers.length - 1; idx >= 0; idx--) {
          effBg = compositeOver(layers[idx], effBg);
        }
        // Only assert contrast when ancestor chain yielded a solid-enough painted surface (avoid false positives over complex hero images)
        const topOpacity = layers.reduce((acc, l) => 1 - (1 - acc) * (1 - l.a), 0);
        if (hasBgImage && topOpacity < 0.72) continue;
        if (topOpacity < 0.65) continue;

        const effFg = compositeOver(fg, effBg);
        const ratio = Math.round(contrastRatio(effFg, effBg) * 100) / 100;
        const isLarge = fontSize >= 18 || (fontSize >= 14 && Number(st.fontWeight) >= 700);
        const minAA = isLarge ? 3.0 : 4.5;
        if (ratio < minAA) {
          const key = `${describeEl(el)}|${st.color}|${Math.round(effBg.r)},${Math.round(effBg.g)},${Math.round(effBg.b)}`;
          if (seen.has(key)) continue;
          seen.add(key);
          contrastIssues.push({
            severity: ratio < 2.6 ? 'ERROR' : 'WARN',
            selector: describeEl(el),
            text: directText.slice(0, 28),
            ratio,
            fontSize: Math.round(fontSize * 10) / 10,
            fg: st.color,
            bg: `rgb(${Math.round(effBg.r)}, ${Math.round(effBg.g)}, ${Math.round(effBg.b)})`,
          });
          if (contrastIssues.length >= 12) break;
        }
      }
    }

    // Check avatar crop boundary rules when elements are present
    const myCharaImg = document.querySelector('.net-chara-img137');
    const myCharaBadFit = Boolean(myCharaImg && getComputedStyle(myCharaImg).objectFit !== 'contain');
    const myCharaHasHeadParam = Boolean(myCharaImg && myCharaImg.src.includes('head=1'));

    // Anti-over-cardification detector: flag containers nested >= 3 bordered+rounded+painted surfaces deep
    const isCardChrome = (el) => {
      if (!el || el === document.body || el === document.documentElement) return false;
      const st = getComputedStyle(el);
      if (st.display === 'none' || st.visibility === 'hidden' || Number(st.opacity) < 0.1) return false;
      const r = el.getBoundingClientRect();
      if (r.width < 110 || r.height < 34) return false;
      const bw = parseFloat(st.borderTopWidth) || parseFloat(st.borderLeftWidth) || 0;
      const br = parseFloat(st.borderTopLeftRadius) || 0;
      if (bw < 0.75 || st.borderTopStyle === 'none' || br < 6) return false;
      const bg = parseRgba(st.backgroundColor);
      const hasBg = Boolean((bg && bg.a > 0.08) || (st.backgroundImage && st.backgroundImage !== 'none'));
      return hasBg;
    };
    const nestedBoxes = [];
    const nestNodes = root.querySelectorAll('section, article, div, details, form, fieldset');
    for (const el of nestNodes) {
      if (!isCardChrome(el)) continue;
      if (el.closest('.scorecard, .player-home, .award-plaque, .net-title-plate, .gem-bar, .board-preview')) continue;
      let depth = 0;
      let cur = el.parentElement;
      while (cur && cur !== document.body) {
        if (isCardChrome(cur)) depth++;
        cur = cur.parentElement;
      }
      if (depth >= 3) {
        nestedBoxes.push({ selector: describeEl(el), depth: depth + 1 });
        if (nestedBoxes.length >= 8) break;
      }
    }

    // Same-row toolbar control height alignment detector
    const rowHeightDrifts = [];
    if (!scopeSelector) {
      const toolbars = ['.workspace-heading', '#recordsTools', '#searchRow', '#categoryExplorer .categorytoolbar', '#constantTools', '#calculatorPage .calc-search-row'];
      for (const sel of toolbars) {
        const bar = document.querySelector(sel);
        if (!bar) continue;
        const bst = getComputedStyle(bar);
        if (bst.display === 'none' || bst.visibility === 'hidden') continue;
        const ctrls = [...bar.querySelectorAll('button, input:not([type="checkbox"]):not([type="radio"]), select')]
          .filter((c) => {
            const det = c.closest('details:not([open])');
            if (det && !c.closest('summary')) return false;
            const cst = getComputedStyle(c);
            if (cst.display === 'none' || cst.visibility === 'hidden') return false;
            const cr = c.getBoundingClientRect();
            return cr.width >= 24 && cr.height >= 16;
          })
          .map((c) => ({ el: c, r: c.getBoundingClientRect() }));
        if (ctrls.length < 2) continue;
        // Group controls that share the same horizontal band (center-y within 10px)
        const groups = [];
        for (const item of ctrls) {
          const cy = item.r.top + item.r.height / 2;
          let g = groups.find((gr) => Math.abs(gr.cy - cy) <= 10);
          if (!g) { g = { cy, items: [] }; groups.push(g); }
          g.items.push(item);
        }
        for (const g of groups) {
          if (g.items.length < 2) continue;
          const hs = g.items.map((x) => Math.round(x.r.height));
          const minH = Math.min(...hs);
          const maxH = Math.max(...hs);
          if (maxH - minH > 6) {
            rowHeightDrifts.push({ toolbar: sel, minH, maxH, samples: g.items.slice(0, 4).map((x) => `${describeEl(x.el)}:${Math.round(x.r.height)}px`) });
            break;
          }
        }
      }
    }

    return {
      activeTheme: document.documentElement.dataset.uiStyle === 'clean'
        ? `clean-${document.documentElement.dataset.cleanScheme || 'light'}`
        : (document.body.dataset.artTheme || ''),
      overflowPx: Math.max(0, Math.round(docOverflow * 10) / 10),
      offenders,
      whiteSlabs,
      emptyPills,
      contrastIssues,
      tinyTextCount,
      myCharaBadFit,
      myCharaHasHeadParam,
      nestedBoxes,
      rowHeightDrifts,
    };
  }, { expectedTheme, vw, checkContrast, scopeSelector, darkThemesList: [...DARK_THEMES] });
}

const opts = parseArgs(process.argv.slice(2));
const stamp = new Date().toISOString().replace(/[:.]/g, '-');
const outDir = path.join(REPO_ROOT, '.work/dx-ui-audit', stamp);
await fs.mkdir(outDir, { recursive: true });

let ephemeral = null;
const targetUrl = opts.url || (ephemeral = await startEphemeralServer(opts.usePrebuilt)).baseUrl;
const targetOrigin = new URL(targetUrl);

let playerCookie = null;
if (opts.personas.includes('player')) {
  if (ephemeral) {
    playerCookie = await seedPlayerSession(ephemeral.env);
  } else {
    try {
      const res = await fetch(`${targetUrl.replace(/\/$/, '')}/__dx/api/seed-login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ persona: 'player' }),
      });
      const setCookies = res.headers.getSetCookie?.() || [];
      const sess = setCookies.find((c) => c.startsWith('chuni_session='));
      if (sess) playerCookie = { cookieName: 'chuni_session', cookieValue: sess.split(';')[0].slice('chuni_session='.length) };
    } catch {}
  }
}

const browser = await launchChromium();
const findings = [];
const checks = [];
const pageErrors = [];
const consoleErrors = [];

try {
  for (const persona of opts.personas) {
    for (const vp of opts.viewports) {
      for (const theme of opts.themes) {
        const context = await browser.newContext({
          viewport: { width: vp.width, height: vp.height },
          deviceScaleFactor: vp.width < 600 ? 2 : 1,
        });
        if (persona === 'player' && playerCookie) {
          await context.addCookies([{
            name: playerCookie.cookieName,
            value: playerCookie.cookieValue,
            domain: targetOrigin.hostname,
            path: '/',
          }]);
        }
        const storage = themeStorageSpec(theme);
        await context.addInitScript((entries) => {
          try {
            localStorage.removeItem('chuni-ui-style');
            localStorage.removeItem('chuni-clean-scheme');
            localStorage.removeItem('chuni-art-theme');
            for (const [k, v] of Object.entries(entries)) localStorage.setItem(k, v);
            // A signed-in player's cloud preferences (applyCloudPreferences105) would
            // otherwise replace the audited theme; mark local prefs as newest.
            localStorage.setItem('chuni-prefs-ts-105', '9999999999999');
          } catch {}
        }, storage);

        const page = await context.newPage();
        page.on('pageerror', (err) => pageErrors.push({ persona, viewport: vp.id, theme, message: err.message }));
        page.on('console', (msg) => {
          if (msg.type() === 'error') consoleErrors.push({ persona, viewport: vp.id, theme, text: msg.text() });
        });

        await page.goto(targetUrl, { waitUntil: 'domcontentloaded', timeout: 30000 });
        await waitForStylesAndApp(page, theme);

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
          await page.waitForTimeout(120);

          const inspection = await runPageInspection(page, {
            expectedTheme: theme,
            vw: vp.width,
            checkContrast: opts.checkContrast,
          });
          checks.push({ persona, viewport: vp.id, width: vp.width, height: vp.height, theme, tab: tabName, ...inspection });

          if (inspection.overflowPx > 1.5) {
            findings.push({ severity: 'ERROR', kind: 'horizontal-overflow', persona, viewport: vp.id, width: vp.width, theme, tab: tabName, overflowPx: inspection.overflowPx, offenders: inspection.offenders });
          }
          if (inspection.whiteSlabs.length > 0) {
            findings.push({ severity: 'ERROR', kind: 'dark-white-slab', persona, viewport: vp.id, width: vp.width, theme, tab: tabName, slabs: inspection.whiteSlabs });
          }
          if (inspection.emptyPills.length > 0) {
            findings.push({ severity: 'WARN', kind: 'empty-pill', persona, viewport: vp.id, width: vp.width, theme, tab: tabName, pills: inspection.emptyPills });
          }
          for (const ci of inspection.contrastIssues) {
            findings.push({ severity: ci.severity, kind: 'low-contrast', persona, viewport: vp.id, width: vp.width, theme, tab: tabName, detail: ci });
          }
          if (inspection.myCharaBadFit || inspection.myCharaHasHeadParam) {
            findings.push({ severity: 'ERROR', kind: 'avatar-fullbody-violation', persona, viewport: vp.id, width: vp.width, theme, tab: tabName });
          }
          if (inspection.nestedBoxes?.length > 0) {
            findings.push({ severity: 'WARN', kind: 'over-cardification', persona, viewport: vp.id, width: vp.width, theme, tab: tabName, detail: inspection.nestedBoxes });
          }
          if (inspection.rowHeightDrifts?.length > 0) {
            findings.push({ severity: 'WARN', kind: 'row-height-drift', persona, viewport: vp.id, width: vp.width, theme, tab: tabName, detail: inspection.rowHeightDrifts });
          }

          const hasErr = inspection.overflowPx > 1.5 || inspection.whiteSlabs.length > 0 || inspection.contrastIssues.some((c) => c.severity === 'ERROR');
          if (opts.screenshots && (tabName === 'profile' || hasErr)) {
            const shotName = `${persona}-${vp.id}-${theme}-${tabName}.png`;
            await page.screenshot({ path: path.join(outDir, shotName) });
          }
        }

        if (opts.checkDialogs) {
          for (const dlg of AUDIT_DIALOGS) {
            await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
            await page.evaluate(({ trigger, openMode }) => {
              if (openMode === 'first-score-card') {
                document.querySelector('.tab[data-tab="records"]')?.click();
                const el = document.querySelector('#cards [data-key], #cards .card, #cards article');
                if (el) el.click();
                return;
              }
              document.querySelector(trigger)?.click();
            }, dlg);
            await page.waitForTimeout(160);
            const isOpen = await page.evaluate((id) => Boolean(document.querySelector(`#${id}[open]`)), dlg.id);
            if (!isOpen) continue;
            const dInsp = await runPageInspection(page, {
              expectedTheme: theme,
              vw: vp.width,
              checkContrast: opts.checkContrast,
              scopeSelector: `#${dlg.id}`,
            });
            checks.push({ persona, viewport: vp.id, width: vp.width, height: vp.height, theme, tab: `dialog:${dlg.id}`, ...dInsp });
            if (dInsp.overflowPx > 1.5) {
              findings.push({ severity: 'ERROR', kind: 'dialog-overflow', persona, viewport: vp.id, width: vp.width, theme, tab: `dialog:${dlg.id}`, overflowPx: dInsp.overflowPx, offenders: dInsp.offenders });
            }
            if (dInsp.whiteSlabs.length > 0) {
              findings.push({ severity: 'ERROR', kind: 'dark-white-slab', persona, viewport: vp.id, width: vp.width, theme, tab: `dialog:${dlg.id}`, slabs: dInsp.whiteSlabs });
            }
            for (const ci of dInsp.contrastIssues) {
              findings.push({ severity: ci.severity, kind: 'low-contrast', persona, viewport: vp.id, width: vp.width, theme, tab: `dialog:${dlg.id}`, detail: ci });
            }
            if (dInsp.nestedBoxes?.length > 0) {
              findings.push({ severity: 'WARN', kind: 'over-cardification', persona, viewport: vp.id, width: vp.width, theme, tab: `dialog:${dlg.id}`, detail: dInsp.nestedBoxes });
            }
            await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
          }
        }

        if (opts.checkLowMotion && vp.width === 390 && persona === 'guest') {
          await page.evaluate(() => document.body.classList.add('lowmotion'));
          await page.waitForTimeout(50);
          if (opts.screenshots) await page.screenshot({ path: path.join(outDir, `390px-${theme}-lowmotion.png`) });
          await page.evaluate(() => document.body.classList.remove('lowmotion'));
        }

        await context.close();
      }
    }
  }
} finally {
  await browser.close();
  if (ephemeral) await ephemeral.close();
}

for (const pe of pageErrors) findings.push({ severity: 'ERROR', kind: 'pageerror', ...pe });
for (const ce of consoleErrors) {
  if (/ERR_NAME_NOT_RESOLVED|assets2\.lxns\.net|chunithm\.sega\.jp/i.test(ce.text)) continue;
  findings.push({ severity: 'WARN', kind: 'console.error', ...ce });
}

const summary = {
  checkedAt: new Date().toISOString(),
  targetUrl,
  mode: ephemeral?.mode || 'external-url',
  buildInfo: ephemeral?.buildInfo || null,
  personas: opts.personas,
  viewports: opts.viewports.map((v) => v.id),
  themes: opts.themes,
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
  console.log(`Checked ${summary.totalChecks} state(s) across personas [${opts.personas.join(', ')}] × viewports [${opts.viewports.map((v) => v.id).join(', ')}] × themes [${opts.themes.join(', ')}]`);
  console.log(`Errors: ${summary.errors} | Warnings: ${summary.warnings}`);
  console.log(`Screenshots & JSON saved to: ${outDir}`);
  for (const f of findings) {
    console.log(`  [${f.severity}] ${f.kind} @ ${f.persona || 'guest'} ${f.viewport || f.width + 'px'} ${f.theme || ''} ${f.tab || ''}: ${JSON.stringify(f.offenders || f.slabs || f.pills || f.detail || f.message || f.text || '')}`);
  }
}

if (summary.errors > 0) process.exitCode = 1;
