// DeepChuni Unified Render Registry (SSOT)
// Shared by Cloudflare Worker, lean Chromium render shell, Node render service, build scripts & tests.
// Adding a new image kind or theme only requires updating this registry and its Canvas draw handler.

const RENDER_PROTOCOL_VERSION = 1;
const RENDER_SUPPORTED_PROTOCOLS = Object.freeze([1]);
const RENDER_VALID_THEMES = Object.freeze([
 'xvx', 'mate', 'luminous', 'sun', 'new', 'paradiselost',
 'crystal', 'amazon', 'star', 'air', 'origin', 'mystery'
]);

const RENDER_IMAGE_REGISTRY = Object.freeze({
 b50: Object.freeze({
  kind: 'b50',
  label: 'B50 分表',
  requiresSource: true,
  isLongImage: true,
  needsCatalog: true,
  needsTrophies: true,
  cacheClass: 'personal-fingerprint',
  privacy: 'personal',
  retentionHours: 24,
  defaultTimeoutMs: 22000,
  maxTimeoutMs: 32000,
  cacheDeps: Object.freeze(['catalog-24000', 'deleted-songs-jp', 'region-availability164', 'history-snapshots', 'profile-trophies', 'fitted'])
 }),
 combo: Object.freeze({
  kind: 'combo',
  label: '自定义分表',
  requiresSource: true,
  isLongImage: true,
  needsCatalog: true,
  needsTrophies: true,
  cacheClass: 'personal-fingerprint',
  privacy: 'personal',
  retentionHours: 24,
  defaultTimeoutMs: 24000,
  maxTimeoutMs: 35000,
  cacheDeps: Object.freeze(['catalog-24000', 'deleted-songs-jp', 'region-availability164', 'history-snapshots', 'profile-trophies', 'fitted'])
 }),
 level: Object.freeze({
  kind: 'level',
  label: '分数列表',
  requiresSource: true,
  isLongImage: true,
  needsCatalog: true,
  needsTrophies: true,
  cacheClass: 'personal-fingerprint',
  privacy: 'personal',
  retentionHours: 24,
  defaultTimeoutMs: 25000,
  maxTimeoutMs: 35000,
  cacheDeps: Object.freeze(['catalog-24000', 'deleted-songs-jp', 'region-availability164', 'history-snapshots', 'profile-trophies', 'fitted'])
 }),
 constants: Object.freeze({
  kind: 'constants',
  label: '定数表',
  requiresSource: false,
  isLongImage: true,
  needsCatalog: true,
  needsTrophies: false,
  cacheClass: 'public-static',
  privacy: 'public',
  retentionHours: null,
  defaultTimeoutMs: 28000,
  maxTimeoutMs: 35000,
  cacheDeps: Object.freeze(['catalog-24000', 'deleted-songs-jp', 'region-availability164', 'history-snapshots', 'fitted'])
 }),
 op: Object.freeze({
  kind: 'op',
  label: '我的 OP',
  requiresSource: true,
  isLongImage: true,
  needsCatalog: true,
  needsTrophies: true,
  cacheClass: 'personal-fingerprint',
  privacy: 'personal',
  retentionHours: 24,
  defaultTimeoutMs: 22000,
  maxTimeoutMs: 30000,
  cacheDeps: Object.freeze(['catalog-24000', 'deleted-songs-jp', 'region-availability164', 'history-snapshots', 'profile-trophies'])
 }),
 category: Object.freeze({
  kind: 'category',
  label: '分类 OP',
  requiresSource: true,
  isLongImage: true,
  needsCatalog: true,
  needsTrophies: true,
  cacheClass: 'personal-fingerprint',
  privacy: 'personal',
  retentionHours: 24,
  defaultTimeoutMs: 24000,
  maxTimeoutMs: 32000,
  cacheDeps: Object.freeze(['catalog-24000', 'deleted-songs-jp', 'region-availability164', 'history-snapshots', 'profile-trophies'])
 }),
 song: Object.freeze({
  kind: 'song',
  label: '查歌总览卡',
  requiresSource: false,
  isLongImage: false,
  needsCatalog: false,
  needsTrophies: false,
  cacheClass: 'hybrid',
  privacy: 'hybrid',
  retentionHours: 24,
  defaultTimeoutMs: 18000,
  maxTimeoutMs: 25000,
  cacheDeps: Object.freeze(['catalog-24000', 'deleted-songs-jp', 'history-snapshots', 'fitted'])
 }),
 'song-chart': Object.freeze({
  kind: 'song-chart',
  label: '谱面图',
  requiresSource: false,
  isLongImage: false,
  needsCatalog: false,
  needsTrophies: false,
  cacheClass: 'public-hash',
  privacy: 'public',
  retentionHours: 168,
  defaultTimeoutMs: 24000,
  maxTimeoutMs: 32000,
  cacheDeps: Object.freeze(['catalog-24000', 'sdvxin-charts151', 'fitted'])
 }),
 'version-songs': Object.freeze({
  kind: 'version-songs',
  label: '版本曲目一览',
  requiresSource: false,
  isLongImage: true,
  needsCatalog: true,
  needsTrophies: false,
  cacheClass: 'public-static',
  privacy: 'public',
  retentionHours: null,
  defaultTimeoutMs: 26000,
  maxTimeoutMs: 35000,
  cacheDeps: Object.freeze(['catalog-24000', 'deleted-songs-jp', 'region-availability164', 'history-snapshots'])
 }),
 'version-trophy': Object.freeze({
  kind: 'version-trophy',
  label: '版本称号进度',
  requiresSource: true,
  isLongImage: true,
  needsCatalog: true,
  needsTrophies: true,
  cacheClass: 'personal-fingerprint',
  privacy: 'personal',
  retentionHours: 24,
  defaultTimeoutMs: 25000,
  maxTimeoutMs: 35000,
  cacheDeps: Object.freeze(['catalog-24000', 'deleted-songs-jp', 'region-availability164', 'history-snapshots', 'profile-trophies'])
 }),
 help: Object.freeze({
  kind: 'help',
  label: '指令帮助一图流',
  requiresSource: false,
  isLongImage: true,
  needsCatalog: false,
  needsTrophies: false,
  cacheClass: 'public-static',
  privacy: 'public',
  retentionHours: null,
  defaultTimeoutMs: 16000,
  maxTimeoutMs: 24000,
  cacheDeps: Object.freeze([])
 }),
 'game-lens': Object.freeze({
  kind: 'game-lens',
  label: '曲绘猜歌卡',
  requiresSource: false,
  isLongImage: false,
  needsCatalog: false,
  needsTrophies: false,
  cacheClass: 'none',
  privacy: 'ephemeral',
  retentionHours: 24,
  defaultTimeoutMs: 16000,
  maxTimeoutMs: 24000,
  cacheDeps: Object.freeze([])
 }),
 'game-chartle': Object.freeze({
  kind: 'game-chartle',
  label: '看谱猜歌卡',
  requiresSource: false,
  isLongImage: false,
  needsCatalog: false,
  needsTrophies: false,
  cacheClass: 'none',
  privacy: 'ephemeral',
  retentionHours: 24,
  defaultTimeoutMs: 20000,
  maxTimeoutMs: 28000,
  cacheDeps: Object.freeze(['chartle-crops151'])
 }),
 'random-penguin': Object.freeze({
  kind: 'random-penguin',
  label: '随机企鹅装扮',
  requiresSource: false,
  isLongImage: false,
  needsCatalog: false,
  needsTrophies: false,
  cacheClass: 'none',
  privacy: 'ephemeral',
  retentionHours: 24,
  defaultTimeoutMs: 18000,
  maxTimeoutMs: 26000,
  cacheDeps: Object.freeze([])
 }),
 'challenge-board': Object.freeze({
  kind: 'challenge-board',
  label: '课题排行榜',
  requiresSource: false,
  isLongImage: true,
  needsCatalog: false,
  needsTrophies: false,
  cacheClass: 'none',
  privacy: 'ephemeral',
  retentionHours: 24,
  defaultTimeoutMs: 20000,
  maxTimeoutMs: 28000,
  cacheDeps: Object.freeze([])
 })
});

const RENDER_KIND_LIST = Object.freeze(Object.keys(RENDER_IMAGE_REGISTRY));

function getRenderKindSpec(kind) {
 if (typeof kind !== 'string' || !kind) return null;
 return Object.hasOwn(RENDER_IMAGE_REGISTRY, kind) ? RENDER_IMAGE_REGISTRY[kind] : null;
}

function listRenderKinds() {
 return [...RENDER_KIND_LIST];
}

function isValidRenderKind(kind) {
 return Boolean(getRenderKindSpec(kind));
}

function isPublicRenderKind(kind) {
 const entry = getRenderKindSpec(kind);
 return Boolean(entry && !entry.requiresSource);
}

function isLongImageRenderKind(kind) {
 const entry = getRenderKindSpec(kind);
 return Boolean(entry && entry.isLongImage);
}

function resolveRenderPrivacy(spec) {
 const entry = getRenderKindSpec(spec?.kind);
 if (!entry) return 'ephemeral';
 if (entry.privacy === 'hybrid') return spec?.sourceId ? 'personal' : 'public';
 return entry.privacy;
}

function validateRenderSpec(spec) {
 if (!spec || typeof spec !== 'object' || Array.isArray(spec)) {
  return { ok: false, code: 'INVALID_SPEC', error: '缺少有效的渲染参数' };
 }
 const entry = getRenderKindSpec(spec.kind);
 if (!entry) {
  return { ok: false, code: 'INVALID_KIND', error: '图片类型无效' };
 }
 if (spec.theme != null && spec.theme !== '' && spec.theme !== 'auto') {
  const t = String(spec.theme).toLowerCase();
  if (!RENDER_VALID_THEMES.includes(t)) {
   return { ok: false, code: 'INVALID_THEME', error: '主题标识无效' };
  }
 }
 const rawCount = spec.sheetCount ?? spec.customLimit;
 if (rawCount != null && rawCount !== '') {
  const n = Number(rawCount);
  if (!Number.isInteger(n) || n < 1 || n > 200) {
   return { ok: false, code: 'INVALID_SHEET_COUNT', error: '分表数量须在 1–200 之间' };
  }
 }
 return { ok: true, entry };
}

function renderTimeoutBudgetMs(spec, requestedMs = null) {
 const entry = getRenderKindSpec(spec?.kind);
 let base = entry ? entry.defaultTimeoutMs : 22000;
 const count = Number(spec?.sheetCount ?? spec?.customLimit ?? 0);
 if (count > 100) base = Math.max(base, 30000);
 if (spec?.kind === 'constants' && !spec?.difficulty && !(Array.isArray(spec?.difficulties) && spec.difficulties.length)) {
  base = Math.max(base, 30000);
 }
 const cap = entry ? entry.maxTimeoutMs : 35000;
 if (Number.isFinite(Number(requestedMs)) && Number(requestedMs) > 0) {
  return Math.max(5000, Math.min(cap, Math.round(Number(requestedMs))));
 }
 return Math.max(5000, Math.min(cap, base));
}

// Binds every cache key to BOTH actual renderRevision AND all data dependencies declared for this kind.
function buildRenderCacheRevToken(spec, buildInfo = null, runtimeRevs = null) {
 const entry = getRenderKindSpec(spec?.kind);
 const renderRev = String(runtimeRevs?.renderRevision || buildInfo?.renderRevision || buildInfo?.appRevision || 'dev');
 const deps = entry ? entry.cacheDeps : [];
 const depParts = [];
 const bundledHashes = buildInfo?.catalogDataHashes || {};
 const liveHashes = runtimeRevs?.catalogDataHashes || {};
 for (const dep of deps) {
  if (dep === 'fitted') {
   depParts.push('fit:' + String(runtimeRevs?.fittedRev || buildInfo?.fittedRevision || 'static'));
  } else {
   depParts.push(dep + ':' + String(liveHashes[dep] || bundledHashes[dep] || '0'));
  }
 }
 const catalogRev = runtimeRevs?.catalogManifestRev ? ('cat:' + String(runtimeRevs.catalogManifestRev)) : '';
 const scheduleRev = runtimeRevs?.scheduleEpoch ? ('ep:' + String(runtimeRevs.scheduleEpoch)) : '';
 return ['r:' + renderRev, catalogRev, scheduleRev, ...depParts].filter(Boolean).join('|');
}

if (typeof globalThis !== 'undefined') {
 globalThis.DeepChuniRenderRegistry = Object.freeze({
  RENDER_PROTOCOL_VERSION,
  RENDER_SUPPORTED_PROTOCOLS,
  RENDER_VALID_THEMES,
  RENDER_IMAGE_REGISTRY,
  RENDER_KIND_LIST,
  getRenderKindSpec,
  listRenderKinds,
  isValidRenderKind,
  isPublicRenderKind,
  isLongImageRenderKind,
  resolveRenderPrivacy,
  validateRenderSpec,
  renderTimeoutBudgetMs,
  buildRenderCacheRevToken
 });
}
