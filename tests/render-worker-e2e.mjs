// Phase 4 End-to-End Integration Test: Cloudflare Worker <-> HK Persistent Chromium Render Service
// Verifies with env.BROWSER = undefined and zero Browser Rendering / @cloudflare/puppeteer references:
//   1. Unconditional HK Chromium routing (/api/qq-bot/diag & /api/qq-bot/diag?render=1) without RENDER_TRAFFIC_ENABLED
//   2. Partner NapCat/NoneBot gateway (/api/partner/v1/event) -> Worker -> HMAC -> Chromium -> R2 -> JPEG URL
//   3. Scheme A Zero-R2-Secret asset hot-sync (/api/internal/render-assets/*) + strict 403 isolation from social100
//   4. Signed release manifest PUT/GET (/api/internal/render-releases/desired)
//   5. Zero fallback to Browser Rendering when HK renderer is unavailable
//   6. Permanent regression guard against re-introducing env.BROWSER or @cloudflare/puppeteer
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fsp from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import { previewServer } from './preview-server.mjs';
import { createRenderService } from '../services/render-node/server.mjs';
import { signRenderRequest } from '../services/render-node/auth.mjs';
import { buildReleaseManifest, generateManifestKeyPair } from '../scripts/release-manifest.mjs';
import { encryptBootstrapPayload } from '../scripts/render-bootstrap-submit.mjs';

const SHARED_SECRET = 'e2e-phase3-render-shared-secret-01234567';
const CI_PUBLISH_TOKEN = 'e2e-phase3-ci-publish-token-0123456789ab';
const MANIFEST_KP = generateManifestKeyPair();
const PARTNER_TOKEN = 'dc_bot_e2e_partner_test_token_001';
const DIAG_TOKEN = 'e2e-diag-token-001';
const tmpDir = await fsp.mkdtemp(path.join(os.tmpdir(), 'dc-worker-e2e-'));

// Start Worker previewServer FIRST (we will inject RENDER_SERVICE_URL dynamically once render-node binds!)
const dynamicEnv = {
  PUBLIC_ORIGIN: '',
  RENDER_SERVICE_URL: '',
  RENDER_SHARED_SECRET: SHARED_SECRET,
  RENDER_CI_PUBLISH_TOKEN: CI_PUBLISH_TOKEN,
  RENDER_MANIFEST_PUBLIC_KEY: MANIFEST_KP.publicKeyHex,
  QQ_BOT_SECRET: 'e2e-qq-bot-secret',
  QQ_BOT_DIAG_TOKEN: DIAG_TOKEN,
  PARTNER_BOTS: JSON.stringify({ napcat_e2e: { token: PARTNER_TOKEN, allowPrivate: true } })
};
const preview = await previewServer({ overrides: dynamicEnv });
preview.env.PUBLIC_ORIGIN = preview.url;

const svc = await createRenderService({
  port: 0,
  host: '127.0.0.1',
  secrets: [SHARED_SECRET],
  dataDir: tmpDir,
  originBaseUrl: preview.url,
  originSyncBaseUrl: preview.url, // Scheme A: zero R2 creds on HK!
  syncSecret: SHARED_SECRET,
  chromiumChannel: process.env.CHROMIUM_CHANNEL || (process.platform === 'win32' ? 'chrome' : ''),
  logger: () => {}
});
preview.env.RENDER_SERVICE_URL = svc.url;

try {
  // 1. Phase 4: HK Chromium is the sole unconditional render engine (Browser Rendering retired)
  assert.equal(preview.env.BROWSER, undefined, 'env.BROWSER must not exist');
  const diagProbe = await (await fetch(`${preview.url}/api/qq-bot/diag`, {
    headers: { 'X-Diag-Token': DIAG_TOKEN }
  })).json();
  assert.equal(diagProbe.ok, true);
  assert.equal(diagProbe.engine, 'hk-chromium');
  assert.equal(diagProbe.browserAlive, true);
  assert.equal(diagProbe.browserStats, undefined, 'retired browserStats must not be returned');

  const diagRender = await (await fetch(`${preview.url}/api/qq-bot/diag?render=1&kind=constants&level=14%2B&region=jp&version=25000&difficulty=3`, {
    headers: { 'X-Diag-Token': DIAG_TOKEN }
  })).json();
  assert.equal(diagRender.ok, true, `HK diag render failed: ${JSON.stringify(diagRender)}`);
  assert.ok(diagRender.bytes > 10_000 && diagRender.width > 1000);

  // 2. Partner NapCat/NoneBot gateway end-to-end (help + bound b50)
  const jpCat = await (await fetch(`${preview.url}/api/catalog/query?region=jp&constantVersion=25000`)).json();
  const scores = jpCat.songs
    .filter(s => !s.disabled)
    .flatMap(s => (s.difficulties || []).filter(d => d.difficulty === 3 && !d.disabled && !d.opLocked).map(d => ({ id: s.id, level_index: 3, score: 1009500, full_combo: 'alljustice' })))
    .slice(0, 60);
  const bindCode = 'ABCD2345';
  const sha = s => crypto.createHash('sha256').update(s).digest('hex');
  await preview.DB.prepare("INSERT INTO users(id,username,display_name,password_hash,password_salt,created_at) VALUES('u-e2e','e2e','E2E玩家','','',1)").run();
  await preview.DB.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,synced_at) VALUES('s-e2e','u-e2e','json','json','10001','',?,100)")
    .bind(JSON.stringify({ player: { name: 'E2E玩家', rating_possession: 'rainbow' }, scores })).run();
  await preview.DB.prepare("UPDATE users SET active_source_id='s-e2e' WHERE id='u-e2e'").run();
  await preview.DB.prepare("INSERT INTO qq_bot_challenges132(qq_id,code_hash,user_id,confirm_hash,expires_at) VALUES('web:u-e2e',?,'u-e2e','web1step',?)")
    .bind(sha('webbind:' + bindCode), Date.now() + 600000).run();

  const sendPartner = async (message, msgId) => {
    const res = await fetch(`${preview.url}/api/partner/v1/event`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${PARTNER_TOKEN}` },
      body: JSON.stringify({ botId: 'napcat_e2e', messageType: 'group', groupId: '999001', userId: '10001', atMe: true, messageId: msgId, message })
    });
    assert.equal(res.status, 200);
    return res.json();
  };

  const bindReply = await sendPartner('绑定 ' + bindCode, 'm-bind-1');
  assert.match(bindReply.reply?.[0]?.text || '', /绑定成功/, `Bind failed: ${JSON.stringify(bindReply)}`);

  const helpReply = await sendPartner('help 主题:mystery', 'm-help-1');
  const helpImgSeg = (helpReply.reply || []).find(x => x.type === 'image');
  assert.ok(helpImgSeg?.url, `Expected help image URL, got ${JSON.stringify(helpReply)}`);
  const helpImgRes = await fetch(helpImgSeg.url);
  assert.equal(helpImgRes.status, 200);
  const helpJpeg = Buffer.from(await helpImgRes.arrayBuffer());
  assert.ok(helpJpeg[0] === 0xff && helpJpeg[1] === 0xd8 && helpJpeg.byteLength > 100_000, 'Partner help JPEG valid');

  const b50Reply = await sendPartner('b50 mate', 'm-b50-1');
  const b50ImgSeg = (b50Reply.reply || []).find(x => x.type === 'image');
  assert.ok(b50ImgSeg?.url, `Expected b50 image URL, got ${JSON.stringify(b50Reply)}`);
  const b50ImgRes = await fetch(b50ImgSeg.url);
  assert.equal(b50ImgRes.status, 200);
  const b50Jpeg = Buffer.from(await b50ImgRes.arrayBuffer());
  assert.ok(b50Jpeg[0] === 0xff && b50Jpeg[1] === 0xd8 && b50Jpeg.byteLength > 200_000, 'Partner B50 JPEG valid');

  // 3. Scheme A Zero-R2-Secret Asset Hot-Sync + 403 isolation from non-allowlisted social100
  const forbidPath = '/api/internal/render-assets/dataset/social100';
  const forbidRes = await fetch(`${preview.url}${forbidPath}`, {
    headers: signRenderRequest({ secret: SHARED_SECRET, method: 'GET', path: forbidPath, body: '' })
  });
  assert.equal(forbidRes.status, 403, 'Non-allowlisted dataset must return 403');

  const customTrophies = Buffer.from(JSON.stringify({ trophies: [{ id: 1, name: 'TestHotReload' }] }));
  const trophiesSha = crypto.createHash('sha256').update(customTrophies).digest('hex').slice(0, 16);
  await preview.env.SOCIAL_IMAGES.put('catalog-data/profile-trophies.json.gz', gzipSync(customTrophies), { httpMetadata: { contentType: 'application/gzip' } });
  const hotRev = 'hotrev' + String(Date.now()).slice(-10);
  const hotManifest = {
    schema: 1,
    revision: hotRev,
    updatedAt: new Date().toISOString(),
    files: { 'profile-trophies': { key: 'catalog-data/profile-trophies.json.gz', sha256: trophiesSha, rawBytes: customTrophies.byteLength } }
  };
  await preview.env.SOCIAL_IMAGES.put('catalog-data/manifest.json', JSON.stringify(hotManifest), { httpMetadata: { contentType: 'application/json' } });

  const prevRevBeforeSync = svc.assetSyncer.getStatus().currentRev;
  const syncPath = '/internal/sync-assets';
  const syncRes = await (await fetch(`${svc.url}${syncPath}`, {
    method: 'POST',
    headers: signRenderRequest({ secret: SHARED_SECRET, method: 'POST', path: syncPath, body: '' })
  })).json();
  assert.equal(syncRes.ok, true);
  assert.equal(syncRes.status.currentRev, hotRev);
  assert.equal(syncRes.status.previousRev, prevRevBeforeSync, 'Previous snapshot must be preserved on Scheme A hot sync');

  // 4. Ed25519-signed release manifest PUT & GET via Worker (least-privilege isolation!)
  const buildInfo = JSON.parse(await fsp.readFile('build-info.json', 'utf8'));
  const signedManifest = buildReleaseManifest({
    buildInfo,
    gitSha: 'dd5dcda1234567890abcdef1234567890abcdef1',
    imageDigest: 'sha256:' + 'c'.repeat(64),
    assetRevision: hotRev,
    privateKeyHex: MANIFEST_KP.privateKeyHex
  });
  const relBody = JSON.stringify(signedManifest);
  const putPath = '/api/internal/render-releases/desired';
  // HK host's RENDER_SHARED_SECRET MUST be rejected (401) on PUT — HK has ZERO manifest write privilege!
  const hkPutAttempt = await fetch(`${preview.url}${putPath}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...signRenderRequest({ secret: SHARED_SECRET, method: 'PUT', path: putPath, body: relBody }) },
    body: relBody
  });
  assert.equal(hkPutAttempt.status, 401, 'HK RENDER_SHARED_SECRET must NOT be authorized to PUT release manifests');

  // CI's RENDER_CI_PUBLISH_TOKEN + Ed25519-signed manifest succeeds
  const putRes = await fetch(`${preview.url}${putPath}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...signRenderRequest({ secret: CI_PUBLISH_TOKEN, method: 'PUT', path: putPath, body: relBody }) },
    body: relBody
  });
  assert.equal(putRes.status, 200);
  // Tampered manifest rejected by Worker Ed25519 public key verification
  const badBody = JSON.stringify({ ...signedManifest, renderRevision: '0000000000000000' });
  const badPut = await fetch(`${preview.url}${putPath}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...signRenderRequest({ secret: CI_PUBLISH_TOKEN, method: 'PUT', path: putPath, body: badBody }) },
    body: badBody
  });
  assert.equal(badPut.status, 400);
  // HK updater reads desired manifest with SHARED_SECRET
  const getRes = await fetch(`${preview.url}${putPath}`, {
    headers: signRenderRequest({ secret: SHARED_SECRET, method: 'GET', path: putPath, body: '' })
  });
  assert.equal(getRes.status, 200);
  const fetchedManifest = await getRes.json();
  assert.equal(fetchedManifest.releaseId, signedManifest.releaseId);

  // 4b. One-Time End-to-End Sealed Bootstrap Drop (AES-256-GCM + burn on DELETE + strict auth)
  const bKeyHex = crypto.randomBytes(32).toString('hex');
  const bPath = '/api/internal/render-bootstrap';
  const bBlob = encryptBootstrapPayload({ ghcrUser: 'QiMuSiiii', ghcrReadToken: 'ghp_test_read_packages_1234', cfTunnelToken: 'eyJhIjoiY2Z0dW5uZWx0b2tlbiJ9' }, bKeyHex, 3600_000);
  const bBody = JSON.stringify(bBlob);
  // HK SHARED_SECRET must NOT be allowed to PUT bootstrap drop
  const hkPutB = await fetch(`${preview.url}${bPath}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...signRenderRequest({ secret: SHARED_SECRET, method: 'PUT', path: bPath, body: bBody }) },
    body: bBody
  });
  assert.equal(hkPutB.status, 401);
  // CI_PUBLISH_TOKEN PUT succeeds
  const ciPutB = await fetch(`${preview.url}${bPath}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...signRenderRequest({ secret: CI_PUBLISH_TOKEN, method: 'PUT', path: bPath, body: bBody }) },
    body: bBody
  });
  assert.equal(ciPutB.status, 200);
  // HK GET retrieves opaque ciphertext & decrypts locally
  const hkGetB = await fetch(`${preview.url}${bPath}`, {
    headers: signRenderRequest({ secret: SHARED_SECRET, method: 'GET', path: bPath, body: '' })
  });
  assert.equal(hkGetB.status, 200);
  const fetchedB = await hkGetB.json();
  const decipher = crypto.createDecipheriv('aes-256-gcm', Buffer.from(bKeyHex, 'hex'), Buffer.from(fetchedB.iv, 'hex'));
  decipher.setAuthTag(Buffer.from(fetchedB.tag, 'hex'));
  const plainB = JSON.parse(Buffer.concat([decipher.update(Buffer.from(fetchedB.ciphertext, 'hex')), decipher.final()]).toString('utf8'));
  assert.equal(plainB.ghcrUser, 'QiMuSiiii');
  assert.equal(plainB.cfTunnelToken, 'eyJhIjoiY2Z0dW5uZWx0b2tlbiJ9');
  // HK DELETE burns drop; subsequent GET returns 404
  const hkDelB = await fetch(`${preview.url}${bPath}`, {
    method: 'DELETE',
    headers: signRenderRequest({ secret: SHARED_SECRET, method: 'DELETE', path: bPath, body: '' })
  });
  assert.equal(hkDelB.status, 200);
  const afterDelB = await fetch(`${preview.url}${bPath}`, {
    headers: signRenderRequest({ secret: SHARED_SECRET, method: 'GET', path: bPath, body: '' })
  });
  assert.equal(afterDelB.status, 404);

  // 5. Stop HK renderer -> verify ZERO Browser Rendering fallback (clean error message)
  await svc.close();
  const downReply = await sendPartner('b50 xvx', 'm-b50-down');
  const downText = (downReply.reply || []).find(x => x.type === 'text')?.text || '';
  assert.match(downText, /长图生成失败/);

  // 6. Phase 4 permanent regression guard: zero Cloudflare Browser Rendering / @cloudflare/puppeteer references
  const [workerCode, wranglerTpl, pkgRaw] = await Promise.all([
    fsp.readFile('worker/index.js', 'utf8'),
    fsp.readFile('deploy/cloudflare/wrangler.jsonc', 'utf8'),
    fsp.readFile('package.json', 'utf8')
  ]);
  assert.ok(!workerCode.includes('@cloudflare/puppeteer'), 'worker/index.js must not import @cloudflare/puppeteer');
  assert.ok(!workerCode.includes('env.BROWSER') && !workerCode.includes('env?.BROWSER'), 'worker/index.js must not reference env.BROWSER');
  assert.ok(!workerCode.includes('qq199WithBrowserSession') && !workerCode.includes('qq199BrowserStats'), 'worker/index.js must not keep retired Browser Rendering helpers');
  assert.ok(!workerCode.includes('isRemoteRenderTrafficEnabled'), 'worker/index.js must not keep retired RENDER_TRAFFIC_ENABLED gate');
  assert.ok(!wranglerTpl.includes('"BROWSER"'), 'wrangler.jsonc must not declare BROWSER binding');
  assert.ok(!pkgRaw.includes('@cloudflare/puppeteer'), 'package.json must not depend on @cloudflare/puppeteer');

  console.log('PASS render-worker-e2e:', JSON.stringify({
    diagEngine: diagProbe.engine,
    helpJpegBytes: helpJpeg.byteLength,
    b50JpegBytes: b50Jpeg.byteLength,
    schemeASyncedRev: syncRes.status.currentRev,
    schemeAPreviousRev: syncRes.status.previousRev,
    manifestPublished: signedManifest.releaseId
  }));
} finally {
  await svc.close().catch(() => {});
  await preview.close();
  await fsp.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
}
