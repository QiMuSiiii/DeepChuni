// Single persistent Chromium manager with bounded FIFO queue, unified timeout budget,
// AbortSignal cancellation propagation, crash detection & full browser auto-recovery,
// /dev/shm-aware launch args, RSS/cgroup/tmpfs idle recycle, structured diagnostics, and graceful drain.
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import { createRequire } from 'node:module';

const FATAL_BROWSER_ERROR_RE = /Target crashed|Page crashed|Target closed|Session closed|Protocol error|Execution context|Browser has been closed|Connection closed|Cannot find context|Inspected target|frame was detached|Navigation failed because page|WebSocket is not open|crashed/i;
const MIN_DEV_SHM_MB = 128;
const MAX_STDERR_TAIL = 12;
const MAX_PAGE_ERROR_TAIL = 8;

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function sanitizeDiagnosticText(input, maxLen = 220) {
  return String(input || '')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/(?:authorization|cookie|token|secret|signature|password|x-render-[a-z-]+)\s*[:=]\s*[^\s,;]+/gi, '[REDACTED]')
    .replace(/data:image\/[a-z0-9.+-]+;base64,[A-Za-z0-9+/=]{24,}/gi, 'data:image/[REDACTED]')
    .replace(/\s{2,}/g, ' ')
    .trim()
    .slice(0, maxLen);
}

export function isFatalBrowserError(err) {
  const msg = String(err?.message || err || '');
  return FATAL_BROWSER_ERROR_RE.test(msg);
}

export function decideSharedMemoryStrategy({ platform = process.platform, disableDevShmEnv = process.env.CHROMIUM_DISABLE_DEV_SHM, shmAccessOk = false, shmStats = null } = {}) {
  if (platform !== 'linux') {
    return { useDevShm: false, passDisableDevShmFlag: false, ignoreDefaultArgs: [], mode: 'platform-default' };
  }
  if (String(disableDevShmEnv || '').trim() === '1') {
    return { useDevShm: false, passDisableDevShmFlag: true, ignoreDefaultArgs: [], mode: 'tmp-forced' };
  }
  if (shmAccessOk && shmStats && Number(shmStats.totalMb) >= MIN_DEV_SHM_MB) {
    // Playwright injects '--disable-dev-shm-usage' in its default chromiumSwitches;
    // it MUST be stripped via ignoreDefaultArgs so Chromium actually uses the 256 MiB /dev/shm mount.
    return {
      useDevShm: true,
      passDisableDevShmFlag: false,
      ignoreDefaultArgs: ['--disable-dev-shm-usage'],
      mode: 'dev-shm'
    };
  }
  return { useDevShm: false, passDisableDevShmFlag: true, ignoreDefaultArgs: [], mode: 'tmp-fallback' };
}

export function verifyDevShmActive({ shmStrategy, launchArgs } = {}) {
  if (!shmStrategy?.useDevShm) return false;
  if (!Array.isArray(launchArgs) || launchArgs.length === 0) return false;
  return !launchArgs.includes('--disable-dev-shm-usage');
}

async function readLinuxProcCmdline(pid) {
  if (!pid || !Number.isInteger(Number(pid))) return [];
  try {
    const raw = await fsp.readFile(`/proc/${Number(pid)}/cmdline`);
    return raw
      .toString('utf8')
      .split('\0')
      .map(s => s.trim())
      .filter(Boolean);
  } catch {
    return [];
  }
}

async function findLinuxChildChromiumCmdline(parentPid = process.pid) {
  if (process.platform !== 'linux') return [];
  try {
    const entries = await fsp.readdir('/proc');
    for (const name of entries) {
      if (!/^\d+$/.test(name)) continue;
      const pid = Number(name);
      if (pid === parentPid) continue;
      try {
        const st = await fsp.readFile(`/proc/${pid}/status`, 'utf8');
        const pp = st.match(/^PPid:\s+(\d+)/m);
        if (!pp || Number(pp[1]) !== parentPid) continue;
        const cmdline = await readLinuxProcCmdline(pid);
        if (cmdline.length && /chrom|headless_shell/i.test(cmdline[0])) {
          return cmdline;
        }
      } catch {}
    }
  } catch {}
  return [];
}

export async function resolveChromiumLaunchArgs(proc, { platform = process.platform, readProcCmdline = readLinuxProcCmdline, findChildCmdline = findLinuxChildChromiumCmdline } = {}) {
  if (Array.isArray(proc?.spawnargs) && proc.spawnargs.length > 0) {
    return { args: proc.spawnargs, source: 'spawnargs' };
  }
  if (platform === 'linux') {
    if (proc?.pid) {
      const cmdline = await readProcCmdline(proc.pid);
      if (Array.isArray(cmdline) && cmdline.length > 0) {
        return { args: cmdline, source: 'proc-cmdline' };
      }
    }
    const childCmdline = await findChildCmdline(process.pid);
    if (Array.isArray(childCmdline) && childCmdline.length > 0) {
      return { args: childCmdline, source: 'proc-child-cmdline' };
    }
  }
  return { args: [], source: 'unavailable' };
}

async function readMountUsageMb(mountPath) {
  if (process.platform !== 'linux' || typeof fsp.statfs !== 'function') return null;
  try {
    const st = await fsp.statfs(mountPath);
    const bsize = Number(st.bsize) || 4096;
    const totalBytes = Number(st.blocks) * bsize;
    const availBytes = Number(st.bavail) * bsize;
    if (!Number.isFinite(totalBytes) || totalBytes <= 0) return null;
    const usedBytes = Math.max(0, totalBytes - Math.max(0, availBytes));
    return {
      totalMb: Math.round(totalBytes / (1024 * 1024)),
      availMb: Math.round(Math.max(0, availBytes) / (1024 * 1024)),
      usedMb: Math.round(usedBytes / (1024 * 1024))
    };
  } catch {
    return null;
  }
}

async function readCgroupMemoryMb() {
  if (process.platform !== 'linux') return null;
  try {
    const raw = (await fsp.readFile('/sys/fs/cgroup/memory.current', 'utf8')).trim();
    const bytes = Number(raw);
    if (Number.isFinite(bytes) && bytes > 0) return Math.round(bytes / (1024 * 1024));
  } catch {}
  return null;
}

async function detectSharedMemoryStrategy() {
  if (process.platform !== 'linux') {
    return { ...decideSharedMemoryStrategy({ platform: process.platform }), shm: null, tmp: null };
  }
  const [shm, tmp] = await Promise.all([readMountUsageMb('/dev/shm'), readMountUsageMb('/tmp')]);
  let shmAccessOk = false;
  try {
    await fsp.access('/dev/shm', fs.constants.R_OK | fs.constants.W_OK | fs.constants.X_OK);
    shmAccessOk = true;
  } catch {}
  const decision = decideSharedMemoryStrategy({
    platform: process.platform,
    disableDevShmEnv: process.env.CHROMIUM_DISABLE_DEV_SHM,
    shmAccessOk,
    shmStats: shm
  });
  return { ...decision, shm, tmp };
}

async function loadPlaywrightChromium() {
  try {
    const mod = await import('playwright-core');
    return mod.chromium || mod.default?.chromium;
  } catch {}
  try {
    const mod = await import('playwright');
    return mod.chromium || mod.default?.chromium;
  } catch {}
  const req = createRequire(import.meta.url);
  for (const pkg of ['playwright-core', 'playwright']) {
    try {
      const mod = req(pkg);
      if (mod?.chromium) return mod.chromium;
    } catch {}
  }
  throw new Error('Neither playwright-core nor playwright is installed');
}

async function readLinuxTreeRssMb(rootPid) {
  let totalKb = 0;
  try {
    const selfStatus = await fsp.readFile(`/proc/${process.pid}/status`, 'utf8');
    const m = selfStatus.match(/^VmRSS:\s+(\d+)\s+kB/m);
    if (m) totalKb += Number(m[1]);
  } catch {
    return Math.round(process.memoryUsage().rss / (1024 * 1024));
  }
  if (rootPid && rootPid !== process.pid) {
    try {
      const entries = await fsp.readdir('/proc');
      const pids = new Set([rootPid]);
      const ppidMap = new Map();
      for (const name of entries) {
        if (!/^\d+$/.test(name)) continue;
        const pid = Number(name);
        try {
          const st = await fsp.readFile(`/proc/${pid}/status`, 'utf8');
          const pp = st.match(/^PPid:\s+(\d+)/m);
          const rss = st.match(/^VmRSS:\s+(\d+)\s+kB/m);
          if (pp) ppidMap.set(pid, { ppid: Number(pp[1]), rssKb: rss ? Number(rss[1]) : 0 });
        } catch {}
      }
      let grew = true;
      while (grew) {
        grew = false;
        for (const [pid, info] of ppidMap) {
          if (!pids.has(pid) && pids.has(info.ppid)) {
            pids.add(pid);
            grew = true;
          }
        }
      }
      for (const pid of pids) {
        const info = ppidMap.get(pid);
        if (info) totalKb += info.rssKb;
      }
    } catch {}
  }
  return Math.round(totalKb / 1024);
}

export class RenderError extends Error {
  constructor(message, status = 500, code = 'RENDER_ERROR') {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export class ChromiumRenderPool {
  constructor({
    renderUrl,
    maxQueue = 12,
    maxRendersBeforeRecycle = 150,
    maxRssMb = 900,
    chromiumChannel = process.env.CHROMIUM_CHANNEL || '',
    executablePath = process.env.CHROMIUM_EXECUTABLE_PATH || '',
    enableSandbox = process.env.CHROMIUM_SANDBOX !== '0',
    localAssets = null,
    logger = () => {}
  }) {
    this.renderUrl = renderUrl;
    this.maxQueue = Math.max(1, Number(maxQueue) || 12);
    this.maxRendersBeforeRecycle = Math.max(10, Number(maxRendersBeforeRecycle) || 150);
    this.maxRssMb = Math.max(256, Number(maxRssMb) || 900);
    this.chromiumChannel = chromiumChannel;
    this.executablePath = executablePath;
    this.enableSandbox = enableSandbox;
    this.localAssets = localAssets;
    this.logger = logger;

    this.browser = null;
    this.context = null;
    this.page = null;
    this.lastSyncedRevKey = '';
    this.browserPid = null;
    this.browserAlive = false;
    this.pageHealthy = false;
    this.pageCrashed = false;
    this.closingBrowser = false;
    this.shmMode = 'unknown';
    this.devShmActive = false;
    this.devShmVerifySource = 'none';
    this.launching = null;
    this.recovering = null;
    this.draining = false;
    this.consecutiveResets = 0;

    this.stderrTail = [];
    this.pageErrorTail = [];

    this.activeJob = null;
    this.queue = [];
    this.drainWaiters = [];

    this.stats = {
      launches: 0,
      recycles: 0,
      crashes: 0,
      pageCrashes: 0,
      browserCrashes: 0,
      recoveries: 0,
      recoveredRenders: 0,
      completed: 0,
      failed: 0,
      aborted: 0,
      timeouts: 0,
      queueRejected: 0,
      rendersSinceRestart: 0,
      lastRssMb: 0,
      lastCgroupMemMb: null,
      lastTmpUsedMb: null,
      lastTmpTotalMb: null,
      lastShmUsedMb: null,
      lastShmTotalMb: null,
      lastCrashAt: null,
      lastCrashKind: '',
      lastCrashReason: ''
    };
  }

  isPageUsable() {
    return Boolean(
      this.browser &&
      this.context &&
      this.page &&
      this.browserAlive &&
      this.pageHealthy &&
      !this.pageCrashed &&
      !this.page.isClosed()
    );
  }

  pushRing(buf, limit, text) {
    const clean = sanitizeDiagnosticText(text);
    if (!clean) return;
    buf.push(clean);
    if (buf.length > limit) buf.splice(0, buf.length - limit);
  }

  async collectDiagnostics() {
    const [rssMb, cgroupMemMb, tmp, shm] = await Promise.all([
      readLinuxTreeRssMb(this.browserPid),
      readCgroupMemoryMb(),
      readMountUsageMb('/tmp'),
      readMountUsageMb('/dev/shm')
    ]);
    this.stats.lastRssMb = rssMb;
    this.stats.lastCgroupMemMb = cgroupMemMb;
    this.stats.lastTmpUsedMb = tmp ? tmp.usedMb : null;
    this.stats.lastTmpTotalMb = tmp ? tmp.totalMb : null;
    this.stats.lastShmUsedMb = shm ? shm.usedMb : null;
    this.stats.lastShmTotalMb = shm ? shm.totalMb : null;
    return {
      rssMb,
      cgroupMemMb,
      tmpUsedMb: tmp ? tmp.usedMb : null,
      tmpAvailMb: tmp ? tmp.availMb : null,
      tmpTotalMb: tmp ? tmp.totalMb : null,
      shmUsedMb: shm ? shm.usedMb : null,
      shmAvailMb: shm ? shm.availMb : null,
      shmTotalMb: shm ? shm.totalMb : null,
      shmMode: this.shmMode,
      browserPid: this.browserPid,
      rendersSinceRestart: this.stats.rendersSinceRestart
    };
  }

  recordCrashMeta(kind, reason) {
    this.stats.lastCrashAt = new Date().toISOString();
    this.stats.lastCrashKind = String(kind || 'unknown').slice(0, 32);
    this.stats.lastCrashReason = sanitizeDiagnosticText(reason, 160);
  }

  scheduleIdleRecovery(reason) {
    if (this.draining || this.activeJob || this.recovering) return;
    this.recoverBrowserInternal(reason).catch(err => {
      this.logger('error', 'chromium_idle_recovery_failed', {
        reason,
        error: sanitizeDiagnosticText(err?.message || err, 180)
      });
    });
  }

  attachPageListeners(page) {
    page.on('pageerror', err => {
      const msg = sanitizeDiagnosticText(err?.message || err, 200);
      this.pushRing(this.pageErrorTail, MAX_PAGE_ERROR_TAIL, msg);
      this.logger('warn', 'render_page_error', {
        reqId: this.activeJob?.requestId || '',
        kind: this.activeJob?.meta?.kind || '',
        message: msg
      });
    });

    page.on('console', msg => {
      if (msg.type() !== 'error') return;
      const text = sanitizeDiagnosticText(msg.text(), 180);
      if (!text) return;
      this.pushRing(this.pageErrorTail, MAX_PAGE_ERROR_TAIL, `console.error: ${text}`);
      this.logger('warn', 'render_page_console_error', {
        reqId: this.activeJob?.requestId || '',
        kind: this.activeJob?.meta?.kind || '',
        message: text
      });
    });

    page.on('crash', () => {
      if (this.page !== page) return;
      const wasAlreadyCrashed = this.pageCrashed;
      this.pageCrashed = true;
      this.pageHealthy = false;
      if (!wasAlreadyCrashed && !this.closingBrowser && !this.draining) {
        this.stats.pageCrashes += 1;
        this.stats.crashes += 1;
        this.recordCrashMeta(this.activeJob?.meta?.kind || 'idle', 'page_crash_event');
        this.collectDiagnostics()
          .then(diag => {
            this.logger('error', 'chromium_page_crashed', {
              reqId: this.activeJob?.requestId || '',
              kind: this.activeJob?.meta?.kind || 'idle',
              theme: this.activeJob?.meta?.theme || '',
              pageCrashes: this.stats.pageCrashes,
              crashes: this.stats.crashes,
              ...diag,
              stderrTail: this.stderrTail.slice(-6),
              pageErrorTail: this.pageErrorTail.slice(-4)
            });
          })
          .catch(() => {});
        if (!this.activeJob) {
          this.scheduleIdleRecovery('idle_page_crash');
        }
      }
    });

    page.on('close', () => {
      if (this.page !== page) return;
      this.pageHealthy = false;
      if (!this.closingBrowser && !this.draining) {
        this.page = null;
        this.logger('warn', 'chromium_page_closed_unexpectedly', {
          reqId: this.activeJob?.requestId || '',
          kind: this.activeJob?.meta?.kind || ''
        });
        if (!this.activeJob) {
          this.scheduleIdleRecovery('idle_page_closed');
        }
      }
    });
  }

  async createReadyPage(context, timeoutMs = 20_000) {
    const page = await context.newPage();
    this.page = page;
    this.lastSyncedRevKey = '';
    this.pageCrashed = false;
    this.pageHealthy = false;
    this.attachPageListeners(page);
    await page.goto(this.renderUrl, { waitUntil: 'domcontentloaded', timeout: timeoutMs });
    await page.waitForFunction(
      () => window.__qq232RenderLoaded === true && typeof window.qq150BrowserRender === 'function',
      { timeout: Math.min(15_000, timeoutMs) }
    );
    await page.evaluate(() => typeof window.__dcRenderWarmFonts === 'function' ? window.__dcRenderWarmFonts() : null).catch(() => {});
    if (this.pageCrashed || page.isClosed()) {
      throw new Error('Render page crashed during initialization');
    }
    this.pageHealthy = true;
    return page;
  }

  async ensurePageReady() {
    if (this.isPageUsable()) {
      return this.page;
    }
    if (this.launching) return this.launching;
    this.launching = (async () => {
      await this.closeBrowserInternal();
      this.stderrTail = [];
      this.pageErrorTail = [];

      const chromium = await loadPlaywrightChromium();
      const shmStrategy = await detectSharedMemoryStrategy();
      this.shmMode = shmStrategy.mode;

      const args = [
        '--disable-gpu',
        ...(shmStrategy.passDisableDevShmFlag ? ['--disable-dev-shm-usage'] : []),
        '--disk-cache-size=1',
        '--media-cache-size=1',
        '--disable-gpu-shader-disk-cache',
        '--disable-breakpad',
        '--disable-crash-reporter',
        '--disable-component-update',
        '--disable-domain-reliability',
        '--disable-background-timer-throttling',
        '--disable-renderer-backgrounding',
        '--disable-ipc-flooding-protection',
        '--disable-features=Translate,BackForwardCache,MediaRouter,OptimizationHints,PaintHolding',
        '--force-color-profile=srgb',
        '--font-render-hinting=none',
        '--disable-background-networking',
        '--disable-extensions',
        '--disable-sync',
        '--metrics-recording-only',
        '--mute-audio',
        '--no-first-run',
        '--js-flags=--max-old-space-size=512'
      ];
      if (!this.enableSandbox) {
        args.push('--no-sandbox', '--disable-setuid-sandbox');
      }
      const launchOpts = {
        headless: true,
        args,
        ...(shmStrategy.ignoreDefaultArgs?.length ? { ignoreDefaultArgs: shmStrategy.ignoreDefaultArgs } : {}),
        handleSIGINT: false,
        handleSIGTERM: false,
        handleSIGHUP: false
      };
      if (this.executablePath) launchOpts.executablePath = this.executablePath;
      else if (this.chromiumChannel) launchOpts.channel = this.chromiumChannel;

      const browser = await chromium.launch(launchOpts);
      this.browser = browser;
      const proc = browser.process?.() || null;
      this.browserPid = proc?.pid || null;
      const launchArgInfo = await resolveChromiumLaunchArgs(proc);
      this.devShmVerifySource = launchArgInfo.source;
      this.devShmActive = verifyDevShmActive({ shmStrategy, launchArgs: launchArgInfo.args });
      this.browserAlive = true;
      this.stats.launches += 1;
      this.stats.rendersSinceRestart = 0;

      if (proc?.stderr) {
        let carry = '';
        proc.stderr.on('data', chunk => {
          carry += String(chunk || '');
          const parts = carry.split(/\r?\n/);
          carry = parts.pop() || '';
          for (const line of parts) {
            if (line.trim()) this.pushRing(this.stderrTail, MAX_STDERR_TAIL, line);
          }
        });
      }

      if (proc) {
        proc.once('exit', (code, signal) => {
          if (!this.closingBrowser && !this.draining) {
            this.logger('warn', 'chromium_process_exited', {
              pid: proc.pid,
              code,
              signal,
              rendersSinceRestart: this.stats.rendersSinceRestart,
              stderrTail: this.stderrTail.slice(-6)
            });
          }
        });
      }

      browser.on('disconnected', () => {
        if (this.browser === browser) {
          const unexpected = !this.closingBrowser && !this.draining;
          this.browserAlive = false;
          this.pageHealthy = false;
          this.page = null;
          this.context = null;
          this.browser = null;
          this.browserPid = null;
          if (unexpected) {
            this.stats.browserCrashes += 1;
            this.stats.crashes += 1;
            this.recordCrashMeta(this.activeJob?.meta?.kind || 'idle', 'browser_disconnected');
            this.logger('error', 'chromium_disconnected', {
              crashes: this.stats.crashes,
              browserCrashes: this.stats.browserCrashes,
              reqId: this.activeJob?.requestId || '',
              kind: this.activeJob?.meta?.kind || 'idle',
              stderrTail: this.stderrTail.slice(-6)
            });
            if (!this.activeJob) {
              this.scheduleIdleRecovery('idle_browser_disconnected');
            }
          }
        }
      });

      const context = await browser.newContext({
        viewport: { width: 1280, height: 720 },
        deviceScaleFactor: 1,
        locale: 'zh-CN'
      });
      this.context = context;
      const page = await this.createReadyPage(context, 20_000);
      const diag = await this.collectDiagnostics();
      this.logger('info', 'chromium_ready', {
        launches: this.stats.launches,
        sandbox: this.enableSandbox,
        devShmActive: this.devShmActive,
        devShmVerifySource: this.devShmVerifySource,
        ...diag
      });
      return page;
    })().finally(() => {
      this.launching = null;
    });
    return this.launching;
  }

  async closeBrowserInternal({ forceTimeoutMs = 4000 } = {}) {
    const b = this.browser;
    const pid = this.browserPid;
    this.closingBrowser = true;
    this.browser = null;
    this.context = null;
    this.page = null;
    this.lastSyncedRevKey = '';
    this.browserAlive = false;
    this.pageHealthy = false;
    this.pageCrashed = false;
    this.devShmActive = false;
    this.devShmVerifySource = 'none';
    this.browserPid = null;
    try {
      if (b) {
        await Promise.race([b.close().catch(() => {}), sleep(forceTimeoutMs)]);
      }
      if (pid && pid !== process.pid) {
        try {
          process.kill(pid, 0);
          process.kill(pid, 'SIGKILL');
          this.logger('warn', 'chromium_force_killed', { pid });
        } catch {}
      }
    } finally {
      this.closingBrowser = false;
    }
  }

  async resetContextAndPageInternal(reason = 'reset') {
    const oldPage = this.page;
    const oldContext = this.context;
    this.page = null;
    this.context = null;
    this.pageHealthy = false;
    this.consecutiveResets += 1;

    this.closingBrowser = true;
    try {
      if (oldPage && !oldPage.isClosed()) {
        await Promise.race([oldPage.close().catch(() => {}), sleep(2500)]);
      }
      if (oldContext) {
        await Promise.race([oldContext.close().catch(() => {}), sleep(2500)]);
      }
    } finally {
      this.closingBrowser = false;
    }

    if (this.draining) return;

    if (!this.browser || !this.browserAlive || this.pageCrashed || this.consecutiveResets >= 2) {
      await this.recoverBrowserInternal(`escalated_${reason}`);
      return;
    }

    try {
      const context = await this.browser.newContext({
        viewport: { width: 1280, height: 720 },
        deviceScaleFactor: 1,
        locale: 'zh-CN'
      });
      this.context = context;
      await this.createReadyPage(context, 15_000);
      this.logger('info', 'chromium_context_reset', {
        reason,
        consecutiveResets: this.consecutiveResets,
        pid: this.browserPid
      });
    } catch (err) {
      this.logger('warn', 'chromium_context_reset_failed', {
        reason,
        error: sanitizeDiagnosticText(err?.message || err, 180)
      });
      await this.recoverBrowserInternal(`reset_failed_${reason}`);
    }
  }

  async recoverBrowserInternal(reason = 'crash') {
    if (this.recovering) return this.recovering;
    this.recovering = (async () => {
      const t0 = Date.now();
      this.stats.recoveries += 1;
      const diagBefore = await this.collectDiagnostics().catch(() => ({}));
      this.logger('warn', 'chromium_recovery_start', {
        reason,
        recoveries: this.stats.recoveries,
        ...diagBefore
      });
      await this.closeBrowserInternal();
      this.consecutiveResets = 0;
      if (!this.draining) {
        await this.ensurePageReady();
      }
      const diagAfter = await this.collectDiagnostics().catch(() => ({}));
      this.logger('info', 'chromium_recovery_done', {
        reason,
        recoveries: this.stats.recoveries,
        durationMs: Date.now() - t0,
        ...diagAfter
      });
    })().finally(() => {
      this.recovering = null;
    });
    return this.recovering;
  }

  async probePageHealthy(page, timeoutMs = 1500) {
    if (!page || page !== this.page || page.isClosed() || this.pageCrashed || !this.browserAlive) {
      return false;
    }
    try {
      const ok = await Promise.race([
        page.evaluate(() => window.__qq232RenderLoaded === true && typeof window.qq150BrowserRender === 'function').catch(() => false),
        sleep(timeoutMs).then(() => false)
      ]);
      if (!ok) this.pageHealthy = false;
      return Boolean(ok);
    } catch {
      this.pageHealthy = false;
      return false;
    }
  }

  // Enqueue a single render job with unified deadlineMs and AbortSignal cancellation propagation.
  enqueue({ preloadedData, maxBytes = 4_500_000, snapshotRev = '', fittedRev = '', deadlineMs, signal = null, requestId = '', traceId = '', meta = null }) {
    if (this.draining) {
      return Promise.reject(new RenderError('渲染服务正在切换版本，请稍后重试', 503, 'RENDER_DRAINING'));
    }
    if (signal?.aborted) {
      this.stats.aborted += 1;
      return Promise.reject(new RenderError('请求已取消', 499, 'CLIENT_ABORTED'));
    }
    if (Date.now() >= deadlineMs) {
      this.stats.timeouts += 1;
      return Promise.reject(new RenderError('生成长图超时，请重试', 504, 'RENDER_TIMEOUT'));
    }
    if (this.queue.length >= this.maxQueue) {
      this.stats.queueRejected += 1;
      return Promise.reject(new RenderError('当前出图排队人数较多，请稍后重试', 429, 'RENDER_QUEUE_FULL'));
    }

    const safeMeta = {
      kind: String(meta?.kind || preloadedData?.spec?.kind || 'unknown').slice(0, 32),
      theme: String(meta?.theme || preloadedData?.spec?.theme || preloadedData?.userTheme || 'auto').slice(0, 32),
      region: String(meta?.region || preloadedData?.spec?.region || '').slice(0, 16),
      sheetCount: Number.isInteger(Number(meta?.sheetCount ?? preloadedData?.spec?.sheetCount ?? preloadedData?.spec?.customLimit))
        ? Number(meta?.sheetCount ?? preloadedData?.spec?.sheetCount ?? preloadedData?.spec?.customLimit)
        : null
    };

    return new Promise((resolve, reject) => {
      const job = {
        preloadedData,
        maxBytes,
        snapshotRev,
        fittedRev,
        deadlineMs,
        signal,
        requestId,
        traceId: traceId || requestId,
        meta: safeMeta,
        enqueuedAt: performance.now(),
        startedAt: 0,
        settled: false,
        queueTimer: null,
        onAbort: null,
        resolve,
        reject
      };

      const cancelFromQueue = (err) => {
        if (job.settled || this.activeJob === job) return;
        job.settled = true;
        clearTimeout(job.queueTimer);
        if (job.onAbort && signal) signal.removeEventListener('abort', job.onAbort);
        const idx = this.queue.indexOf(job);
        if (idx >= 0) this.queue.splice(idx, 1);
        reject(err);
      };

      job.onAbort = () => {
        if (this.activeJob !== job) {
          this.stats.aborted += 1;
          cancelFromQueue(new RenderError('请求已取消', 499, 'CLIENT_ABORTED'));
        }
      };
      if (signal) signal.addEventListener('abort', job.onAbort, { once: true });

      const waitBudget = Math.max(10, deadlineMs - Date.now());
      job.queueTimer = setTimeout(() => {
        if (this.activeJob !== job) {
          this.stats.timeouts += 1;
          cancelFromQueue(new RenderError('出图排队超时，请重试', 504, 'RENDER_TIMEOUT'));
        }
      }, waitBudget);

      this.queue.push(job);
      this.pump();
    });
  }

  pump() {
    if (this.activeJob || !this.queue.length) {
      if (!this.activeJob && !this.queue.length && this.draining) {
        for (const w of this.drainWaiters.splice(0)) w();
      }
      return;
    }
    const job = this.queue.shift();
    if (!job || job.settled) {
      this.pump();
      return;
    }
    clearTimeout(job.queueTimer);
    if (job.onAbort && job.signal) job.signal.removeEventListener('abort', job.onAbort);

    if (job.signal?.aborted) {
      job.settled = true;
      this.stats.aborted += 1;
      job.reject(new RenderError('请求已取消', 499, 'CLIENT_ABORTED'));
      this.pump();
      return;
    }
    if (Date.now() >= job.deadlineMs) {
      job.settled = true;
      this.stats.timeouts += 1;
      job.reject(new RenderError('出图超时，请重试', 504, 'RENDER_TIMEOUT'));
      this.pump();
      return;
    }

    this.activeJob = job;
    job.startedAt = performance.now();
    this.runJob(job)
      .then(res => {
        if (!job.settled) {
          job.settled = true;
          this.stats.completed += 1;
          this.stats.rendersSinceRestart += 1;
          job.resolve(res);
        }
      })
      .catch(err => {
        if (!job.settled) {
          job.settled = true;
          if (err?.code === 'CLIENT_ABORTED') this.stats.aborted += 1;
          else if (err?.code === 'RENDER_TIMEOUT') this.stats.timeouts += 1;
          else this.stats.failed += 1;
          job.reject(err);
        }
      })
      .finally(async () => {
        this.activeJob = null;
        await this.maybeRecycleOrHeal().catch(() => {});
        this.pump();
      });
  }

  async runJob(job) {
    const remainingMs = () => Math.max(100, job.deadlineMs - Date.now());

    for (let attempt = 0; attempt < 2; attempt++) {
      let timedOut = false;
      let aborted = false;
      let timer = null;
      let onAbort = null;
      let stage = 'ensure_page';
      const attemptT0 = Date.now();

      const raceAbort = new Promise((_, reject) => {
        if (job.signal?.aborted) {
          aborted = true;
          reject(new RenderError('请求已取消', 499, 'CLIENT_ABORTED'));
          return;
        }
        onAbort = () => {
          aborted = true;
          reject(new RenderError('请求已取消', 499, 'CLIENT_ABORTED'));
        };
        if (job.signal) job.signal.addEventListener('abort', onAbort, { once: true });
        timer = setTimeout(() => {
          timedOut = true;
          reject(new RenderError('生成长图超时，请重试', 504, 'RENDER_TIMEOUT'));
        }, remainingMs());
      });

      try {
        const work = (async () => {
          const tPage0 = performance.now();
          if (this.recovering) {
            await this.recovering;
          }
          const page = await this.ensurePageReady();
          const pageReadyMs = Math.round(performance.now() - tPage0);
          if (job.signal?.aborted) throw new RenderError('请求已取消', 499, 'CLIENT_ABORTED');

          stage = 'sync_assets';
          const tSync0 = performance.now();
          const revKey = `${job.snapshotRev}|${job.fittedRev}`;
          if (this.lastSyncedRevKey !== revKey) {
            await page.evaluate(
              meta => typeof window.__dcRenderSyncAssets === 'function' ? window.__dcRenderSyncAssets(meta) : null,
              { snapshotRev: job.snapshotRev, fittedRev: job.fittedRev }
            );
            this.lastSyncedRevKey = revKey;
          }
          const assetSyncMs = Math.round(performance.now() - tSync0);
          if (job.signal?.aborted) throw new RenderError('请求已取消', 499, 'CLIENT_ABORTED');

          stage = 'render';
          this.localAssets?.beginRenderMetrics?.();
          const tRender0 = performance.now();
          let result;
          try {
            result = await page.evaluate(
              ({ data, maxBytes }) => window.qq150BrowserRender({ preloadedData: data, maxBytes }),
              { data: job.preloadedData, maxBytes: job.maxBytes }
            );
          } finally {
            // Capture asset stats even on error (endRenderMetrics resets activeMetrics)
            job._lastAssetStats = this.localAssets?.endRenderMetrics?.() || null;
          }
          const chromiumRenderMs = Math.round(performance.now() - tRender0);
          if (job.signal?.aborted) throw new RenderError('请求已取消', 499, 'CLIENT_ABORTED');

          stage = 'encode_validate';
          const tDec0 = performance.now();
          if (!result || typeof result.base64 !== 'string' || !result.base64.length) {
            throw new RenderError('完整长图编码失败', 502, 'RENDER_ENCODE_FAILED');
          }
          const bytes = Buffer.from(result.base64, 'base64');
          const ipcDecodeMs = Math.round(performance.now() - tDec0);
          if (!bytes.byteLength || bytes.byteLength > job.maxBytes) {
            throw new RenderError('完整长图超出大小上限', 502, 'RENDER_SIZE_EXCEEDED');
          }
          const { base64, _timings: chromeTimings, ...meta } = result;
          this.consecutiveResets = 0;
          if (attempt > 0) this.stats.recoveredRenders += 1;
          const queueMs = Math.round(job.startedAt - job.enqueuedAt);
          const renderMs = Math.round(performance.now() - job.startedAt);
          return {
            bytes,
            meta: {
              ...meta,
              recovered: attempt > 0,
              queueMs,
              renderMs,
              timings: {
                queueMs,
                pageReadyMs,
                assetSyncMs,
                chromiumRenderMs,
                ipcDecodeMs,
                renderMs,
                ...(chromeTimings && typeof chromeTimings === 'object' ? { chrome: chromeTimings } : {}),
                ...(job._lastAssetStats ? { assets: job._lastAssetStats } : {})
              }
            }
          };
        })();

        // Prevent stray late rejections from work when raceAbort wins first
        work.catch(() => {});
        return await Promise.race([work, raceAbort]);
      } catch (err) {
        clearTimeout(timer);
        if (onAbort && job.signal) job.signal.removeEventListener('abort', onAbort);
        timer = null;
        onAbort = null;

        if (aborted) {
          await this.resetContextAndPageInternal('client_abort').catch(() => {});
          throw err instanceof RenderError ? err : new RenderError('请求已取消', 499, 'CLIENT_ABORTED');
        }

        if (timedOut) {
          const diag = await this.collectDiagnostics().catch(() => ({}));
          this.logger('warn', 'render_timeout', {
            reqId: job.requestId,
            kind: job.meta.kind,
            theme: job.meta.theme,
            stage,
            attempt,
            elapsedMs: Date.now() - attemptT0,
            ...diag
          });
          await this.resetContextAndPageInternal('timeout').catch(() => {});
          throw err instanceof RenderError ? err : new RenderError('生成长图超时，请重试', 504, 'RENDER_TIMEOUT');
        }

        const crashedByFlag = this.pageCrashed || !this.browserAlive || !this.page || this.page.isClosed();
        const crashedByMessage = isFatalBrowserError(err);
        let fatal = crashedByFlag || crashedByMessage;
        if (!fatal && !(err instanceof RenderError)) {
          const healthy = await this.probePageHealthy(this.page);
          if (!healthy) fatal = true;
        }

        if (fatal) {
          if (!this.pageCrashed && this.browserAlive) {
            this.stats.pageCrashes += 1;
            this.stats.crashes += 1;
          }
          const errSummary = sanitizeDiagnosticText(err?.message || err, 200);
          this.recordCrashMeta(job.meta.kind, errSummary);
          const diag = await this.collectDiagnostics().catch(() => ({}));
          this.logger('error', 'render_target_crashed', {
            reqId: job.requestId,
            kind: job.meta.kind,
            theme: job.meta.theme,
            region: job.meta.region,
            sheetCount: job.meta.sheetCount,
            stage,
            attempt,
            elapsedMs: Date.now() - attemptT0,
            error: errSummary,
            ...diag,
            stderrTail: this.stderrTail.slice(-6),
            pageErrorTail: this.pageErrorTail.slice(-4)
          });

          // Full browser restart guarantees clean /tmp profile & shmem cleanup so no poisoned page can persist.
          await this.recoverBrowserInternal(`job_crash_${stage}`).catch(recErr => {
            this.logger('error', 'chromium_recovery_error', {
              reqId: job.requestId,
              error: sanitizeDiagnosticText(recErr?.message || recErr, 180)
            });
          });

          const timeLeft = job.deadlineMs - Date.now();
          if (attempt === 0 && !this.draining && !job.signal?.aborted && timeLeft >= 4500 && this.isPageUsable()) {
            this.logger('info', 'render_crash_retrying', {
              reqId: job.requestId,
              kind: job.meta.kind,
              theme: job.meta.theme,
              remainingMs: timeLeft
            });
            continue;
          }

          if (attempt === 0) {
            throw new RenderError('渲染进程异常重启中，请稍后重试', 503, 'RENDER_TARGET_CRASHED');
          }
          throw new RenderError('图片渲染进程异常，请稍后重试', 500, 'RENDER_EXECUTION_FAILED');
        }

        if (err instanceof RenderError) throw err;
        const rawErrMsg = String(err?.message || '图片渲染失败');
        const cleanErrMsg = rawErrMsg.split(/\r?\n/)[0].replace(/^page\.evaluate:\s*/i, '').replace(/^Error:\s*/i, '').trim() || '图片渲染失败';
        throw new RenderError(cleanErrMsg, 500, 'RENDER_EXECUTION_FAILED');
      } finally {
        clearTimeout(timer);
        if (onAbort && job.signal) job.signal.removeEventListener('abort', onAbort);
      }
    }

    throw new RenderError('图片渲染进程异常，请稍后重试', 500, 'RENDER_EXECUTION_FAILED');
  }

  async maybeRecycleOrHeal() {
    if (this.activeJob || this.draining) return;
    if (!this.isPageUsable() && (this.browser || this.page || this.pageCrashed)) {
      await this.recoverBrowserInternal('post_job_unhealthy');
      return;
    }
    if (!this.browser || !this.browserAlive) return;

    const diag = await this.collectDiagnostics();
    const effectiveMemMb = Math.max(diag.rssMb || 0, diag.cgroupMemMb || 0);
    const tmpHigh = diag.tmpTotalMb > 0 && (diag.tmpAvailMb < 40 || (diag.tmpUsedMb / diag.tmpTotalMb) >= 0.68);
    const shmHigh = diag.shmMode === 'dev-shm' && diag.shmTotalMb > 0 && (diag.shmAvailMb < 80 || (diag.shmUsedMb / diag.shmTotalMb) >= 0.65);

    const idle = this.queue.length === 0;
    const countThreshold = idle ? this.maxRendersBeforeRecycle : Math.ceil(this.maxRendersBeforeRecycle * 1.5);
    const memThreshold = idle ? this.maxRssMb : Math.ceil(this.maxRssMb * 1.1);

    if (this.stats.rendersSinceRestart >= countThreshold || effectiveMemMb >= memThreshold || tmpHigh || shmHigh) {
      const reason = tmpHigh
        ? 'tmp_pressure'
        : shmHigh
          ? 'shm_pressure'
          : effectiveMemMb >= memThreshold
            ? 'memory_pressure'
            : 'render_count';
      this.logger('info', 'chromium_recycle', {
        reason,
        idle,
        rendersSinceRestart: this.stats.rendersSinceRestart,
        effectiveMemMb,
        maxRssMb: this.maxRssMb,
        ...diag
      });
      this.stats.recycles += 1;
      await this.closeBrowserInternal();
      // Always re-warm Chromium after recycle (foreground if queued, background if idle)
      // so the next user request never suffers a ~1.6s cold-launch stall.
      if (!this.draining) {
        if (this.queue.length > 0) {
          await this.ensurePageReady();
        } else {
          this.ensurePageReady().catch(err => {
            this.logger('warn', 'chromium_post_recycle_warm_failed', {
              error: sanitizeDiagnosticText(err?.message || err, 180)
            });
          });
        }
      }
    }
  }

  async drain(timeoutMs = 25_000) {
    this.draining = true;
    // Reject any still-queued tasks cleanly so callers can retry immediately on the new container
    while (this.queue.length) {
      const job = this.queue.shift();
      if (!job || job.settled) continue;
      job.settled = true;
      clearTimeout(job.queueTimer);
      if (job.onAbort && job.signal) job.signal.removeEventListener('abort', job.onAbort);
      job.reject(new RenderError('渲染服务正在切换版本，请稍后重试', 503, 'RENDER_DRAINING'));
    }
    if (this.activeJob) {
      await Promise.race([
        new Promise(resolve => this.drainWaiters.push(resolve)),
        sleep(timeoutMs)
      ]);
    }
    await this.closeBrowserInternal();
  }

  async getStatus() {
    const diag = await this.collectDiagnostics();
    return {
      browserAlive: this.isPageUsable(),
      pageHealthy: this.pageHealthy,
      pageCrashed: this.pageCrashed,
      shmMode: this.shmMode,
      devShmActive: this.devShmActive,
      draining: this.draining,
      activeRenders: this.activeJob ? 1 : 0,
      queueDepth: this.queue.length,
      maxQueue: this.maxQueue,
      rssMb: diag.rssMb,
      cgroupMemMb: diag.cgroupMemMb,
      tmpUsedMb: diag.tmpUsedMb,
      tmpTotalMb: diag.tmpTotalMb,
      shmUsedMb: diag.shmUsedMb,
      shmTotalMb: diag.shmTotalMb,
      ...this.stats
    };
  }
}
