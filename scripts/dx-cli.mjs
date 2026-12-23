import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { gunzipSync } from 'node:zlib';
import { DatabaseSync } from 'node:sqlite';
import { REPO_ROOT, buildIsolatedRuntime, createDxEnv } from './dx-runtime.mjs';

const DIFF_NAMES = ['BASIC', 'ADVANCED', 'EXPERT', 'MASTER', 'ULTIMA'];

function printHelp() {
  console.log(`DeepChuni Developer & Domain Inspector CLI (dx-cli)

Usage:
  node scripts/dx-cli.mjs song <query> [--limit 5]
      Search songs across CN (24500), JP MATE (25000), JP Deleted (282), aliases,
      pinyin, and charter/artist aliases; prints constants across 11 versions,
      notes breakdown, jacket WebP status, and ChuniSupport stats.

  node scripts/dx-cli.mjs calc <constant> <score> [--lamp fc|aj|ajc] [--notes N] [--version 24500]
      Compute exact DeepChuni single-chart Rating (0.01 floor + raw + PL 15500),
      quantized OP (0.005 step + max OP + OP% + gap), score-to-reach table,
      and note tolerance budgets (if --notes is provided).

  node scripts/dx-cli.mjs qq <command...> [--c2c] [--prebuilt]
      Simulate a real Ed25519-signed Tencent QQ Bot webhook request locally and
      print the exact bot reply produced by DeepChuni.

  node scripts/dx-cli.mjs avatar <query> [--limit 8]
      Search 1,640 official/DeepChuni avatars and check headshot source + v139 story link.

  node scripts/dx-cli.mjs db [--file .openai/preview.sqlite] [--sql "SELECT ..."]
      Inspect local SQLite database table counts, migrations, leaderboard cache,
      or run a read-only SQL query (PRAGMA query_only=ON).`);
}

async function loadDomainVm() {
  const appSrc = await fs.readFile(path.join(REPO_ROOT, 'src/app.js'), 'utf8');
  const mathSlice = appSrc.slice(appSrc.indexOf('function opFixed('), appSrc.indexOf('const CLASS_EMBLEM_NAMES120='));
  const releasesJson = JSON.stringify(JSON.parse(await fs.readFile(path.join(REPO_ROOT, 'src/releases.json'), 'utf8')));
  const domainSrc = (await fs.readFile(path.join(REPO_ROOT, 'src/domain.js'), 'utf8')).replace('/*@releases.json*/{releases:[]}', releasesJson);
  const scoreDomainSrc = await fs.readFile(path.join(REPO_ROOT, 'src/score-domain.js'), 'utf8');
  const insightsDomainSrc = await fs.readFile(path.join(REPO_ROOT, 'src/insights-domain.js'), 'utf8');
  const tools67Src = await fs.readFile(path.join(REPO_ROOT, 'src/tools67.js'), 'utf8');
  const creatorSrc = await fs.readFile(path.join(REPO_ROOT, 'src/creator-search103.js'), 'utf8');
  const ctx = vm.createContext({
    Math, Number, String, Boolean, Array, Object, Map, Set, WeakMap, RegExp, Intl, JSON, console,
    constantVersion: 24500,
    libraryRegion: 'cn',
    esc: (s) => String(s ?? ''),
  });
  vm.runInContext(
    `${scoreDomainSrc}\n${mathSlice}\n${domainSrc}\n${insightsDomainSrc}\n${tools67Src}\n${creatorSrc}`,
    ctx,
    { filename: 'dx-domain-vm' }
  );
  return ctx;
}

export async function simulateQqBotWebhook(commandText, options = {}) {
  const { direct = false, usePrebuilt = false, env: providedEnv = null, runtime: providedRuntime = null } = options;
  const runtime = providedRuntime || await buildIsolatedRuntime({ usePrebuilt });
  const env = providedEnv || createDxEnv();
  const secret = env.QQ_BOT_SECRET;
  const appId = String(env.QQ_BOT_APP_ID);

  // Derive exact Ed25519 key pair matching qq132Keys() in src/qqbot132.js
  const enc = new TextEncoder();
  const secretBytes = enc.encode(secret);
  const prefix = Uint8Array.from('302e020100300506032b657004220420'.match(/../g), (b) => parseInt(b, 16));
  const pkcs8 = new Uint8Array(prefix.length + 32);
  pkcs8.set(prefix);
  for (let i = 0; i < 32; i++) pkcs8[prefix.length + i] = secretBytes[i % secretBytes.length];
  const privateKey = await crypto.subtle.importKey('pkcs8', pkcs8, 'Ed25519', false, ['sign']);

  const timestamp = String(Math.floor(Date.now() / 1000));
  const msgId = `DXMSG_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const envelope = direct
    ? {
        op: 0,
        t: 'C2C_MESSAGE_CREATE',
        d: { id: msgId, content: commandText, author: { user_openid: 'DX_LOCAL_USER_01' } },
      }
    : {
        op: 0,
        t: 'GROUP_AT_MESSAGE_CREATE',
        d: {
          id: msgId,
          content: `<@!${appId}> ${commandText}`,
          group_openid: 'DX_LOCAL_GROUP_01',
          author: { member_openid: 'DX_LOCAL_MEMBER_01' },
        },
      };

  const rawBody = JSON.stringify(envelope);
  const sigBuf = await crypto.subtle.sign('Ed25519', privateKey, enc.encode(timestamp + rawBody));
  const signature = Array.from(new Uint8Array(sigBuf), (b) => b.toString(16).padStart(2, '0')).join('');

  const capturedReplies = [];
  const origFetch = globalThis.fetch;
  const pendingTasks = [];

  globalThis.fetch = async (input, init) => {
    const url = typeof input === 'string' ? input : input?.url || String(input);
    if (url.includes('bots.qq.com/app/getAppAccessToken') || url.includes('api.bot.qq.com/app/getAppAccessToken')) {
      return Response.json({ access_token: 'dx_mock_qq_access_token', expires_in: 7200 });
    }
    if (url.includes('api.bot.qq.com/v2/') || url.includes('api.sgroup.qq.com/v2/')) {
      const payload = init?.body ? JSON.parse(String(init.body)) : {};
      capturedReplies.push({ url, payload });
      return Response.json({ id: 'dx_reply_' + capturedReplies.length, timestamp: Date.now() });
    }
    return origFetch(input, init);
  };

  try {
    const req = new Request('https://deepchuni.local/api/qq-bot/webhook', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Bot-Appid': appId,
        'X-Signature-Timestamp': timestamp,
        'X-Signature-Ed25519': signature,
      },
      body: rawBody,
    });
    const res = await runtime.entry.fetch(req, env, {
      waitUntil(p) {
        pendingTasks.push(Promise.resolve(p));
      },
    });
    await Promise.allSettled(pendingTasks);
    const ack = await res.json().catch(() => null);
    return {
      httpStatus: res.status,
      ack,
      replies: capturedReplies.map((r) => r.payload?.content || JSON.stringify(r.payload)),
      rawCalls: capturedReplies,
    };
  } finally {
    globalThis.fetch = origFetch;
  }
}

async function cmdSong(argv) {
  let limit = 5;
  const terms = [];
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--limit') limit = Math.max(1, Number(argv[++i]) || 5);
    else terms.push(argv[i]);
  }
  const qRaw = terms.join(' ').trim();
  if (!qRaw) {
    console.error('Usage: node scripts/dx-cli.mjs song <query>');
    process.exit(1);
  }
  const q = qRaw.normalize('NFKC').toLowerCase();

  const [cnCat, deletedJp, aliasesJson, pinyinJson, jacketThumbs, csMap, csSnapRaw, historiesRaw] = await Promise.all([
    fs.readFile(path.join(REPO_ROOT, 'src/catalog-24000.json'), 'utf8').then(JSON.parse),
    fs.readFile(path.join(REPO_ROOT, 'src/deleted-songs-jp.json'), 'utf8').then(JSON.parse),
    fs.readFile(path.join(REPO_ROOT, 'src/aliases.json'), 'utf8').then(JSON.parse),
    fs.readFile(path.join(REPO_ROOT, 'src/pinyin.json'), 'utf8').then(JSON.parse),
    fs.readFile(path.join(REPO_ROOT, 'src/jacket-thumbs90.json'), 'utf8').then(JSON.parse),
    fs.readFile(path.join(REPO_ROOT, 'src/chunisupport-map.json'), 'utf8').then(JSON.parse),
    fs.readFile(path.join(REPO_ROOT, 'src/chunisupport-snapshot.json'), 'utf8').then(JSON.parse),
    fs.readFile(path.join(REPO_ROOT, 'src/history-snapshots.json'), 'utf8').then(JSON.parse),
  ]);

  const vmCtx = await loadDomainVm();
  const creatorCanonical = typeof vmCtx.canonicalCreatorAliasGroups103 === 'function'
    ? vmCtx.canonicalCreatorAliasGroups103(qRaw)
    : [];

  const histories = {};
  for (const [ver, entry] of Object.entries(historiesRaw)) {
    histories[ver] = JSON.parse(gunzipSync(Buffer.from(entry.gzip, 'base64')));
  }
  const jp25000 = histories['25000'] || cnCat;
  const csSnap = csSnapRaw?.gzip ? JSON.parse(gunzipSync(Buffer.from(csSnapRaw.gzip, 'base64'))) : { charts: {} };

  const cnById = new Map((cnCat.songs || []).map((s) => [Number(s.id), s]));
  const allSongs = new Map();
  for (const s of jp25000.songs || []) allSongs.set(Number(s.id), { ...s, inJp: true, inCn: cnById.has(Number(s.id)), deleted: false });
  for (const s of cnCat.songs || []) {
    if (!allSongs.has(Number(s.id))) allSongs.set(Number(s.id), { ...s, inJp: false, inCn: true, deleted: false });
  }
  for (const s of deletedJp.songs || []) {
    if (!allSongs.has(Number(s.id))) allSongs.set(Number(s.id), { ...s, inJp: false, inCn: false, deleted: true });
  }

  const aliasById = new Map();
  if (Array.isArray(aliasesJson?.aliases)) {
    for (const item of aliasesJson.aliases) {
      aliasById.set(Number(item.song_id ?? item.id), item.aliases || []);
    }
  } else {
    for (const [k, v] of Object.entries(aliasesJson || {})) {
      if (Array.isArray(v)) aliasById.set(Number(k), v);
    }
  }

  const scored = [];
  for (const [id, song] of allSongs) {
    const titleNorm = String(song.title || '').normalize('NFKC').toLowerCase();
    const artistNorm = String(song.artist || '').normalize('NFKC').toLowerCase();
    const aliases = aliasById.get(id) || [];
    const py = pinyinJson[id] || [];
    const designers = (song.difficulties || []).map((d) => String(d.note_designer || ''));

    let score = 0;
    if (String(id) === q) score = 1000;
    else if (titleNorm === q) score = 950;
    else if (aliases.some((a) => String(a).normalize('NFKC').toLowerCase() === q)) score = 900;
    else if (py.some((p) => String(p).toLowerCase() === q)) score = 860;
    else if (titleNorm.includes(q)) score = 750;
    else if (aliases.some((a) => String(a).normalize('NFKC').toLowerCase().includes(q))) score = 700;
    else if (py.some((p) => String(p).toLowerCase().includes(q))) score = 650;
    else if (artistNorm.includes(q) || designers.some((d) => d.normalize('NFKC').toLowerCase().includes(q))) score = 600;
    else if (typeof vmCtx.creatorSearchMatch103 === 'function') {
      const matchedCreator = (song.difficulties || []).some((d) =>
        vmCtx.creatorSearchMatch103({ artist: song.artist, note_designer: d.note_designer }, qRaw)
      );
      if (matchedCreator) score = 580;
    }
    if (score > 0) scored.push({ score, id, song, aliases });
  }

  scored.sort((a, b) => b.score - a.score || a.id - b.id);
  if (!scored.length) {
    console.log(`No songs matched "${qRaw}".`);
    return;
  }

  console.log(`Found ${scored.length} matching song(s) (showing top ${Math.min(limit, scored.length)}):\n`);
  const verOrder = ['15500', '20000', '20500', '21000', '21500', '22000', '22500', '23000', '24000', '24500', '25000'];

  for (const { id, song, aliases } of scored.slice(0, limit)) {
    const scopeFlags = [
      song.inCn ? 'CN(24500)' : null,
      song.inJp ? 'JP(25000)' : null,
      song.deleted ? `JP-DELETED(${song.releaseVersion || song.lastVersion || ''})` : null,
    ].filter(Boolean).join(' + ');
    const thumb = jacketThumbs?.files?.[String(id)];
    const csId = csMap?.byOfficialId?.[String(id)] || '—';

    console.log(`====================================================================`);
    console.log(`[#${id}] ${song.title}`);
    console.log(`Artist: ${song.artist} | Genre: ${song.genre} | BPM: ${song.bpm ?? '—'} | Version: ${song.version}`);
    console.log(`Availability: ${scopeFlags} | Jacket WebP: ${thumb ? 'YES' : 'NO'} | ChuniSupport ID: ${csId}`);
    if (aliases.length) console.log(`Aliases: ${aliases.slice(0, 12).join(', ')}`);

    for (const d of (song.difficulties || []).filter((x) => x.difficulty < 5)) {
      const diffIdx = d.difficulty;
      const cnDiff = cnById.get(id)?.difficulties?.find((x) => x.difficulty === diffIdx);
      const notes = d.notes || cnDiff?.notes;
      const noteStr = notes?.total
        ? `${notes.total} (T:${notes.tap} H:${notes.hold} S:${notes.slide} A:${notes.air} F:${notes.flick})`
        : 'unknown';

      const histConsts = [];
      for (const v of verOrder) {
        const hs = histories[v]?.songs?.find((x) => Number(x.id) === id);
        const hd = hs?.difficulties?.find((x) => x.difficulty === diffIdx);
        if (hd?.level_value != null) histConsts.push(`${v}:${hd.level_value.toFixed(1)}`);
      }
      const csChart = csSnap?.charts?.[`${id}:${diffIdx}`];
      const csAll = csChart?.bands?.ALL;
      const csSummary = csAll
        ? ` | ChuniSupport(ALL): n=${csAll.players}, avg=${Math.round(csAll.avg || 0).toLocaleString()}, med=${Math.round(csAll.median || 0).toLocaleString()}`
        : '';

      console.log(
        `  - [${DIFF_NAMES[diffIdx].padEnd(8)}] LV ${String(d.level).padEnd(3)} | Const: ${(d.level_value ?? cnDiff?.level_value)?.toFixed?.(1) ?? '—'} (CN: ${cnDiff?.level_value?.toFixed?.(1) ?? '—'}) | MaxOP: ${Number.isFinite(d.level_value) ? ((d.level_value + 3) * 5).toFixed(2) : '—'} | Notes: ${noteStr} | Charter: ${d.note_designer || cnDiff?.note_designer || '—'}${csSummary}`
      );
      if (histConsts.length) {
        console.log(`      History: ${histConsts.join(' -> ')}`);
      }
    }
  }
}

async function cmdCalc(argv) {
  const pos = [];
  let lamp = '';
  let notes = null;
  let version = 24500;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--lamp') lamp = String(argv[++i] || '').toLowerCase();
    else if (a === '--notes') notes = Number(argv[++i]);
    else if (a === '--version') version = Number(argv[++i]) || 24500;
    else pos.push(a);
  }
  const constant = Number(pos[0]);
  const score = Number(pos[1]);
  if (!Number.isFinite(constant) || !Number.isInteger(score) || score < 0 || score > 1010000) {
    console.error('Usage: node scripts/dx-cli.mjs calc <constant> <score 0..1010000> [--lamp fc|aj|ajc] [--notes N] [--version 24500]');
    process.exit(1);
  }
  const fcNorm =
    score === 1010000 || lamp === 'ajc' || lamp === 'alljusticecritical'
      ? 'alljusticecritical'
      : lamp === 'aj' || lamp === 'alljustice'
        ? 'alljustice'
        : lamp === 'fc' || lamp === 'fullcombo'
          ? 'fullcombo'
          : null;

  const ctx = await loadDomainVm();
  const rawRating = ctx.rating(constant, score, version);
  const floorRating = ctx.ratingFloor(rawRating);
  const plRating = ctx.rating(constant, score, 15500);
  const earnedOp = ctx.power(constant, score, fcNorm);
  const maxOp = (constant + 3) * 5;
  const opPct = maxOp > 0 ? (earnedOp / maxOp) * 100 : 0;

  console.log(`=== DeepChuni Calculation Breakdown ===`);
  console.log(`Input:          Constant = ${constant.toFixed(1)} | Score = ${score.toLocaleString()} | Lamp = ${fcNorm || 'none'} | Version = ${version}`);
  console.log(`Rating (Std):   ${floorRating?.toFixed(2)}  (0.01 truncated units=${ctx.ratingUnits(rawRating)}, unrounded=${rawRating?.toFixed(6)})`);
  console.log(`Rating (PL155): ${plRating?.toFixed(2)}  (PARADISE LOST 1,007,500 cap +2.00 curve)`);
  console.log(`Chart OP:       ${earnedOp?.toFixed(3)} / ${maxOp.toFixed(2)}  (${ctx.opFixed(opPct, 2)}% · remaining ${(maxOp - earnedOp).toFixed(3)} OP)`);

  console.log(`\nKey Threshold Scores for Constant ${constant.toFixed(1)}:`);
  for (const [label, targetScore, lmp] of [
    ['S    (c+0.00)', 975000, null],
    ['SS   (c+1.00)', 1000000, null],
    ['SS+  (c+1.50)', 1005000, null],
    ['SSS  (c+2.00)', 1007500, 'fullcombo'],
    ['SSS+ (c+2.15)', 1009000, 'alljustice'],
    ['AJC  (MAX OP)', 1010000, 'alljusticecritical'],
  ]) {
    const r = ctx.ratingFloor(ctx.rating(constant, targetScore, version));
    const o = ctx.power(constant, targetScore, lmp);
    console.log(`  ${label}: ${targetScore.toLocaleString()} -> Rating ${r.toFixed(2)} | OP ${o.toFixed(3)}${lmp ? ` (${lmp})` : ''}`);
  }

  if (Number.isSafeInteger(notes) && notes > 0 && typeof ctx.targetTolerance91 === 'function') {
    const tol = ctx.targetTolerance91(notes, score >= 975000 ? score : 1007500);
    if (tol?.available) {
      console.log(`\nNote Tolerance Table (Total Notes = ${notes.toLocaleString()}, single-judgement cap):`);
      for (const row of tol.targets) {
        console.log(
          `  ${row.label.padEnd(12)} (${row.target.toLocaleString()}): max赤J=${row.maxJustice}, maxAttack=${row.maxAttack}, maxMiss=${row.maxMiss}`
        );
      }
    }
  }
}

async function cmdAvatar(argv) {
  let limit = 8;
  const terms = [];
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--limit') limit = Math.max(1, Number(argv[++i]) || 8);
    else terms.push(argv[i]);
  }
  const q = terms.join(' ').trim().normalize('NFKC').toLowerCase();
  if (!q) {
    console.error('Usage: node scripts/dx-cli.mjs avatar <query>');
    process.exit(1);
  }
  const catalog = JSON.parse(await fs.readFile(path.join(REPO_ROOT, 'src/avatar-catalog.json'), 'utf8'));
  let storyMap = null;
  const storyPath = path.join(REPO_ROOT, 'src/chunithm-stories139.json');
  if (existsSync(storyPath)) {
    try {
      const raw = JSON.parse(await fs.readFile(storyPath, 'utf8'));
      const idx = raw?.index?.gzip ? JSON.parse(gunzipSync(Buffer.from(raw.index.gzip, 'base64'))) : raw?.index || null;
      if (idx?.characters) {
        storyMap = new Map(idx.characters.filter((c) => c.avatarId).map((c) => [c.avatarId, c]));
      }
    } catch {}
  }

  const hits = catalog.avatars.filter((a) => {
    return (
      String(a.id).toLowerCase().includes(q) ||
      String(a.gameId ?? '') === q ||
      String(a.name || '').normalize('NFKC').toLowerCase().includes(q) ||
      String(a.artist || '').normalize('NFKC').toLowerCase().includes(q) ||
      (a.aliases || []).some((al) => String(al).normalize('NFKC').toLowerCase().includes(q))
    );
  });

  console.log(`Matched ${hits.length} avatar(s) out of ${catalog.avatars.length} (showing ${Math.min(limit, hits.length)}):`);
  for (const a of hits.slice(0, limit)) {
    const headMode = Number.isInteger(a.gameId) && a.gameId > 0
      ? `LXNS Square Headshot (character/${a.gameId}.png)`
      : a.image?.includes('/illustration/')
        ? 'SEGA Thumbnail (/thumbnail/)'
        : 'Built-in Full-Body Head-Crop (avatarHeadCropRect138)';
    const st = storyMap?.get(a.id);
    console.log(`  - [${a.id}] ${a.name} | gameId=${a.gameId ?? '—'} | series=${a.seriesName} | headshot=${headMode}${st ? ` | story=${st.worldviewId}/${st.storyId || 'no-tl'}` : ''}`);
  }
}

async function cmdDb(argv) {
  let dbPath = path.join(REPO_ROOT, '.openai/preview.sqlite');
  let sql = null;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--file') dbPath = path.resolve(REPO_ROOT, argv[++i]);
    else if (argv[i] === '--sql') sql = argv[++i];
  }
  if (!existsSync(dbPath)) {
    console.log(`Database file does not exist yet: ${dbPath}`);
    return;
  }
  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA query_only = ON;');
  try {
    if (sql) {
      const rows = db.prepare(sql).all();
      console.log(JSON.stringify(rows, null, 2));
      return;
    }
    const tables = db
      .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name")
      .all()
      .map((r) => r.name);
    console.log(`SQLite Inspector (read-only): ${dbPath}`);
    for (const t of tables) {
      const c = db.prepare(`SELECT COUNT(*) AS n FROM "${t.replaceAll('"', '""')}"`).get()?.n ?? 0;
      console.log(`  - ${t.padEnd(28)} ${String(c).padStart(8)} row(s)`);
    }
  } finally {
    db.close();
  }
}

async function cmdQq(argv) {
  const direct = argv.includes('--c2c');
  const usePrebuilt = argv.includes('--prebuilt');
  const text = argv.filter((a) => a !== '--c2c' && a !== '--prebuilt').join(' ').trim() || '帮助';
  const res = await simulateQqBotWebhook(text, { direct, usePrebuilt });
  console.log(`[Webhook HTTP ${res.httpStatus}] ack=${JSON.stringify(res.ack)} | mode=${direct ? 'C2C' : 'GROUP_AT'}`);
  if (!res.replies.length) {
    console.log('(No outbound reply sent — command was ignored or unrecognized)');
  } else {
    for (let i = 0; i < res.replies.length; i++) {
      console.log(`--- QQ Bot Reply #${i + 1} ---\n${res.replies[i]}`);
    }
  }
}

// Only execute CLI dispatch when invoked directly
if (import.meta.url === new URL(`file:///${process.argv[1].replaceAll('\\', '/')}`).href || process.argv[1]?.endsWith('dx-cli.mjs')) {
  const [sub, ...rest] = process.argv.slice(2);
  if (!sub || sub === '--help' || sub === '-h' || sub === 'help') printHelp();
  else if (sub === 'song') await cmdSong(rest);
  else if (sub === 'calc') await cmdCalc(rest);
  else if (sub === 'avatar') await cmdAvatar(rest);
  else if (sub === 'db') await cmdDb(rest);
  else if (sub === 'qq') await cmdQq(rest);
  else {
    console.error(`Unknown subcommand: ${sub}`);
    printHelp();
    process.exit(1);
  }
}
