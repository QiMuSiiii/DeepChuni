// Minimal runtime bridge for the lean Chromium render shell (dist/render/render-bundle.js).
// Excludes full SPA DOM, announcements, notifications, account center, community, games UI, and penguin UI.

let manualScores = [];
let libraryRegion = 'cn';
let constantVersion = 24527;
let baseCatalog = null;
let queryCatalog = null;
let recordsView = 'all';
let rankingMode = 'official';
let trophyData = [];
let siteUser = null;
let b50Filtered = false;
const queryCatalogCache = new Map();

const BOARD_NAMES = { none: '无底板', silver: '银 · 蓝色', gold: '金', platina: '白金', rainbow: '虹', kiwami: '虹(極)' };
const BOARD_LABELS = { none: '无底板', silver: '银底', gold: '金底', platina: '白金底', rainbow: '虹底', kiwami: '虹极底' };

async function api(path, options = {}) {
 const res = await fetch(path, { cache: 'no-store', ...options });
 if (!res.ok) {
  let msg = 'HTTP ' + res.status;
  try {
   const j = await res.json();
   if (j?.error) msg = j.error;
  } catch {}
  throw new Error(msg);
 }
 return res.json();
}

function isDemo(a = current) {
 return Boolean(a && (a.key === 'demo' || String(a.key || '').startsWith('demo-')));
}

function profilePlayerName(a = current) {
 const demoLabel = typeof demoIdentity === 'function' && demoIdentity(a) && typeof DEMO_HOME_LABELS === 'object'
  ? DEMO_HOME_LABELS[a.demoId]
  : null;
 return a?.preferences?.displayName || (demoLabel ? '演示数据 · ' + demoLabel : a?.player?.name) || '玩家';
}

function effectiveUnlockedBoard108(account = current) {
 const upstream = typeof unlockedBoard === 'function' ? unlockedBoard(account?.player) : 'none';
 const syncedBoard = account && !account.empty && !isDemo(account) && typeof syncedAccountBoard === 'function'
  ? syncedAccountBoard(account)
  : null;
 if (!account || account.empty || isDemo(account) || !Array.isArray(rows) || !rows.length) return syncedBoard || upstream;
 const op = calculateOP(rows, true);
 const scope = ratingScope(libraryRegion, constantVersion);
 const rt = profileRating(rows, scope.version, scope.newVersions)?.value;
 const earned = computeEarnedPossessionBoard108(rows, op?.pct, rt, libraryRegion);
 if (syncedBoard) {
  return POSSESSION_BOARD_ORDER127[Math.max(POSSESSION_BOARD_ORDER127.indexOf(syncedBoard), POSSESSION_BOARD_ORDER127.indexOf(earned))] || syncedBoard;
 }
 return resolveDisplayedBoard(upstream, earned, { partial: !!account.partial, verified: account.boardVerified259 });
}

function preferences() {
 const cached = current?.preferences || {};
 const p = isDemo(current) && typeof demoBoardPreferences === 'function' ? demoBoardPreferences(current, cached) : cached;
 const unlocked = effectiveUnlockedBoard108(current);
 const preset = isDemo(current) && typeof DEMO_PRESETS !== 'undefined' ? DEMO_PRESETS.find(d => d.id === current.demoId) : null;
 const charaId = current?.player?.character?.id ?? current?.player?.character_id ?? current?.player?.chara_id;
 const matchedAvatar = !p.avatar && Number.isInteger(Number(charaId)) && typeof AVATARS !== 'undefined'
  ? AVATARS.find(a => a.gameId === Number(charaId))?.id
  : null;
 const rawTid = p.trophyId != null && p.trophyId !== '' ? Number(p.trophyId) : null;
 const syncedBoard = !isDemo(current) && typeof syncedAccountBoard === 'function' ? syncedAccountBoard(current) : null;
 const manualBoard = isDemo(current) ? p.demoBoardManual === true : (p.boardManual === true || p.board === 'kiwami' || (!current?.sourceId && p.board != null));
 const choose = b => typeof validBoardChoice === 'function' ? validBoardChoice(b, unlocked) : (b || unlocked || 'none');
 const resolvedBoard = manualBoard ? choose(p.board ?? unlocked) : (syncedBoard ? unlocked : choose(p.board ?? unlocked));
 return {
  ...p,
  board: resolvedBoard,
  avatar: p.avatar === 'uni-chibi'
   ? 'uni-character'
   : ['avatar-blue-whale', 'avatar-starlight'].includes(p.avatar)
    ? 'avatar-blue-whale-reference'
    : (p.avatar || matchedAvatar || preset?.avatar || 'avatar-blue-whale-reference'),
  trophyId: Number.isFinite(rawTid) ? rawTid : null,
  hideFriendCode: p.hideFriendCode !== false,
  autoSyncAvatar: p.autoSyncAvatar !== false
 };
}

function avatarHeadURL(p) {
 return p?.avatarData || themeHeadURL(p?.avatar === 'uni-chibi' ? 'uni-character' : (p?.avatar === 'custom-penguin-244' ? 'mascot-0' : (p?.avatar || 'penguin-regeneration')));
}

function effectiveScores(baseScores = current?.scores || [], account = current) {
 const merged = manualScores?.length && typeof mergeManualScores === 'function' ? mergeManualScores(baseScores, manualScores) : baseScores;
 const overrides = account?.scoreOverrides || {};
 return typeof applyScoreOverrides === 'function' ? applyScoreOverrides(merged, overrides) : merged;
}

let activeAssetSnapshotRev = '';

async function fetchQueryCatalog(region, version) {
 const ep = typeof releaseEpoch === 'function' ? releaseEpoch(region) : '';
 const snapParam = (activeAssetSnapshotRev ? '&snapshot=' + encodeURIComponent(activeAssetSnapshotRev) : '')
  + (ep ? '&ep=' + encodeURIComponent(ep) : '');
 const k = `${activeAssetSnapshotRev}|${region}:${version}|${ep}`;
 const cached = queryCatalogCache.get(k);
 if (cached) return cached;
 const data = await api('/api/catalog/query?region=' + encodeURIComponent(region) + '&constantVersion=' + encodeURIComponent(version) + snapParam);
 if (data?.meta?.version !== version || data.meta.libraryRegion !== region || !Array.isArray(data.songs)) {
  throw new Error('曲库与版本不一致');
 }
 data.meta.queryKey = region + ':' + version;
 if (queryCatalogCache.size >= 4) {
  const oldestKey = queryCatalogCache.keys().next().value;
  if (oldestKey !== undefined) queryCatalogCache.delete(oldestKey);
 }
 queryCatalogCache.set(k, data);
 return data;
}

// Called by render-node host before rendering when snapshot or fitted constants change.
globalThis.__dcRenderSyncAssets = async function syncLeanRenderAssets(meta = {}) {
 const nextSnap = String(meta?.snapshotRev || '');
 const nextFittedRev = String(meta?.fittedRev || '');
 if (nextSnap !== activeAssetSnapshotRev) {
  activeAssetSnapshotRev = nextSnap;
  queryCatalogCache.clear();
  baseCatalog = null;
  queryCatalog = null;
  trophyData = [];
  if (typeof window !== 'undefined' && window.__qq232CatalogCache?.clear) {
   window.__qq232CatalogCache.clear();
  }
  if (typeof qq209WeBaseCatalogCache !== 'undefined') qq209WeBaseCatalogCache = null;
  if (typeof shareExportManifest103 !== 'undefined') shareExportManifest103 = null;
  if (typeof window !== 'undefined') window.__dcChartleCropsCache = null;
 }
 if (nextFittedRev && nextFittedRev !== globalThis.__dcLastFittedRev) {
  try {
   const snapQ = nextSnap ? '?snapshot=' + encodeURIComponent(nextSnap) : '';
   const payload = await api('/api/fitted-constants' + snapQ);
   if (typeof applyFittedConstants188 === 'function' && applyFittedConstants188(payload)) {
    globalThis.__dcLastFittedRev = nextFittedRev;
   }
  } catch {}
 }
 return { ok: true, snapshotRev: activeAssetSnapshotRev, fittedRev: globalThis.__dcLastFittedRev || '' };
};

// Preload declared fonts once when the lean shell boots so first render never flashes fallback glyphs.
globalThis.__dcRenderWarmFonts = async function warmLeanRenderFonts() {
 if (!document.fonts) return { loaded: 0 };
 const samples = [
  '500 24px XVerse',
  '900 24px XVerse',
  '500 24px Hind',
  '900 24px Hind',
  '600 24px "Noto Sans CJK JP"',
  '900 24px "Noto Sans CJK JP"',
  '800 24px "Noto Serif CJK SC"'
 ];
 await Promise.allSettled(samples.map(f => document.fonts.load(f, 'DeepChuni 1010000 鳥の詩 虹極')));
 await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 3000))]);
 return { loaded: document.fonts.size };
};
