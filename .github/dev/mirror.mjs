// Dev-only read-through mirror & hybrid overlay for https://dev.deepchuni.xyz.
// Never forwards cookies, auth headers, or private credentials to production.
// Strictly uses Cloudflare Edge Cache + in-flight coalescing + bounded timeouts to minimize load.

export const PROD_POST_ID_OFFSET = 1_000_000_000;
const MIRROR_HEADER = 'X-DeepChuni-Dev-Mirror';
const DEFAULT_PROD_ORIGIN = 'https://deepchuni.xyz';
const FETCH_TIMEOUT_MS = 10_000;
const L1_MAX_ENTRIES = 48;

const inFlight = new Map();
const l1Cache = new Map();

function l1Get(key) {
  const entry = l1Cache.get(key);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    l1Cache.delete(key);
    return null;
  }
  return entry;
}

function l1Set(key, value, ttlSec) {
  if (l1Cache.size >= L1_MAX_ENTRIES) {
    l1Cache.delete(l1Cache.keys().next().value);
  }
  l1Cache.set(key, { ...value, expiresAt: Date.now() + Math.min(ttlSec, 300) * 1000 });
}

function prodOrigin(env) {
  const custom = String(env?.PROD_MIRROR_ORIGIN || '').trim().replace(/\/$/, '');
  return custom || DEFAULT_PROD_ORIGIN;
}

function mirrorHeaders(extra = {}) {
  return {
    'X-Robots-Tag': 'noindex, nofollow',
    ...extra
  };
}

function cacheKeyRequest(origin, pathAndQuery) {
  return new Request(new URL('/__dev-mirror-cache' + pathAndQuery, origin).href, { method: 'GET' });
}

async function fetchProdCached(pathAndQuery, ttlSec, env, ctx, { accept = 'application/json', binary = false } = {}) {
  const cacheTag = (binary ? 'bin:' : 'json:') + prodOrigin(env) + pathAndQuery;
  const l1Hit = l1Get(cacheTag);
  if (l1Hit) {
    if (binary) {
      return { ok: true, response: new Response(l1Hit.bodyBuf.slice(0), { status: 200, headers: l1Hit.headers }), cached: true };
    }
    return { ok: true, data: l1Hit.data, headers: l1Hit.headers, cached: true };
  }

  const edgeCache = globalThis.caches?.default || null;
  const selfOrigin = String(env?.PUBLIC_ORIGIN || 'https://dev.deepchuni.xyz').replace(/\/$/, '');
  const keyReq = edgeCache ? cacheKeyRequest(selfOrigin, pathAndQuery) : null;

  if (edgeCache && keyReq) {
    try {
      const hit = await edgeCache.match(keyReq);
      if (hit) {
        if (binary) return { ok: true, response: hit, cached: true };
        const data = await hit.json();
        l1Set(cacheTag, { data, headers: hit.headers }, ttlSec);
        return { ok: true, data, headers: hit.headers, cached: true };
      }
    } catch {}
  }

  const flightKey = cacheTag;
  if (inFlight.has(flightKey)) {
    const shared = await inFlight.get(flightKey);
    if (!shared?.ok) return shared;
    if (binary) return { ok: true, response: shared.response.clone(), cached: false };
    return { ok: true, data: shared.data, headers: shared.headers, cached: false };
  }

  const task = (async () => {
    const upstreamUrl = prodOrigin(env) + pathAndQuery;
    try {
      const res = await fetch(upstreamUrl, {
        method: 'GET',
        headers: {
          Accept: accept,
          [MIRROR_HEADER]: '1'
        },
        redirect: 'manual',
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS)
      });
      if (!res.ok) return { ok: false, status: res.status };

      const ct = res.headers.get('Content-Type') || (binary ? 'application/octet-stream' : 'application/json; charset=utf-8');
      const bodyBuf = await res.arrayBuffer();
      const cacheRes = new Response(bodyBuf, {
        status: 200,
        headers: {
          'Content-Type': ct,
          'Cache-Control': `public, max-age=${ttlSec}, s-maxage=${ttlSec}`,
          'X-DeepChuni-Mirror-Upstream': 'prod'
        }
      });

      if (edgeCache && keyReq) {
        const putJob = edgeCache.put(keyReq, cacheRes.clone()).catch(() => {});
        if (typeof ctx?.waitUntil === 'function') ctx.waitUntil(putJob);
        else await putJob;
      }

      if (binary) {
        if (bodyBuf.byteLength <= 256 * 1024) l1Set(cacheTag, { bodyBuf, headers: cacheRes.headers }, ttlSec);
        return { ok: true, response: cacheRes, cached: false };
      }
      const data = JSON.parse(new TextDecoder().decode(bodyBuf));
      l1Set(cacheTag, { data, headers: cacheRes.headers }, ttlSec);
      return { ok: true, data, headers: cacheRes.headers, cached: false };
    } catch {
      return { ok: false, status: 502 };
    } finally {
      inFlight.delete(flightKey);
    }
  })();

  inFlight.set(flightKey, task);
  const out = await task;
  if (out?.ok && binary) return { ok: true, response: out.response.clone(), cached: false };
  return out;
}

function normPlayerKey(row) {
  return String(row?.name || '').trim().toLowerCase();
}

function leaderboardMetricKey(row, type, sort) {
  if (type === 'song') return [Number(row?.score) || 0, 0, 0];
  if (type === 'character') return [Number(row?.characterLevel) || 0, 0, 0];
  if (type === 'rating') return [Number(row?.rating) || 0, Number(row?.op) || 0, 0];
  if (sort === 'pct') {
    const pct = Number(row?.rankOpPct ?? row?.opPct) || 0;
    return [pct, Number(row?.op) || 0, Number(row?.rating) || 0];
  }
  return [Number(row?.op) || 0, Number(row?.rating) || 0, 0];
}

function compareLbRows(a, b, type, sort) {
  const ka = leaderboardMetricKey(a, type, sort);
  const kb = leaderboardMetricKey(b, type, sort);
  for (let i = 0; i < ka.length; i++) {
    if (kb[i] !== ka[i]) return kb[i] - ka[i];
  }
  // Prefer local dev rows over prod mirror on exact ties
  const la = a._devLocal ? 1 : 0;
  const lb = b._devLocal ? 1 : 0;
  if (lb !== la) return lb - la;
  return String(a.name || '').localeCompare(String(b.name || ''));
}

function primaryRankValue(row, type, sort) {
  if (type === 'song') return Number(row?.score) || 0;
  if (type === 'character') return Number(row?.characterLevel) || 0;
  if (type === 'rating') return Math.round((Number(row?.rating) || 0) * 100);
  if (sort === 'pct') return Math.round((Number(row?.rankOpPct ?? row?.opPct) || 0) * 100);
  return Math.round((Number(row?.op) || 0) * 10000);
}

export function mergeLeaderboardPayloads(localData, prodData, type, sort) {
  const localRows = Array.isArray(localData?.rows) ? localData.rows : [];
  const prodRows = Array.isArray(prodData?.rows) ? prodData.rows : [];
  if (!prodRows.length) return localData;

  const localNames = new Set(localRows.map(normPlayerKey).filter(Boolean));
  const combined = [];

  for (const r of localRows) {
    combined.push({ ...r, _devLocal: true });
  }
  let skippedDupes = 0;
  for (const r of prodRows) {
    const key = normPlayerKey(r);
    // If the same non-anonymous player exists locally on dev (e.g., via prod account handoff),
    // prefer the local dev copy so profile/privacy/score edits on dev are immediately reflected.
    if (key && !key.includes('【匿名】') && localNames.has(key)) {
      skippedDupes++;
      continue;
    }
    combined.push({ ...r, isMe: false, _devLocal: false });
  }

  combined.sort((a, b) => compareLbRows(a, b, type, sort));

  const ranked = [];
  let rank = 0;
  let myMergedRow = null;
  let myMergedIndex = -1;

  for (let i = 0; i < combined.length; i++) {
    const cur = combined[i];
    const curVal = primaryRankValue(cur, type, sort);
    const prevVal = i > 0 ? primaryRankValue(combined[i - 1], type, sort) : null;
    const nextVal = i + 1 < combined.length ? primaryRankValue(combined[i + 1], type, sort) : null;
    const samePrev = i > 0 && curVal === prevVal;
    if (!samePrev) rank = i + 1;
    const tied = samePrev || (nextVal !== null && curVal === nextVal);
    const { _devLocal, ...clean } = cur;
    const finalRow = { ...clean, rank, tied };
    if (finalRow.isMe) {
      myMergedRow = finalRow;
      myMergedIndex = i;
    }
    if (i < 100) ranked.push(finalRow);
  }

  const localOnlyAdded = Math.max(0, localRows.length - skippedDupes);
  const totalEligible = Math.max(
    combined.length,
    (Number(prodData?.totalEligible) || prodRows.length) + localOnlyAdded
  );

  let myStatus = localData?.myStatus || null;
  if (myStatus?.status === 'ranked' && myMergedRow) {
    myStatus = {
      ...myStatus,
      rank: myMergedRow.rank,
      tied: myMergedRow.tied,
      inTop100: myMergedIndex >= 0 && myMergedIndex < 100,
      totalEligible,
      entry: myMergedRow
    };
  }

  return {
    ...prodData,
    ...localData,
    refreshedAt: prodData?.refreshedAt || localData?.refreshedAt || Date.now(),
    totalEligible,
    rows: ranked,
    myStatus,
    mirrorSource: 'prod+dev'
  };
}

function canonicalLeaderboardQuery(u) {
  const type = ['op', 'rating', 'song', 'character'].includes(u.searchParams.get('type'))
    ? u.searchParams.get('type')
    : 'op';
  const qs = new URLSearchParams({ type });
  let sort = 'op';
  if (type === 'op' && u.searchParams.get('sort') === 'pct') {
    sort = 'pct';
    qs.set('sort', 'pct');
  }
  if (type === 'song') {
    const rawSong = u.searchParams.get('songId');
    if (rawSong && /^\d{1,6}$/.test(rawSong)) qs.set('songId', rawSong);
    const rawDiff = u.searchParams.get('difficulty');
    if (rawDiff && /^[0-4]$/.test(rawDiff)) qs.set('difficulty', rawDiff);
  }
  return { type, sort, qs: qs.toString() };
}

function canonicalCommunityQuery(u) {
  const qs = new URLSearchParams();
  const ver = u.searchParams.get('version');
  if (ver && /^\d{1,5}$/.test(ver)) qs.set('version', ver);
  const rMin = u.searchParams.get('ratingMin');
  const rMax = u.searchParams.get('ratingMax');
  if (rMin !== null && rMax !== null && /^\d{1,2}(?:\.\d{1,2})?$/.test(rMin) && /^\d{1,2}(?:\.\d{1,2})?$/.test(rMax)) {
    qs.set('ratingMin', rMin);
    qs.set('ratingMax', rMax);
  }
  const band = u.searchParams.get('band');
  if (band && /^\d{1,2}(?:\.\d)?$/.test(band)) qs.set('band', band);
  if (u.searchParams.get('format') === 'compact') qs.set('format', 'compact');
  return qs.toString();
}

function canonicalChunisupportQuery(u) {
  const band = u.searchParams.get('band');
  if (band && (band.toLowerCase() === 'all' || /^1[5-7]\.\d$/.test(band))) {
    return 'band=' + encodeURIComponent(band);
  }
  const songId = u.searchParams.get('songId');
  const diff = u.searchParams.get('difficulty');
  if (songId && /^\d{1,6}$/.test(songId) && diff && /^[0-4]$/.test(diff)) {
    return `songId=${encodeURIComponent(songId)}&difficulty=${encodeURIComponent(diff)}`;
  }
  return null;
}

function rewriteMirroredPost(post) {
  if (!post || typeof post !== 'object') return post;
  return {
    ...post,
    id: Number(post.id) + PROD_POST_ID_OFFSET,
    liked: false,
    canDelete: false,
    readOnlyMirror: true
  };
}

export async function handleDevMirror(request, env, ctx, url, workerFetch) {
  // Prevent recursive mirroring if ever routed back
  if (request.headers.get(MIRROR_HEADER) === '1') return null;

  const path = url.pathname;
  const method = request.method;

  // 1. Virtual-ID social protection & read-through for mirrored production posts
  const fbIdMatch = path.match(/^\/api\/feedbacks\/([1-9]\d{0,12})(?:\/(like|comments)(?:\/([1-9]\d{0,12}|anonymous))?)?$/);
  if (fbIdMatch) {
    const numId = Number(fbIdMatch[1]);
    if (numId > PROD_POST_ID_OFFSET) {
      const prodId = numId - PROD_POST_ID_OFFSET;
      const sub = fbIdMatch[2] || '';
      if (method === 'GET' && !sub) {
        const target = url.searchParams.get('target');
        const q = target && /^\d{1,12}$/.test(target) ? `?target=${target}` : '';
        const res = await fetchProdCached(`/api/feedbacks/${prodId}${q}`, 300, env, ctx);
        if (!res.ok) return Response.json({ error: '正式站镜像帖子暂不可用' }, { status: 404, headers: mirrorHeaders() });
        const payload = {
          ...res.data,
          feedback: rewriteMirroredPost(res.data?.feedback),
          canInteract: false,
          readOnlyMirror: true
        };
        return Response.json(payload, { status: 200, headers: mirrorHeaders({ 'X-DeepChuni-Mirror': 'prod-readonly' }) });
      }
      if (method === 'GET' && sub === 'comments' && !fbIdMatch[3]) {
        const page = Math.max(1, Math.min(50, Number(url.searchParams.get('page')) || 1));
        const res = await fetchProdCached(`/api/feedbacks/${prodId}/comments?page=${page}`, 300, env, ctx);
        if (!res.ok) return Response.json({ comments: [], page, pages: 1, total: 0, canInteract: false }, { status: 200, headers: mirrorHeaders() });
        const comments = (res.data?.comments || []).map(c => ({ ...c, canDelete: false, liked: false, readOnlyMirror: true }));
        return Response.json({ ...res.data, comments, canInteract: false, readOnlyMirror: true }, { status: 200, headers: mirrorHeaders({ 'X-DeepChuni-Mirror': 'prod-readonly' }) });
      }
      return Response.json(
        { error: '该帖子来自正式站只读镜像，不可修改；请在测试站新建心愿或回复测试站本地帖子进行交互测试' },
        { status: 403, headers: mirrorHeaders() }
      );
    }
  }

  const annReadMatch = path.match(/^\/api\/announcements\/([1-9]\d{0,12})\/read$/);
  if (annReadMatch && method === 'POST' && Number(annReadMatch[1]) > PROD_POST_ID_OFFSET) {
    return Response.json({ success: true, mirrored: true }, { status: 200, headers: mirrorHeaders() });
  }

  if (method !== 'GET' && method !== 'HEAD') return null;

  // 2. Hybrid Leaderboard (local dev rows + Edge-cached production public rows)
  if (path === '/api/leaderboard' && method === 'GET' && url.searchParams.get('localOnly') !== '1') {
    const { type, sort, qs } = canonicalLeaderboardQuery(url);
    const [localRes, prodRes] = await Promise.all([
      workerFetch(request, env, ctx),
      fetchProdCached('/api/leaderboard?' + qs, 900, env, ctx)
    ]);
    if (!localRes.ok || !prodRes.ok) return localRes;
    try {
      const localData = await localRes.json();
      const merged = mergeLeaderboardPayloads(localData, prodRes.data, type, sort);
      const outHeaders = new Headers(localRes.headers);
      outHeaders.set('X-DeepChuni-Mirror', prodRes.cached ? 'hybrid-edge' : 'hybrid-live');
      return new Response(JSON.stringify(merged), { status: 200, headers: outHeaders });
    } catch {
      return localRes;
    }
  }

  // 3. Leaderboard custom avatar read-through fallback
  if (/^\/api\/leaderboard\/avatar\/[a-z0-9_-]{4,80}$/i.test(path)) {
    const localRes = await workerFetch(request, env, ctx);
    if (localRes.status !== 404) return localRes;
    const prodRes = await fetchProdCached(path, 3600, env, ctx, { accept: 'image/*', binary: true });
    if (!prodRes.ok) return localRes;
    const outHeaders = new Headers(prodRes.response.headers);
    outHeaders.set('Cache-Control', 'public, max-age=3600');
    outHeaders.set('X-Content-Type-Options', 'nosniff');
    outHeaders.set('X-DeepChuni-Mirror', 'prod-avatar');
    return new Response(method === 'HEAD' ? null : prodRes.response.body, { status: 200, headers: outHeaders });
  }

  // 4. Community stats (zero-PII pre-aggregated R2 buckets via prod Edge cache)
  if (path === '/api/community' && method === 'GET' && url.searchParams.get('localOnly') !== '1') {
    const qs = canonicalCommunityQuery(url);
    const prodRes = await fetchProdCached('/api/community' + (qs ? '?' + qs : ''), 900, env, ctx);
    if (prodRes.ok && prodRes.data && Number(prodRes.data.sampleCount) >= 3) {
      return Response.json(prodRes.data, {
        status: 200,
        headers: mirrorHeaders({
          'Cache-Control': 'public, max-age=120, s-maxage=600',
          'X-Community-Source': prodRes.cached ? 'dev-mirror-edge' : 'dev-mirror-prod',
          'X-DeepChuni-Mirror': 'prod-community'
        })
      });
    }
    return null;
  }

  // 5. Chunisupport stats (zero-PII)
  if (path === '/api/community/chunisupport' && method === 'GET') {
    const qs = canonicalChunisupportQuery(url);
    if (!qs) return null;
    const prodRes = await fetchProdCached('/api/community/chunisupport?' + qs, 1800, env, ctx);
    if (prodRes.ok && prodRes.data) {
      return Response.json(prodRes.data, {
        status: 200,
        headers: mirrorHeaders({
          'Cache-Control': 'public, max-age=300, s-maxage=1800',
          'X-DeepChuni-Mirror': 'prod-chunisupport'
        })
      });
    }
    return null;
  }

  // 6. Daily fitted constants (zero-PII)
  if (path === '/api/fitted-constants' && method === 'GET') {
    const prodRes = await fetchProdCached('/api/fitted-constants', 1800, env, ctx);
    if (prodRes.ok && prodRes.data?.m) {
      return Response.json(prodRes.data, {
        status: 200,
        headers: mirrorHeaders({
          'Cache-Control': 'public, max-age=600, s-maxage=1800',
          'X-Fitted-Version': String(prodRes.data.v || 'v221'),
          'X-DeepChuni-Mirror': 'prod-fitted'
        })
      });
    }
    return null;
  }

  // 7. Public Wishes & Announcements (local dev posts + Edge-cached prod public posts)
  if ((path === '/api/feedbacks' || path === '/api/announcements') && method === 'GET' && url.searchParams.get('mine') !== '1' && url.searchParams.get('localOnly') !== '1') {
    const isSummary = path === '/api/announcements' && url.searchParams.get('format') === 'summary';
    const page = Math.max(1, Math.min(20, Number(url.searchParams.get('page')) || 1));
    const statusParam = url.searchParams.get('status');
    const prodQs = new URLSearchParams();
    if (isSummary) prodQs.set('format', 'summary');
    else prodQs.set('page', String(page));
    if (statusParam && ['pending', 'planned', 'done', 'declined', 'pinned'].includes(statusParam)) {
      prodQs.set('status', statusParam);
    }

    const [localRes, prodRes] = await Promise.all([
      workerFetch(request, env, ctx),
      fetchProdCached(`${path}?${prodQs.toString()}`, 600, env, ctx)
    ]);
    if (!localRes.ok || !prodRes.ok) return localRes;

    try {
      const localData = await localRes.json();
      const prodData = prodRes.data || {};
      const outHeaders = new Headers(localRes.headers);
      outHeaders.set('X-DeepChuni-Mirror', 'hybrid-social');

      if (isSummary) {
        const localItems = Array.isArray(localData.announcements) ? localData.announcements : (Array.isArray(localData.feedbacks) ? localData.feedbacks : []);
        const prodItems = (Array.isArray(prodData.announcements) ? prodData.announcements : (Array.isArray(prodData.feedbacks) ? prodData.feedbacks : [])).map(rewriteMirroredPost);
        const key = Array.isArray(localData.announcements) ? 'announcements' : 'feedbacks';
        return new Response(JSON.stringify({
          ...localData,
          [key]: [...localItems, ...prodItems].slice(0, 20),
          total: (Number(localData.total) || localItems.length) + (Number(prodData.total) || prodItems.length)
        }), { status: 200, headers: outHeaders });
      }

      const localPosts = Array.isArray(localData.feedbacks) ? localData.feedbacks : [];
      const prodPosts = (Array.isArray(prodData.feedbacks) ? prodData.feedbacks : []).map(rewriteMirroredPost);
      const mergedPosts = page === 1 ? [...localPosts, ...prodPosts] : prodPosts;
      const mergedTotal = (Number(localData.total) || 0) + (Number(prodData.total) || 0);
      const mergedPages = Math.max(Number(localData.pages) || 1, Number(prodData.pages) || 1);

      return new Response(JSON.stringify({
        ...localData,
        feedbacks: mergedPosts,
        total: mergedTotal,
        page,
        pages: mergedPages
      }), { status: 200, headers: outHeaders });
    } catch {
      return localRes;
    }
  }

  // 8. Social images & announcement avatars (local first, 404 -> Edge-cached prod)
  if (/^\/api\/(?:social\/images|announcements\/avatar)\/[a-f0-9-]{36}$/i.test(path)) {
    const localRes = await workerFetch(request, env, ctx);
    if (localRes.status !== 404) return localRes;
    const prodRes = await fetchProdCached(path, 3600, env, ctx, { accept: 'image/*', binary: true });
    if (!prodRes.ok) return localRes;
    const outHeaders = new Headers(prodRes.response.headers);
    outHeaders.set('Cache-Control', 'public, max-age=3600');
    outHeaders.set('X-Content-Type-Options', 'nosniff');
    outHeaders.set('X-DeepChuni-Mirror', 'prod-social-asset');
    return new Response(method === 'HEAD' ? null : prodRes.response.body, { status: 200, headers: outHeaders });
  }

  // 9. Opt-in Public Showcase SSR (/u/:handle) — local first, 404 -> Edge-cached prod public showcase
  if (/^\/u\/[a-zA-Z0-9_-]{2,32}\/?$/.test(path)) {
    const localRes = await workerFetch(request, env, ctx);
    if (localRes.status !== 404) return localRes;
    const prodRes = await fetchProdCached(path, 300, env, ctx, { accept: 'text/html', binary: true });
    if (!prodRes.ok) return localRes;
    let html = await prodRes.response.text();
    html = html
      .replace('<title>', '<title>【测试站镜像】')
      .replace('<head>', '<head><meta name="robots" content="noindex, nofollow">');
    return new Response(method === 'HEAD' ? null : html, {
      status: 200,
      headers: mirrorHeaders({
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'public, max-age=120',
        'X-DeepChuni-Mirror': 'prod-showcase'
      })
    });
  }

  return null;
}
