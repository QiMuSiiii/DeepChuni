import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import worker from '../worker/index.js';
import { localDB } from '../scripts/local-db.mjs';

const DB = localDB(':memory:');
const env = {
  DB,
  DATA_KEY: '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
  PASSWORD_PEPPER: 'test-pepper-v189',
  PUBLIC_ORIGIN: 'https://deepchuni.xyz',
  QQ_BOT_APP_ID: '1905976861',
  QQ_BOT_SECRET: 'test-secret-v189',
  BROWSER: {}
};

// 1. Unit tests: JP Fitted B50 fix + Dry/Water stats + Host-gated Multiplayer API
{
  const src = fs.readFileSync('worker/index.js', 'utf8')
    .replace(/\bexport\s+default\b/, 'const __d =')
    .replace(/\bexport\s+async\s+function\b/g, 'async function')
    .replace(/\bexport\s+function\b/g, 'function')
    .replace(/\bexport\s+class\b/g, 'class')
    .replace(/\bexport\s+(const|let)\b/g, '$1');
  const sb = vm.createContext({
    console, URL, URLSearchParams, Request, Response, Headers, TextEncoder, TextDecoder,
    Blob, FormData, AbortController, AbortSignal, crypto, fetch, setTimeout, clearTimeout,
    atob, btoa, structuredClone, CompressionStream, DecompressionStream
  });
  vm.runInContext(src + '\nglobalThis.__v189 = { isMultiplayerGamesEnabled189, fittedDeltaTier189, fittedB50QualityStats189, qq132Parse, qq132Command, qq132Identity };', sb);

  const { isMultiplayerGamesEnabled189, fittedDeltaTier189, fittedB50QualityStats189, qq132Parse, qq132Command, qq132Identity } = sb.__v189;

  // 1a. Multiplayer enabled on production & preview hosts (v191 formal site launch)
  assert.equal(isMultiplayerGamesEnabled189('deepchuni.xyz'), true, 'deepchuni.xyz enables multiplayer in v191');
  assert.equal(isMultiplayerGamesEnabled189('www.deepchuni.xyz'), true);
  assert.equal(isMultiplayerGamesEnabled189('deepchuni.qimusi.workers.dev'), true, 'workers.dev enables multiplayer');
  assert.equal(isMultiplayerGamesEnabled189('127.0.0.1'), true);

  // 1b. Fitted constant quality 4-tier thresholds (±0.10 / ±0.05)
  assert.equal(fittedDeltaTier189(0.25), 'dry');
  assert.equal(fittedDeltaTier189(0.10), 'dry');
  assert.equal(fittedDeltaTier189(0.09), 'firm');
  assert.equal(fittedDeltaTier189(0.05), 'firm');
  assert.equal(fittedDeltaTier189(0.04), 'std');
  assert.equal(fittedDeltaTier189(0), 'std');
  assert.equal(fittedDeltaTier189(-0.04), 'std');
  assert.equal(fittedDeltaTier189(-0.05), 'soft');
  assert.equal(fittedDeltaTier189(-0.09), 'soft');
  assert.equal(fittedDeltaTier189(-0.10), 'water');
  assert.equal(fittedDeltaTier189(-0.23), 'water');

  const qStats = fittedB50QualityStats189(
    [
      { id: 1, level_index: 3, score: 1009000, constant: 15.25, origConstant: 15.0, fittedDelta: 0.25, rating: 17.40 },
      { id: 2, level_index: 3, score: 1009000, constant: 15.07, origConstant: 15.0, fittedDelta: 0.07, rating: 17.22 },
      { id: 3, level_index: 3, score: 1009000, constant: 15.02, origConstant: 15.0, fittedDelta: 0.02, rating: 17.17 },
      { id: 4, level_index: 3, score: 1009000, constant: 14.93, origConstant: 15.0, fittedDelta: -0.07, rating: 17.08 },
      { id: 5, level_index: 3, score: 1009000, constant: 14.77, origConstant: 15.0, fittedDelta: -0.23, rating: 16.92 }
    ],
    [
      { id: 1, level_index: 3, played: true, score: 1009000, constant: 15.0, version: 24000 },
      { id: 2, level_index: 3, played: true, score: 1009000, constant: 15.0, version: 24000 },
      { id: 3, level_index: 3, played: true, score: 1009000, constant: 15.0, version: 24000 },
      { id: 4, level_index: 3, played: true, score: 1009000, constant: 15.0, version: 24000 },
      { id: 5, level_index: 3, played: true, score: 1009000, constant: 15.0, version: 24000 }
    ],
    5,
    25000
  );
  assert.equal(qStats.total, 5);
  assert.equal(qStats.dry, 1);
  assert.equal(qStats.firm, 1);
  assert.equal(qStats.std, 1);
  assert.equal(qStats.soft, 1);
  assert.equal(qStats.water, 1);
  assert.equal(qStats.dryPct, 20);
  assert.equal(qStats.firmPct, 20);
  assert.equal(qStats.stdPct, 20);
  assert.equal(qStats.softPct, 20);
  assert.equal(qStats.waterPct, 20);
  assert.equal(qStats.dryPct + qStats.firmPct + qStats.stdPct + qStats.softPct + qStats.waterPct, 100);
  assert.ok(Number.isFinite(qStats.fitMean) && Number.isFinite(qStats.officialMixedMean), 'means stay finite');
  assert.ok(qStats.netDiff > 0 && qStats.netDiff < 0.02, 'netDiff vs official mixed B5: ' + qStats.netDiff);

  // 1c. JP player Fitted B50 auto-detection (merged CN+JP, mate suffix, and score-based JP detection!)
  const now = Date.now();
  await DB.prepare('INSERT INTO users(id,username,display_name,password_hash,password_salt,created_at,active_source_id,preferences_json) VALUES(?,?,?,?,?,?,?,?)')
    .bind('u-mix189', 'u_mix189', 'MixJP', 'h', 's', now, 's-cn189', JSON.stringify({ qqBotSource: { mode: 'best', sourceId: 's-cn189', sourceIds: ['s-cn189', 's-jp189'] } })).run();
  await DB.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,synced_at) VALUES(?,?, 'lxns','oauth',?,'{}',?,?)")
    .bind('s-cn189', 'u-mix189', '1890001', JSON.stringify({ player: { name: 'MixJP', rating: 17.10 }, scores: [{ id: 103, level_index: 3, score: 1009000 }] }), now).run();
  await DB.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,synced_at) VALUES(?,?, 'json','json',?,'{}',?,?)")
    .bind('s-jp189', 'u-mix189', 's-jp189', JSON.stringify({ jsonCatalog: 'jp', meta: { jsonCatalog: 'jp' }, player: { name: 'MixJP', rating: 17.40 }, scores: [{ id: 2999, level_index: 4, score: 1009500 }] }), now - 1000).run();
  const qMix = await qq132Identity({ group: true, recipient: 'G189', sender: 'MIX189' });
  await DB.prepare('INSERT INTO qq_bot_links132(qq_id,user_id,linked_at) VALUES(?,?,?)').bind(qMix, 'u-mix189', now).run();

  const mixFit = await qq132Command(env, { group: true, recipient: 'G189', sender: 'MIX189' }, qq132Parse('拟合b50'));
  assert.equal(mixFit.spec.region, 'jp_all', 'Merged CN+JP player auto-uses JP+deleted catalog for 拟合b50!');
  assert.equal(mixFit.spec.version, 25500);
  assert.ok(mixFit.spec.command.includes('拟合混合') && mixFit.spec.command.includes('b50'));

  // Pure CN player explicitly typing "拟合b50 mate" -> JP MATE (+deleted in v206)!
  await DB.prepare('INSERT INTO users(id,username,display_name,password_hash,password_salt,created_at,active_source_id) VALUES(?,?,?,?,?,?,?)')
    .bind('u-cn189', 'u_cn189', 'CNUser', 'h', 's', now, 's-onlycn').run();
  await DB.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,synced_at) VALUES(?,?, 'lxns','oauth',?,'{}',?,?)")
    .bind('s-onlycn', 'u-cn189', '1890002', JSON.stringify({ player: { name: 'CNUser', rating: 17.0 }, scores: [{ id: 103, level_index: 3, score: 1009000 }] }), now).run();
  const qCn = await qq132Identity({ group: true, recipient: 'G189', sender: 'CN189' });
  await DB.prepare('INSERT INTO qq_bot_links132(qq_id,user_id,linked_at) VALUES(?,?,?)').bind(qCn, 'u-cn189', now).run();
  const cnMate = await qq132Command(env, { group: true, recipient: 'G189', sender: 'CN189' }, qq132Parse('拟合b50 mate'));
  assert.equal(cnMate.spec.region, 'jp_all', '拟合b50 mate resolves JP+deleted region');
  assert.equal(cnMate.spec.version, 25000);
  assert.equal(cnMate.spec.command, '拟合混合 b50', 'mate is NOT leaked into song-version filter!');
}
console.log('PASS fitted-quality-stats: 干货/水分 thresholds and quality stats, Japanese fitted B50 detection.');
