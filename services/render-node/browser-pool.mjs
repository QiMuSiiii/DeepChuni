// Single persistent Chromium manager with bounded FIFO queue, unified timeout budget,
// AbortSignal cancellation propagation, crash auto-recovery, RSS/count idle recycle, and graceful drain.
import fsp from 'node:fs/promises';
import { createRequire } from 'node:module';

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
    logger = () => {}
  }) {
    this.renderUrl = renderUrl;
    this.maxQueue = Math.max(1, Number(maxQueue) || 12);
    this.maxRendersBeforeRecycle = Math.max(10, Number(maxRendersBeforeRecycle) || 150);
    this.maxRssMb = Math.max(256, Number(maxRssMb) || 900);
    this.chromiumChannel = chromiumChannel;
    this.executablePath = executablePath;
    this.enableSandbox = enableSandbox;
    this.logger = logger;

    this.browser = null;
    this.context = null;
    this.page = null;
    this.browserPid = null;
    this.browserAlive = false;
    this.launching = null;
    this.draining = false;

    this.activeJob = null;
    this.queue = [];
    this.drainWaiters = [];

    this.stats = {
      launches: 0,
      recycles: 0,
      crashes: 0,
      completed: 0,
      failed: 0,
      aborted: 0,
      timeouts: 0,
      queueRejected: 0,
      rendersSinceRestart: 0,
      lastRssMb: 0
    };
  }

  async ensurePageReady() {
    if (this.browser && this.page && this.browserAlive && !this.page.isClosed()) {
      return this.page;
    }
    if (this.launching) return this.launching;
    this.launching = (async () => {
      await this.closeBrowserInternal();
      const chromium = await loadPlaywrightChromium();
      const args = [
        '--disable-gpu',
        '--disable-dev-shm-usage',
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
      const launchOpts = { headless: true, args };
      if (this.executablePath) launchOpts.executablePath = this.executablePath;
      else if (this.chromiumChannel) launchOpts.channel = this.chromiumChannel;

      const browser = await chromium.launch(launchOpts);
      this.browser = browser;
      this.browserPid = browser.process?.()?.pid || null;
      this.browserAlive = true;
      this.stats.launches += 1;
      this.stats.rendersSinceRestart = 0;

      browser.on('disconnected', () => {
        if (this.browser === browser) {
          this.browserAlive = false;
          this.page = null;
          this.context = null;
          this.browser = null;
          this.browserPid = null;
          if (!this.draining) {
            this.stats.crashes += 1;
            this.logger('warn', 'chromium_disconnected', { crashes: this.stats.crashes });
          }
        }
      });

      const context = await browser.newContext({
        viewport: { width: 1280, height: 720 },
        deviceScaleFactor: 1,
        locale: 'zh-CN'
      });
      const page = await context.newPage();
      page.on('pageerror', err => {
        this.logger('warn', 'render_page_error', { message: String(err?.message || err).slice(0, 200) });
      });
      await page.goto(this.renderUrl, { waitUntil: 'domcontentloaded', timeout: 20_000 });
      await page.waitForFunction(
        () => window.__qq232RenderLoaded === true && typeof window.qq150BrowserRender === 'function',
        { timeout: 15_000 }
      );
      await page.evaluate(() => typeof window.__dcRenderWarmFonts === 'function' ? window.__dcRenderWarmFonts() : null).catch(() => {});

      this.context = context;
      this.page = page;
      this.logger('info', 'chromium_ready', { pid: this.browserPid, launches: this.stats.launches });
      return page;
    })().finally(() => {
      this.launching = null;
    });
    return this.launching;
  }

  async closeBrowserInternal() {
    const b = this.browser;
    this.browser = null;
    this.context = null;
    this.page = null;
    this.browserAlive = false;
    this.browserPid = null;
    if (b) {
      await b.close().catch(() => {});
    }
  }

  async resetPageInternal() {
    const oldPage = this.page;
    this.page = null;
    if (oldPage && !oldPage.isClosed()) {
      await oldPage.close().catch(() => {});
    }
    if (!this.browser || !this.browserAlive || !this.context) {
      await this.closeBrowserInternal();
      return;
    }
    try {
      const page = await this.context.newPage();
      await page.goto(this.renderUrl, { waitUntil: 'domcontentloaded', timeout: 15_000 });
      await page.waitForFunction(
        () => window.__qq232RenderLoaded === true && typeof window.qq150BrowserRender === 'function',
        { timeout: 10_000 }
      );
      await page.evaluate(() => typeof window.__dcRenderWarmFonts === 'function' ? window.__dcRenderWarmFonts() : null).catch(() => {});
      this.page = page;
    } catch {
      await this.closeBrowserInternal();
    }
  }

  // Enqueue a single render job with unified deadlineMs and AbortSignal cancellation propagation.
  enqueue({ preloadedData, maxBytes = 4_500_000, snapshotRev = '', fittedRev = '', deadlineMs, signal = null, requestId = '' }) {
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

    return new Promise((resolve, reject) => {
      const job = {
        preloadedData,
        maxBytes,
        snapshotRev,
        fittedRev,
        deadlineMs,
        signal,
        requestId,
        enqueuedAt: Date.now(),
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
    job.startedAt = Date.now();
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
        await this.maybeRecycleWhenIdle().catch(() => {});
        this.pump();
      });
  }

  async runJob(job) {
    const remainingMs = () => Math.max(100, job.deadlineMs - Date.now());
    let timedOut = false;
    let aborted = false;
    let timer = null;
    let onAbort = null;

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
        const page = await this.ensurePageReady();
        if (job.signal?.aborted) throw new RenderError('请求已取消', 499, 'CLIENT_ABORTED');

        await page.evaluate(
          meta => typeof window.__dcRenderSyncAssets === 'function' ? window.__dcRenderSyncAssets(meta) : null,
          { snapshotRev: job.snapshotRev, fittedRev: job.fittedRev }
        );
        if (job.signal?.aborted) throw new RenderError('请求已取消', 499, 'CLIENT_ABORTED');

        const result = await page.evaluate(
          ({ data, maxBytes }) => window.qq150BrowserRender({ preloadedData: data, maxBytes }),
          { data: job.preloadedData, maxBytes: job.maxBytes }
        );
        if (job.signal?.aborted) throw new RenderError('请求已取消', 499, 'CLIENT_ABORTED');
        if (!result || typeof result.base64 !== 'string' || !result.base64.length) {
          throw new RenderError('完整长图编码失败', 502, 'RENDER_ENCODE_FAILED');
        }
        const bytes = Buffer.from(result.base64, 'base64');
        if (!bytes.byteLength || bytes.byteLength > job.maxBytes) {
          throw new RenderError('完整长图超出大小上限', 502, 'RENDER_SIZE_EXCEEDED');
        }
        const { base64, ...meta } = result;
        return {
          bytes,
          meta: {
            ...meta,
            queueMs: job.startedAt - job.enqueuedAt,
            renderMs: Date.now() - job.startedAt
          }
        };
      })();

      return await Promise.race([work, raceAbort]);
    } catch (err) {
      // Stop any in-flight zombie canvas work immediately on timeout, cancellation, or fatal crash.
      if (timedOut || aborted || /Target closed|Session closed|Protocol error|Execution context/i.test(String(err?.message || ''))) {
        await this.resetPageInternal().catch(() => {});
      }
      if (err instanceof RenderError) throw err;
      throw new RenderError(String(err?.message || '图片渲染失败'), 500, 'RENDER_EXECUTION_FAILED');
    } finally {
      clearTimeout(timer);
      if (onAbort && job.signal) job.signal.removeEventListener('abort', onAbort);
    }
  }

  async maybeRecycleWhenIdle() {
    if (this.activeJob || this.queue.length || !this.browser || !this.browserAlive || this.draining) return;
    const rssMb = await readLinuxTreeRssMb(this.browserPid);
    this.stats.lastRssMb = rssMb;
    if (this.stats.rendersSinceRestart >= this.maxRendersBeforeRecycle || rssMb >= this.maxRssMb) {
      this.logger('info', 'chromium_idle_recycle', {
        rendersSinceRestart: this.stats.rendersSinceRestart,
        rssMb,
        maxRssMb: this.maxRssMb
      });
      this.stats.recycles += 1;
      await this.closeBrowserInternal();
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
        new Promise(resolve => setTimeout(resolve, timeoutMs))
      ]);
    }
    await this.closeBrowserInternal();
  }

  async getStatus() {
    const rssMb = await readLinuxTreeRssMb(this.browserPid);
    this.stats.lastRssMb = rssMb;
    return {
      browserAlive: Boolean(this.browserAlive && this.browser && this.page && !this.page.isClosed()),
      draining: this.draining,
      activeRenders: this.activeJob ? 1 : 0,
      queueDepth: this.queue.length,
      maxQueue: this.maxQueue,
      rssMb,
      ...this.stats
    };
  }
}
