// Regression & resilience tests for Chromium renderer crash detection, auto-recovery,
// /dev/shm strategy, structured non-PII diagnostics, and post-recovery long-image stability.
import assert from 'node:assert/strict';
import fsp from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { previewServer } from './preview-server.mjs';
import { signRenderRequest } from '../services/render-node/auth.mjs';
import { createRenderService } from '../services/render-node/server.mjs';
import {
  isFatalBrowserError,
  decideSharedMemoryStrategy,
  verifyDevShmActive,
  resolveChromiumLaunchArgs
} from '../services/render-node/browser-pool.mjs';

const SECRET = 'crash-recovery-test-secret-v253-01234567';
const PII_NAME = 'SecretPlayerName_DO_NOT_LOG_987654';
const PII_FRIEND_CODE = '9998887776665';
const tmpRoot = await fsp.mkdtemp(path.join(os.tmpdir(), 'dc-render-crash-test-'));

async function postRender(svcUrl, payload, timeoutMs = 25_000) {
  const body = JSON.stringify(payload);
  const headers = {
    'Content-Type': 'application/json',
    'X-Render-Timeout-Ms': String(timeoutMs),
    ...signRenderRequest({ secret: SECRET, method: 'POST', path: '/v1/render', body })
  };
  const res = await fetch(`${svcUrl}/v1/render`, {
    method: 'POST',
    headers,
    body,
    signal: AbortSignal.timeout(timeoutMs + 15_000)
  });
  if (!res.ok) {
    return { ok: false, status: res.status, json: await res.json().catch(() => null) };
  }
  const bytes = Buffer.from(await res.arrayBuffer());
  assert.equal(res.headers.get('content-type'), 'image/jpeg');
  assert.ok(bytes[0] === 0xff && bytes[1] === 0xd8 && bytes.at(-2) === 0xff && bytes.at(-1) === 0xd9, 'Valid JPEG');
  const meta = JSON.parse(Buffer.from(res.headers.get('x-render-meta'), 'base64').toString('utf8'));
  return { ok: true, status: 200, bytes: bytes.byteLength, meta };
}

async function triggerPageCrash(cdp) {
  // Page.crash terminates the renderer before it can reply; bound the wait so a stalled CDP response cannot hang the test.
  await Promise.race([
    cdp.send('Page.crash').catch(() => {}),
    new Promise(r => setTimeout(r, 3000))
  ]);
}

try {
  // 1. Unit checks: fatal error classification & /dev/shm strategy
  for (const msg of [
    'page.evaluate: Target crashed',
    'Page crashed',
    'Target closed',
    'Session closed',
    'Protocol error (Runtime.callFunctionOn): Target closed',
    'Execution context was destroyed',
    'Browser has been closed',
    'Connection closed'
  ]) {
    assert.equal(isFatalBrowserError(new Error(msg)), true, `Expected fatal error match for: ${msg}`);
  }
  assert.equal(isFatalBrowserError(new Error('未找到曲目信息')), false);
  assert.equal(isFatalBrowserError(new Error('没有符合分表条件的成绩')), false);

  const linux256 = decideSharedMemoryStrategy({
    platform: 'linux',
    disableDevShmEnv: '',
    shmAccessOk: true,
    shmStats: { totalMb: 256, availMb: 256, usedMb: 0 }
  });
  assert.equal(linux256.mode, 'dev-shm');
  assert.equal(linux256.passDisableDevShmFlag, false, '256 MiB /dev/shm must NOT pass --disable-dev-shm-usage');
  assert.deepEqual(linux256.ignoreDefaultArgs, ['--disable-dev-shm-usage'], 'Must strip Playwright default --disable-dev-shm-usage');

  const linux64 = decideSharedMemoryStrategy({
    platform: 'linux',
    disableDevShmEnv: '',
    shmAccessOk: true,
    shmStats: { totalMb: 64, availMb: 64, usedMb: 0 }
  });
  assert.equal(linux64.mode, 'tmp-fallback');
  assert.equal(linux64.passDisableDevShmFlag, true, 'Small 64 MiB /dev/shm must fall back to --disable-dev-shm-usage');

  const linuxForced = decideSharedMemoryStrategy({
    platform: 'linux',
    disableDevShmEnv: '1',
    shmAccessOk: true,
    shmStats: { totalMb: 256, availMb: 256, usedMb: 0 }
  });
  assert.equal(linuxForced.mode, 'tmp-forced');
  assert.equal(linuxForced.passDisableDevShmFlag, true);

  // Strict devShmActive verification: unavailable/empty argv MUST return false (never false-positive true)
  assert.equal(verifyDevShmActive({ shmStrategy: linux256, launchArgs: [] }), false, 'Empty spawnargs must never report devShmActive=true');
  assert.equal(verifyDevShmActive({ shmStrategy: linux256, launchArgs: null }), false, 'Null spawnargs must never report devShmActive=true');
  assert.equal(verifyDevShmActive({ shmStrategy: linux256, launchArgs: ['/ms-playwright/chrome-headless-shell', '--disable-dev-shm-usage'] }), false);
  assert.equal(verifyDevShmActive({ shmStrategy: linux256, launchArgs: ['/ms-playwright/chrome-headless-shell', '--disable-gpu'] }), true);
  assert.equal(verifyDevShmActive({ shmStrategy: linux64, launchArgs: ['/ms-playwright/chrome-headless-shell', '--disable-gpu'] }), false);

  // Fallback to Linux /proc/<pid>/cmdline when browser.process().spawnargs is missing
  const fromProc = await resolveChromiumLaunchArgs(
    { pid: 4242, spawnargs: undefined },
    { platform: 'linux', readProcCmdline: async (pid) => (pid === 4242 ? ['/ms-playwright/headless_shell', '--disable-gpu'] : []) }
  );
  assert.equal(fromProc.source, 'proc-cmdline');
  assert.equal(verifyDevShmActive({ shmStrategy: linux256, launchArgs: fromProc.args }), true);

  const fromMissing = await resolveChromiumLaunchArgs(null, { platform: 'linux', findChildCmdline: async () => [] });
  assert.equal(fromMissing.source, 'unavailable');
  assert.equal(verifyDevShmActive({ shmStrategy: linux256, launchArgs: fromMissing.args }), false);

  // 2. Live render service with structured log capture
  const logs = [];
  const captureLogger = (level, event, fields = {}) => {
    logs.push({ level, event, fields, line: JSON.stringify({ level, event, ...fields }) });
  };

  const preview = await previewServer({
    overrides: {
      QQ_BOT_DIAG_TOKEN: 'diag-token-v253',
      RENDER_SHARED_SECRET: SECRET
    }
  });
  preview.env.PUBLIC_ORIGIN = preview.url;

  const svc = await createRenderService({
    port: 0,
    host: '127.0.0.1',
    secrets: [SECRET],
    dataDir: path.join(tmpRoot, 'svc-data'),
    originBaseUrl: preview.url,
    chromiumChannel: process.env.CHROMIUM_CHANNEL || (process.platform === 'win32' ? 'chrome' : ''),
    logger: captureLogger
  });
  preview.env.RENDER_SERVICE_URL = svc.url;

  try {
    // Baseline render must succeed
    const helpPayload = { spec: { kind: 'help', group: true, theme: 'xvx', region: 'cn', version: 24527 } };
    const baseRes = await postRender(svc.url, helpPayload);
    assert.equal(baseRes.ok, true);
    assert.equal(baseRes.meta.recovered, false);

    // 3. Test Case A: Idle renderer page crash (real CDP Page.crash -> page.on('crash') -> background self-heal)
    const launchesBeforeIdleCrash = svc.pool.stats.launches;
    const cdpIdle = await svc.pool.context.newCDPSession(svc.pool.page);
    await triggerPageCrash(cdpIdle);

    // Wait for background idle recovery to bring up a healthy page automatically
    const idleDeadline = Date.now() + 15_000;
    let rzAfterIdle = null;
    while (Date.now() < idleDeadline) {
      rzAfterIdle = await (await fetch(`${svc.url}/readyz`)).json();
      if (rzAfterIdle.ready && rzAfterIdle.browserAlive && rzAfterIdle.pageHealthy && rzAfterIdle.metrics.launches > launchesBeforeIdleCrash) {
        break;
      }
      await new Promise(r => setTimeout(r, 150));
    }
    assert.equal(rzAfterIdle?.ready, true, 'Service must self-heal after idle Page.crash');
    assert.equal(rzAfterIdle?.pageHealthy, true);
    assert.equal(rzAfterIdle?.pageCrashed, false);
    assert.ok(rzAfterIdle.metrics.pageCrashes >= 1, `Expected pageCrashes >= 1, got ${rzAfterIdle.metrics.pageCrashes}`);
    assert.ok(rzAfterIdle.metrics.recoveries >= 1, `Expected recoveries >= 1, got ${rzAfterIdle.metrics.recoveries}`);
    assert.ok(rzAfterIdle.metrics.launches > launchesBeforeIdleCrash, 'Expected full browser relaunch after page crash');

    const postIdleRender = await postRender(svc.url, helpPayload);
    assert.equal(postIdleRender.ok, true, 'Render immediately after idle page crash must succeed');

    // 4. Test Case B: Mid-request Target crashed during active render (must recover & transparently retry once -> HTTP 200!)
    const jpCat = await (await fetch(`${preview.url}/api/catalog/query?region=jp&constantVersion=25000`)).json();
    const sampleScores = jpCat.songs
      .filter(s => !s.disabled)
      .flatMap(s => (s.difficulties || []).filter(d => d.difficulty === 3 && !d.disabled && !d.opLocked).map(d => ({ id: s.id, level_index: 3, score: 1009500, full_combo: 'alljustice' })))
      .slice(0, 55);
    const piiAccount = {
      key: 'crash-test-account',
      player: { name: PII_NAME, friend_code: PII_FRIEND_CODE, rating_possession: 'rainbow' },
      preferences: { displayName: PII_NAME, board: 'rainbow', hideFriendCode: true },
      scores: sampleScores
    };

    const launchesBeforeMidCrash = svc.pool.stats.launches;
    const cdpMid = await svc.pool.context.newCDPSession(svc.pool.page);
    // Delay inside page briefly on this ONE instance so CDP Page.crash lands right inside page.evaluate
    await svc.pool.page.evaluate(() => {
      const orig = window.qq150BrowserRender;
      window.qq150BrowserRender = async function wrappedOnce(arg) {
        await new Promise(r => setTimeout(r, 350));
        return orig(arg);
      };
    });
    const midCrashPromise = postRender(svc.url, {
      spec: { kind: 'b50', region: 'jp', version: 25000, theme: 'xvx' },
      account: piiAccount
    });
    await new Promise(r => setTimeout(r, 120));
    await triggerPageCrash(cdpMid);

    const midCrashRes = await midCrashPromise;
    assert.equal(midCrashRes.ok, true, `Mid-request Target crashed must transparently recover and succeed: ${JSON.stringify(midCrashRes)}`);
    assert.equal(midCrashRes.meta.recovered, true, 'Successful retry after crash must mark meta.recovered=true');
    assert.ok(svc.pool.stats.launches > launchesBeforeMidCrash, 'Must relaunch browser after mid-request crash');
    assert.ok(svc.pool.stats.recoveredRenders >= 1, 'Must increment recoveredRenders metric');

    // Verify structured crash log exists and contains ZERO user PII or secrets
    const crashLogs = logs.filter(l => l.event === 'render_target_crashed');
    assert.ok(crashLogs.length >= 1, 'Must emit structured render_target_crashed diagnostic event');
    assert.equal(crashLogs.at(-1).fields.kind, 'b50');
    assert.equal(crashLogs.at(-1).fields.stage, 'render');
    for (const entry of logs) {
      assert.equal(entry.line.includes(PII_NAME), false, `Log leaked player name: ${entry.line}`);
      assert.equal(entry.line.includes(PII_FRIEND_CODE), false, `Log leaked friend_code: ${entry.line}`);
      assert.equal(entry.line.includes(SECRET), false, `Log leaked shared secret: ${entry.line}`);
    }

    // 5. Test Case C: Non-fatal application error (missing songInfo) must NOT restart Chromium
    const launchesBeforeAppErr = svc.pool.stats.launches;
    const appErrRes = await postRender(svc.url, { spec: { kind: 'song', region: 'jp', version: 25000, theme: 'mate' } });
    assert.equal(appErrRes.ok, false);
    assert.equal(appErrRes.status, 500);
    assert.equal(svc.pool.stats.launches, launchesBeforeAppErr, 'Normal app validation error must NOT restart Chromium');
    assert.equal(svc.pool.isPageUsable(), true, 'Page must remain healthy after normal app error');

    // 6. Test Case D: Post-recovery consecutive long-image burst (zero crashes/recoveries/failures allowed!)
    const rzBeforeBurst = await (await fetch(`${svc.url}/readyz`)).json();
    const burstCases = [
      { spec: { kind: 'constants', level: '14+', region: 'jp', version: 25000, difficulty: 3, theme: 'sun' } },
      { spec: { kind: 'version-songs', songVersion: 24500, songVersionName: 'X-VERSE-X', region: 'jp', version: 25000, difficulties: [3], theme: 'star' } },
      { spec: { kind: 'b50', region: 'jp', version: 25000, theme: 'mystery' }, account: piiAccount },
      { spec: { kind: 'help', group: true, theme: 'mystery', region: 'cn', version: 24527 } },
      { spec: { kind: 'constants', level: '15', region: 'jp', version: 25000, difficulty: 3, theme: 'xvx' } }
    ];
    for (const tc of burstCases) {
      const r = await postRender(svc.url, tc);
      assert.equal(r.ok, true, `Post-recovery burst failed for ${tc.spec.kind}: ${JSON.stringify(r)}`);
      assert.equal(r.meta.recovered, false, `Burst render must not require crash recovery: ${tc.spec.kind}`);
      assert.ok(r.meta.width * r.meta.height <= 15_500_000, `Canvas pixels bounded for ${tc.spec.kind}`);
    }
    const rzAfterBurst = await (await fetch(`${svc.url}/readyz`)).json();
    assert.equal(rzAfterBurst.metrics.crashes - rzBeforeBurst.metrics.crashes, 0, 'Burst must produce zero crashes');
    assert.equal(rzAfterBurst.metrics.pageCrashes - rzBeforeBurst.metrics.pageCrashes, 0, 'Burst must produce zero pageCrashes');
    assert.equal(rzAfterBurst.metrics.recoveries - rzBeforeBurst.metrics.recoveries, 0, 'Burst must produce zero recoveries');
    assert.equal(rzAfterBurst.metrics.recoveredRenders - rzBeforeBurst.metrics.recoveredRenders, 0, 'Burst must produce zero recoveredRenders');
    assert.equal(rzAfterBurst.metrics.failed - rzBeforeBurst.metrics.failed, 0, 'Burst must produce zero failures');

    // 7. Test Case E: Worker /api/qq-bot/diag?render=1&nocache=1 bypasses R2 cache and verifies real HK render
    const diag1 = await (await fetch(`${preview.url}/api/qq-bot/diag?render=1&kind=help&group=1&theme=xvx&engine=hk&nocache=1`, {
      headers: { 'X-Diag-Token': 'diag-token-v253' },
      signal: AbortSignal.timeout(40_000)
    })).json();
    assert.equal(diag1.ok, true, `diag nocache=1 failed: ${JSON.stringify(diag1)}`);
    assert.equal(diag1.cacheHit, false, 'nocache=1 must bypass R2 cache and hit live Chromium');
    assert.ok(diag1.bytes > 50_000 && diag1.renderRevision, 'diag nocache=1 must return bytes & renderRevision');

    const rzFinal = await (await fetch(`${svc.url}/readyz`)).json();
    assert.equal(rzFinal.ready, true);
    assert.equal(rzFinal.browserAlive, true);
    assert.equal(rzFinal.pageHealthy, true);
    assert.equal(rzFinal.pageCrashed, false);
    if (rzFinal.shmMode === 'dev-shm') {
      assert.equal(rzFinal.devShmActive, true, 'Linux dev-shm mode must strip Playwright default --disable-dev-shm-usage');
      const launchArgInfo = await resolveChromiumLaunchArgs(svc.pool.browser?.process?.() || null);
      assert.ok(launchArgInfo.args.length > 0, `Expected non-empty Chromium argv (source=${launchArgInfo.source})`);
      assert.equal(launchArgInfo.args.includes('--disable-dev-shm-usage'), false, 'Chromium argv must not include --disable-dev-shm-usage when dev-shm is active');
    }

    console.log('PASS render-crash-recovery:', JSON.stringify({
      launches: rzFinal.metrics.launches,
      pageCrashes: rzFinal.metrics.pageCrashes,
      recoveries: rzFinal.metrics.recoveries,
      recoveredRenders: rzFinal.metrics.recoveredRenders,
      completed: rzFinal.metrics.completed,
      shmMode: rzFinal.shmMode,
      devShmActive: rzFinal.devShmActive,
      rssMb: rzFinal.rssMb
    }));
  } catch (err) {
    console.error('render-crash-recovery failure tail:', logs.slice(-12).map(l => l.line).join('\n'));
    throw err;
  } finally {
    await Promise.race([svc.close().catch(() => {}), new Promise(r => setTimeout(r, 15_000))]);
    await Promise.race([preview.close().catch(() => {}), new Promise(r => setTimeout(r, 5_000))]);
  }
} finally {
  await fsp.rm(tmpRoot, { recursive: true, force: true }).catch(() => {});
}
