// Dev-side PKCE OAuth2 client for Production-to-Dev Authorized One-Way Handoff.
// Runs ONLY inside deepchuni-dev. Writes ONLY to deepchuni-dev-db using DEV_DATA_KEY.

const DEFAULT_PROD_ORIGIN = 'https://deepchuni.xyz';
const HANDOFF_NONCE_COOKIE = 'dc_dev_handoff_nonce';
const encoder = new TextEncoder();

const hex = buf => Array.from(new Uint8Array(buf), b => b.toString(16).padStart(2, '0')).join('');
const randomHex = (len = 32) => hex(crypto.getRandomValues(new Uint8Array(len)));
const hexBytes = s => Uint8Array.from(String(s || '').match(/../g) || [], x => parseInt(x, 16));
const sha256Hex = async s => hex(await crypto.subtle.digest('SHA-256', encoder.encode(String(s || ''))));

function base64Url(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function timingSafeStrEq(a, b) {
  const sa = String(a || '');
  const sb = String(b || '');
  let diff = sa.length ^ sb.length;
  for (let i = 0; i < Math.max(sa.length, sb.length); i++) {
    diff |= (sa.charCodeAt(i) || 0) ^ (sb.charCodeAt(i) || 0);
  }
  return diff === 0;
}

async function sealDev(value, env) {
  if (!/^[a-f0-9]{64}$/i.test(env?.DATA_KEY || '')) throw new Error('DEV DATA_KEY not configured');
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await crypto.subtle.importKey('raw', hexBytes(env.DATA_KEY), 'AES-GCM', false, ['encrypt']);
  const enc = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, encoder.encode(JSON.stringify(value)));
  return hex(iv) + ':' + hex(enc);
}

async function unsealDev(raw, env) {
  const [iv, data] = String(raw || '').split(':');
  if (!iv || !data) throw new Error('Invalid sealed value');
  const key = await crypto.subtle.importKey('raw', hexBytes(env.DATA_KEY), 'AES-GCM', false, ['decrypt']);
  const dec = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: hexBytes(iv) }, key, hexBytes(data));
  return JSON.parse(new TextDecoder().decode(dec));
}

function readCookie(request, name) {
  const raw = request.headers.get('Cookie') || '';
  const prefix = name + '=';
  for (const part of raw.split(';')) {
    const t = part.trim();
    if (t.startsWith(prefix)) return t.slice(prefix.length);
  }
  return '';
}

function nonceCookie(val, maxAge, isHttps) {
  return `${HANDOFF_NONCE_COOKIE}=${val}; Path=/api/dev-handoff/callback; HttpOnly;${isHttps ? ' Secure;' : ''} SameSite=Lax; Max-Age=${maxAge}`;
}

function devSessionCookie(token, isHttps) {
  return `chuni_session=${token}; Path=/; HttpOnly;${isHttps ? ' Secure;' : ''} SameSite=Lax; Max-Age=2592000`;
}

function prodOrigin(env) {
  const custom = String(env?.PROD_MIRROR_ORIGIN || '').trim().replace(/\/$/, '');
  return custom || DEFAULT_PROD_ORIGIN;
}

async function currentDevUserId(request, env) {
  const token = readCookie(request, 'chuni_session');
  if (!/^[a-f0-9]{64}$/.test(token) || !env?.DB) return null;
  const row = await env.DB.prepare('SELECT user_id FROM sessions WHERE token_hash=? AND expires_at>?')
    .bind(await sha256Hex(token), Date.now()).first().catch(() => null);
  return row?.user_id || null;
}

function redirectError(origin, msg, isHttps) {
  const target = `${origin}/?authError=${encodeURIComponent(msg)}#profile`;
  return new Response(null, {
    status: 303,
    headers: {
      Location: target,
      'Set-Cookie': nonceCookie('', 0, isHttps),
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex, nofollow'
    }
  });
}

async function pickAvailableUsername(desired, env) {
  const base = String(desired || 'player').toLowerCase().replace(/[^a-z0-9_]/g, '_').replace(/^_+|_+$/g, '').slice(0, 18) || 'player';
  const padded = base.length >= 3 ? base : (base + '_dev').slice(0, 18);
  const exists = await env.DB.prepare('SELECT 1 FROM users WHERE username=?').bind(padded).first();
  if (!exists) return padded;
  for (let i = 0; i < 6; i++) {
    const cand = (padded.slice(0, 17) + '_' + randomHex(3)).slice(0, 24);
    const taken = await env.DB.prepare('SELECT 1 FROM users WHERE username=?').bind(cand).first();
    if (!taken) return cand;
  }
  return 'dev_' + randomHex(6);
}

async function upsertMirroredAccount(snapshot, existingDevUserId, env) {
  const now = Date.now();
  const subject = String(snapshot.prodSubject || '').trim();
  if (!/^[a-f0-9]{64}$/.test(subject)) throw new Error('Invalid prodSubject');

  const displayName = String(snapshot.user?.displayName || snapshot.user?.username || '玩家').trim().slice(0, 32) || '玩家';
  const incomingPrefs = snapshot.user?.preferences && typeof snapshot.user.preferences === 'object'
    ? snapshot.user.preferences
    : {};

  // 1. Resolve target local dev user
  let devUserId = null;
  const existingIdentity = await env.DB.prepare(
    "SELECT user_id FROM identities WHERE provider='prod_deepchuni' AND subject=?"
  ).bind(subject).first();

  if (existingIdentity?.user_id) {
    devUserId = existingIdentity.user_id;
    const curUser = await env.DB.prepare('SELECT preferences_json FROM users WHERE id=?').bind(devUserId).first();
    let mergedPrefs = { ...incomingPrefs };
    try {
      const curPrefs = JSON.parse(curUser?.preferences_json || '{}') || {};
      // Preserve local dev leaderboard/UI preferences if already set on dev
      mergedPrefs = { ...incomingPrefs, ...curPrefs, syncWriteLxns: false };
    } catch {}
    await env.DB.prepare('UPDATE users SET display_name=?, preferences_json=? WHERE id=?')
      .bind(displayName, JSON.stringify(mergedPrefs), devUserId).run();
  } else {
    let canAttachExisting = false;
    if (existingDevUserId) {
      const otherLink = await env.DB.prepare(
        "SELECT 1 FROM identities WHERE user_id=? AND provider='prod_deepchuni'"
      ).bind(existingDevUserId).first();
      if (!otherLink) canAttachExisting = true;
    }

    if (canAttachExisting) {
      devUserId = existingDevUserId;
      await env.DB.prepare('UPDATE users SET display_name=? WHERE id=?').bind(displayName, devUserId).run();
    } else {
      devUserId = crypto.randomUUID();
      const username = await pickAvailableUsername(snapshot.user?.username, env);
      // Never share production passwords: store an unguessable random hash and disable password login by default.
      const dummyHash = randomHex(32);
      const dummySalt = randomHex(32);
      const cleanPrefs = { ...incomingPrefs, syncWriteLxns: false };
      await env.DB.prepare(
        'INSERT INTO users(id,username,display_name,password_hash,password_salt,password_login_enabled,preferences_json,created_at) VALUES(?,?,?,?,?,0,?,?)'
      ).bind(devUserId, username, displayName, dummyHash, dummySalt, JSON.stringify(cleanPrefs), now).run();
    }

    await env.DB.prepare(
      "INSERT INTO identities(provider,subject,user_id,created_at) VALUES('prod_deepchuni',?,?,?) ON CONFLICT(user_id,provider) DO UPDATE SET subject=excluded.subject,created_at=excluded.created_at"
    ).bind(subject, devUserId, now).run();
  }

  // 2. Import read-only score snapshots (zero upstream credentials!)
  const importedSourceIds = [];
  const rawSources = Array.isArray(snapshot.sources) ? snapshot.sources.slice(0, 4) : [];
  for (let i = 0; i < rawSources.length; i++) {
    const src = rawSources[i];
    if (!src?.payload || typeof src.payload !== 'object') continue;
    const provider = ['lxns', 'fish', 'direct', 'rinnet', 'shironet', 'json', 'csv'].includes(src.originalProvider)
      ? src.originalProvider
      : 'lxns';
    const friendCode = String(src.friendCode || `prod-${i}`).slice(0, 64) || `prod-${i}`;
    const payload = {
      ...src.payload,
      meta: {
        ...(src.payload.meta || {}),
        devSnapshot: true,
        devMirroredAt: new Date(now).toISOString()
      }
    };
    const prefs = src.preferences && typeof src.preferences === 'object' ? src.preferences : {};
    const summaryMetaStr = src.summaryMeta ? JSON.stringify(src.summaryMeta) : null;
    const sourceTag = ['cn_arcade', 'hand', 'other'].includes(src.sourceTag) ? src.sourceTag : 'cn_arcade';
    const syncedAt = Number(src.syncedAt) || now;
    const sealedNoCreds = await sealDev({ mode: 'prod-snapshot', mirroredAt: now }, env);
    const candidateId = crypto.randomUUID();

    await env.DB.prepare(
      `INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,summary_meta,preferences,source_tag,sample_eligible,sample_opted_out,synced_at,bound_at)
       VALUES(?,?,?,'prod-snapshot',?,?,?,?,?,?,1,?,?,?)
       ON CONFLICT(user_id,provider,friend_code) DO UPDATE SET
         mode='prod-snapshot',
         credentials=excluded.credentials,
         payload=excluded.payload,
         summary_meta=excluded.summary_meta,
         preferences=excluded.preferences,
         source_tag=excluded.source_tag,
         sample_opted_out=excluded.sample_opted_out,
         synced_at=excluded.synced_at`
    ).bind(
      candidateId, devUserId, provider, friendCode, sealedNoCreds,
      JSON.stringify(payload), summaryMetaStr, JSON.stringify(prefs),
      sourceTag, src.sampleOptedOut ? 1 : 0, syncedAt, now
    ).run();

    const row = await env.DB.prepare(
      'SELECT id FROM sources WHERE user_id=? AND provider=? AND friend_code=?'
    ).bind(devUserId, provider, friendCode).first();
    if (!row?.id) continue;
    importedSourceIds.push(row.id);

    // Populate source_health & single-song leaderboard_charts107 for dev leaderboard parity
    const batchOps = [
      env.DB.prepare(
        "INSERT INTO source_health(source_id,status,attempted_at,succeeded_at) VALUES(?,'ready',?,?) ON CONFLICT(source_id) DO UPDATE SET status='ready',attempted_at=excluded.attempted_at,succeeded_at=excluded.succeeded_at,error_code=NULL,error_message=NULL"
      ).bind(row.id, now, now)
    ];

    const scores = Array.isArray(payload.scores) ? payload.scores : [];
    if (scores.length) {
      batchOps.push(env.DB.prepare('DELETE FROM leaderboard_charts107 WHERE source_id=?').bind(row.id));
      for (const sc of scores) {
        const sid = Number(sc?.id);
        const diff = Number(sc?.level_index);
        const scoreVal = Number(sc?.score);
        if (!Number.isInteger(sid) || sid < 0 || !Number.isInteger(diff) || diff < 0 || diff > 4 || !Number.isInteger(scoreVal) || scoreVal < 0 || scoreVal > 1010000) continue;
        const lamp = scoreVal === 1010000 ? 'alljusticecritical' : (['fullcombo', 'alljustice', 'alljusticecritical'].includes(sc.full_combo) ? sc.full_combo : '');
        batchOps.push(
          env.DB.prepare('INSERT OR REPLACE INTO leaderboard_charts107(source_id,song_id,difficulty,score,lamp) VALUES(?,?,?,?,?)')
            .bind(row.id, sid, diff, scoreVal, lamp)
        );
      }
      batchOps.push(
        env.DB.prepare('INSERT OR REPLACE INTO leaderboard_indexed107(source_id,synced_at) VALUES(?,?)')
          .bind(row.id, syncedAt)
      );
    }

    // Chunk batches to stay comfortably inside D1 batch statement limits
    for (let k = 0; k < batchOps.length; k += 80) {
      await env.DB.batch(batchOps.slice(k, k + 80)).catch(() => {});
    }

    if (Array.isArray(src.trophies) && src.trophies.length) {
      const tOps = [env.DB.prepare('DELETE FROM source_trophies109 WHERE source_id=?').bind(row.id)];
      for (const t of src.trophies.slice(0, 1500)) {
        if (!Number.isInteger(t?.id)) continue;
        tOps.push(
          env.DB.prepare('INSERT OR IGNORE INTO source_trophies109(source_id,trophy_id,acquired_at) VALUES(?,?,?)')
            .bind(row.id, t.id, Number(t.at) || now)
        );
      }
      for (let k = 0; k < tOps.length; k += 80) {
        await env.DB.batch(tOps.slice(k, k + 80)).catch(() => {});
      }
    }
  }

  const activeIdx = Number.isInteger(snapshot.activeSourceIndex) && importedSourceIds[snapshot.activeSourceIndex]
    ? snapshot.activeSourceIndex
    : 0;
  const activeSourceId = importedSourceIds[activeIdx] || null;
  if (activeSourceId) {
    await env.DB.prepare('UPDATE users SET active_source_id=? WHERE id=?').bind(activeSourceId, devUserId).run();
  }

  // 3. Import todos (non-destructive: only when local dev has no todos yet)
  if (Array.isArray(snapshot.todos) && snapshot.todos.length) {
    const existingTodos = await env.DB.prepare('SELECT COUNT(*) AS n FROM user_todos WHERE user_id=?').bind(devUserId).first().catch(() => ({ n: 0 }));
    if (!Number(existingTodos?.n)) {
      const todoOps = [];
      for (const td of snapshot.todos.slice(0, 200)) {
        if (!Number.isInteger(td?.song_id) || !Number.isInteger(td?.difficulty)) continue;
        todoOps.push(
          env.DB.prepare(
            'INSERT OR IGNORE INTO user_todos(id,user_id,song_id,difficulty,target_type,target_value,baseline_score,status,resolved_score,note,created_at,updated_at,resolved_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)'
          ).bind(
            crypto.randomUUID(), devUserId, td.song_id, td.difficulty,
            String(td.target_type || 'score'), Number(td.target_value) || 1007500,
            td.baseline_score ?? null, td.status === 'done' ? 'done' : 'pending',
            td.resolved_score ?? null, String(td.note || '').slice(0, 120),
            Number(td.created_at) || now, Number(td.updated_at) || now, td.resolved_at ?? null
          )
        );
      }
      for (let k = 0; k < todoOps.length; k += 60) {
        await env.DB.batch(todoOps.slice(k, k + 60)).catch(() => {});
      }
    }
  }

  // 4. Import showcase settings (non-destructive, avoid handle collisions on dev)
  if (snapshot.showcase && typeof snapshot.showcase === 'object') {
    const existingSc = await env.DB.prepare('SELECT 1 FROM user_showcase199 WHERE user_id=?').bind(devUserId).first().catch(() => null);
    if (!existingSc) {
      let handle = String(snapshot.showcase.handle || '').trim().toLowerCase() || null;
      if (handle) {
        const clash = await env.DB.prepare('SELECT 1 FROM user_showcase199 WHERE handle=?').bind(handle).first().catch(() => null);
        if (clash) handle = null;
      }
      await env.DB.prepare(
        'INSERT OR IGNORE INTO user_showcase199(user_id,handle,showcase_enabled,rival_enabled,bio,pinned_json,updated_at) VALUES(?,?,?,?,?,?,?)'
      ).bind(
        devUserId,
        handle,
        handle && snapshot.showcase.showcaseEnabled ? 1 : 0,
        snapshot.showcase.rivalEnabled ? 1 : 0,
        String(snapshot.showcase.bio || '').slice(0, 120),
        JSON.stringify(Array.isArray(snapshot.showcase.pinnedCharts) ? snapshot.showcase.pinnedCharts : []),
        now
      ).run().catch(() => {});
    }
  }

  // Invalidate dev local leaderboard cache so the newly mirrored player shows up immediately
  await env.DB.prepare("DELETE FROM leaderboard_snapshots108 WHERE cache_key NOT LIKE 'maint:%'").run().catch(() => {});

  // 5. Issue independent dev-only session token
  const sessionToken = randomHex(32);
  await env.DB.prepare('INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,?)')
    .bind(await sha256Hex(sessionToken), devUserId, now + 2_592_000_000).run();

  return { devUserId, activeSourceId, sessionToken };
}

export async function handleDevHandoffClient(request, env, url) {
  const path = url.pathname;
  const method = request.method;
  const selfOrigin = url.origin;
  const isHttps = url.protocol === 'https:';

  if (path === '/api/dev-handoff/start') {
    if (method !== 'POST') return Response.json({ error: '请通过页面按钮发起授权' }, { status: 405 });
    const reqOrigin = request.headers.get('Origin');
    if (reqOrigin !== selfOrigin || request.headers.get('Sec-Fetch-Site') === 'cross-site') {
      return Response.json({ error: '请在本站页面发起授权' }, { status: 403 });
    }
    if (!env?.DB || !env?.DATA_KEY) {
      return Response.json({ error: '测试站数据库或加密配置未就绪' }, { status: 503 });
    }

    const state = randomHex(24);
    const nonce = randomHex(16);
    const codeVerifier = base64Url(crypto.getRandomValues(new Uint8Array(32)));
    const codeChallenge = base64Url(new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(codeVerifier))));
    const devUserId = await currentDevUserId(request, env);
    const now = Date.now();

    const sealed = await sealDev({ provider: 'prod_deepchuni', nonce, codeVerifier }, env);
    await env.DB.prepare(
      'INSERT INTO external_auth_states(state_hash,user_id,verifier,expires_at) VALUES(?,?,?,?)'
    ).bind(await sha256Hex(state), devUserId, sealed, now + 600_000).run();
    await env.DB.prepare('DELETE FROM external_auth_states WHERE expires_at < ?').bind(now - 60_000).run().catch(() => {});

    const authorizeUrl = new URL('/dev-authorize', prodOrigin(env));
    authorizeUrl.searchParams.set('state', state);
    authorizeUrl.searchParams.set('code_challenge', codeChallenge);
    authorizeUrl.searchParams.set('code_challenge_method', 'S256');

    return new Response(null, {
      status: 303,
      headers: {
        Location: authorizeUrl.href,
        'Set-Cookie': nonceCookie(nonce, 600, isHttps),
        'Cache-Control': 'no-store',
        'Referrer-Policy': 'no-referrer',
        'X-Robots-Tag': 'noindex, nofollow'
      }
    });
  }

  if (path === '/api/dev-handoff/callback' && method === 'GET') {
    const code = String(url.searchParams.get('code') || '').trim();
    const state = String(url.searchParams.get('state') || '').trim();
    const cookieNonce = readCookie(request, HANDOFF_NONCE_COOKIE);

    if (!/^[a-f0-9]{64}$/.test(code) || !/^[A-Za-z0-9_-]{16,128}$/.test(state) || !/^[a-f0-9]{32}$/.test(cookieNonce)) {
      return redirectError(selfOrigin, '正式站授权参数无效或已过期，请重新发起登录', isHttps);
    }

    const row = await env.DB.prepare(
      'DELETE FROM external_auth_states WHERE state_hash=? AND expires_at>? RETURNING user_id, verifier'
    ).bind(await sha256Hex(state), Date.now()).first();

    if (!row?.verifier) {
      return redirectError(selfOrigin, '授权会话已过期或已被使用，请重新点击登录', isHttps);
    }

    let stateObj;
    try { stateObj = await unsealDev(row.verifier, env); } catch {
      return redirectError(selfOrigin, '授权状态校验失败，请重试', isHttps);
    }
    if (stateObj?.provider !== 'prod_deepchuni' || !timingSafeStrEq(stateObj.nonce, cookieNonce) || !stateObj.codeVerifier) {
      return redirectError(selfOrigin, '跨站防伪校验未通过，请重新发起授权', isHttps);
    }

    let snapshot;
    try {
      const exchangeRes = await fetch(prodOrigin(env) + '/api/dev-handoff/exchange', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          'X-DeepChuni-Dev-Mirror': '1'
        },
        body: JSON.stringify({ code, code_verifier: stateObj.codeVerifier }),
        redirect: 'error',
        signal: AbortSignal.timeout(10_000)
      });
      snapshot = await exchangeRes.json().catch(() => null);
      if (!exchangeRes.ok || !snapshot?.ok) {
        return redirectError(selfOrigin, snapshot?.error || '正式站快照交换失败，请稍后重试', isHttps);
      }
    } catch {
      return redirectError(selfOrigin, '暂时无法连接正式站完成授权交换，请稍后重试', isHttps);
    }

    try {
      const { activeSourceId, sessionToken } = await upsertMirroredAccount(snapshot, row.user_id, env);
      const dest = activeSourceId
        ? `${selfOrigin}/?linked=prod-snapshot&source=${encodeURIComponent(activeSourceId)}#profile`
        : `${selfOrigin}/?linked=prod-snapshot#profile`;
      const headers = new Headers({
        Location: dest,
        'Cache-Control': 'no-store',
        'Referrer-Policy': 'no-referrer',
        'X-Robots-Tag': 'noindex, nofollow'
      });
      headers.append('Set-Cookie', devSessionCookie(sessionToken, isHttps));
      headers.append('Set-Cookie', nonceCookie('', 0, isHttps));
      return new Response(null, { status: 303, headers });
    } catch (err) {
      return redirectError(selfOrigin, '测试站导入成绩快照失败：' + (err?.message || '请稍后重试'), isHttps);
    }
  }

  return null;
}
