// Phase 1 full compatibility & continuous stability test:
// - Covers ALL 13 image kinds in RENDER_IMAGE_REGISTRY
// - Covers ALL 11 official themes + mystery (12 themes total)
// - Covers B200, mystery theme, complex CJK/JP kanji/symbols, custom profile card (serif),
//   WE fitted constants, version trophy progress, sdvx.in song-chart & game-chartle
// - Runs a 20-request endurance burst and records cold/hot latency, sizes, and RSS stability
import assert from 'node:assert/strict';
import fsp from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { previewServer } from './preview-server.mjs';
import { RENDER_VALID_THEMES, listRenderKinds } from '../services/render-node/registry.mjs';
import { signRenderRequest } from '../services/render-node/auth.mjs';
import { createRenderService } from '../services/render-node/server.mjs';

const SECRET = 'compat-test-secret-phase1';
const tmpDir = await fsp.mkdtemp(path.join(os.tmpdir(), 'dc-render-compat-'));

// Minimal valid 64x64 WebP / PNG synthetic chart sheet served via previewServer R2 mock for song-chart & game-chartle
const TINY_PNG_BUF = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAIAAAAlC+aJAAAAWklEQVR42u3PAQ0AAAgDIN8/9I3hB4KQmJmZmZmZmZmZmZmZmZmZmZmZmZmZmZmZmZmZmZmZmZmZmZmZmZmZmZmZmZmZmZmZmZmZmZmZmZmZmZmZmZmZmZkH8wE4oAEBBa2J8AAAAABJRU5ErkJggg==',
  'base64'
);

async function callRender(svcUrl, payload) {
  const body = JSON.stringify(payload);
  const headers = {
    'Content-Type': 'application/json',
    ...signRenderRequest({ secret: SECRET, method: 'POST', path: '/v1/render', body })
  };
  const t0 = performance.now();
  const res = await fetch(`${svcUrl}/v1/render`, { method: 'POST', headers, body });
  const elapsedMs = Math.round(performance.now() - t0);
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Render failed HTTP ${res.status} for ${payload?.spec?.kind}: ${errText}`);
  }
  const bytes = Buffer.from(await res.arrayBuffer());
  assert.equal(res.headers.get('content-type'), 'image/jpeg');
  assert.ok(bytes[0] === 0xff && bytes[1] === 0xd8 && bytes.at(-2) === 0xff && bytes.at(-1) === 0xd9, `${payload.spec.kind} must be valid JPEG`);
  assert.ok(bytes.byteLength >= 6000 && bytes.byteLength <= 4_500_000, `${payload.spec.kind} size out of bounds: ${bytes.byteLength}`);
  const meta = JSON.parse(Buffer.from(res.headers.get('x-render-meta'), 'base64').toString('utf8'));
  assert.ok(meta.width > 100 && meta.height > 100, `${payload.spec.kind} invalid dimensions`);
  return { bytes: bytes.byteLength, elapsedMs, meta };
}

const preview = await previewServer();
const svc = await createRenderService({
  port: 0,
  host: '127.0.0.1',
  secrets: [SECRET],
  dataDir: tmpDir,
  originBaseUrl: preview.url,
  chromiumChannel: process.env.CHROMIUM_CHANNEL || (process.platform === 'win32' ? 'chrome' : ''),
  logger: () => {}
});

try {
  // Build deterministic rich fixture account directly from preview /api/catalog/query
  const jpCat = await (await fetch(`${preview.url}/api/catalog/query?region=jp&constantVersion=25000`)).json();
  const intlCat = await (await fetch(`${preview.url}/api/catalog/query?region=intl&constantVersion=25000`)).json();
  const intlVerse = intlCat.songs.filter(s => s.difficulties.some(d => d.difficulty === 3 && d.version === 23000)).length;
  const cnCat = await (await fetch(`${preview.url}/api/catalog/query?region=cn&constantVersion=24527`)).json();

  const masCharts = [];
  for (const s of jpCat.songs) {
    if (s.disabled) continue;
    const mas = (s.difficulties || []).find(d => d.difficulty === 3 && !d.disabled && !d.opLocked);
    if (mas) masCharts.push({ song: s, d: mas });
  }
  const newCharts = masCharts.filter(x => x.song.version === 25000).slice(0, 75);
  const oldCharts = masCharts.filter(x => x.song.version < 24000).slice(0, 155);
  const originCharts = [];
  for (const s of cnCat.songs) {
    if (s.version === 10000) {
      for (const d of s.difficulties || []) {
        if (d.difficulty >= 0 && d.difficulty <= 3) originCharts.push({ id: s.id, level_index: d.difficulty, score: 1009200, full_combo: 'alljustice' });
      }
    }
  }
  const scoreMap = new Map();
  for (const { song, d } of [...newCharts, ...oldCharts]) {
    scoreMap.set(`${song.id}:${d.difficulty}`, { id: song.id, level_index: d.difficulty, score: 1009650, full_combo: 'alljustice' });
  }
  for (const rec of originCharts) scoreMap.set(`${rec.id}:${rec.level_index}`, rec);

  const account = {
    key: 'compat-synthetic-player',
    player: {
      name: '祈☆Λzure鳥の詩《創造》',
      friend_code: '1234567890123',
      level: 88,
      reborn_count: 3,
      rating_possession: 'rainbow',
      class_emblem: { base: 6, medal: 6 }
    },
    preferences: {
      displayName: '祈☆Λzure鳥の詩《創造》',
      board: 'rainbow',
      avatar: 'avatar-blue-whale-reference',
      trophyId: null,
      hideFriendCode: true
    },
    profileCard: {
      v: 236,
      layout: 'banner',
      theme: 'mate',
      background: 'board',
      tint: '#5551a8',
      name: '深中二☆鳥の詩',
      nameFont: 'serif',
      nameColor: '',
      rating: null,
      details: true,
      applyTo: { b50: true, level: false, op: false, versionTrophy: false },
      layers: [],
      updatedAt: 1765252800000
    },
    scores: [...scoreMap.values()],
    time: 1765252800000
  };

  // Pick a complex-title song for song & song-chart
  const complexSong = jpCat.songs.find(s => /祈|創造|鳥の詩/.test(s.title)) || jpCat.songs[0];
  const sampleSdvxChart = { folder: '00', sid: '00001', diffKey: 'mst' };
  // Serve synthetic local chart sheet in previewServer R2 mock so song-chart works 100% offline
  const origR2Get = preview.env.SOCIAL_IMAGES.get.bind(preview.env.SOCIAL_IMAGES);
  preview.env.SOCIAL_IMAGES.get = async (key) => {
    if (key === 'sdvxin-charts/00/00001_mst.webp') {
      return {
        body: TINY_PNG_BUF,
        size: TINY_PNG_BUF.byteLength,
        httpMetadata: { contentType: 'image/png' },
        arrayBuffer: async () => TINY_PNG_BUF.buffer.slice(TINY_PNG_BUF.byteOffset, TINY_PNG_BUF.byteOffset + TINY_PNG_BUF.byteLength)
      };
    }
    return origR2Get(key);
  };

  const songInfo = {
    song: complexSong,
    versionTitle: 'CHUNITHM X-VERSE-X',
    releaseDate: complexSong.release_date || '2025-07-17',
    recentVersions: [24000, 24500, 25000],
    recentConstants: { 0: [4.0, 4.0, 4.0], 1: [8.0, 8.0, 8.0], 2: [12.5, 12.5, 12.6], 3: [14.9, 14.9, 15.0], 4: [null, null, null] },
    sdvxChart: sampleSdvxChart
  };

  const liveOverrideDesigner = oldCharts.find(x => x.d.note_designer && x.d.note_designer !== '-')?.d.note_designer || '小鳥遊さん';
  const liveCreatorOverrides = {
    items: {
      'custom:designer:compat-live': {
        role: 'designer',
        name: liveOverrideDesigner,
        identities: [liveOverrideDesigner],
        aliases: ['哈八基米测试']
      }
    }
  };

  const CHALLENGE_BOARD = {
    no: 1, title: '祈りの課題 Set', startsAt: 1765252800000, endsAt: null, pickCount: 1, total: 2, own: null,
    songs: [{ id: complexSong.id, difficulty: 3, title: complexSong.title, level: '15', constant: 15 }],
    rows: [
      { rank: 1, name: '祈☆鳥の詩', avatar: '/theme/avatar-blue-whale-reference?head=1', frame: '', board: 'rainbow', score: 1009900, tier: 'SSS+', trophy: { id: 'xmas-crimson-holly-6', type: 'site_trophy', name: 'Holy Illumination', plateTone: 'xmas-crimson-holly-6' }, isMe: true },
      { rank: 2, name: '大肥鹅【匿名】', avatar: '/theme/avatar-blue-whale-reference?head=1', frame: '', board: 'none', score: null, tier: 'S', trophy: null, isMe: false }
    ]
  };

  // 1. Test ALL 15 image kinds + diverse themes + live creatorOverrides forwarding
  const kindCases = [
    { name: 'b50-xvx', payload: { spec: { kind: 'b50', region: 'jp', version: 25000, theme: 'xvx' }, account } },
    { name: 'b50-mystery-customcard', payload: { spec: { kind: 'b50', mixed: true, mode: 'mixed50', sheetCount: 50, region: 'jp', version: 25000, theme: 'mystery' }, account } },
    { name: 'combo-b200-mystery', expectedTotal: 200, payload: { spec: { kind: 'combo', command: 'b200', sheetCount: 200, customLimit: 200, region: 'jp', version: 25000, theme: 'mystery' }, account } },
    { name: 'combo-live-admin-alias', payload: { spec: { kind: 'combo', command: '哈八基米测试30 升序', region: 'jp', version: 25000, theme: 'xvx' }, account, creatorOverrides: liveCreatorOverrides } },
    { name: 'level-luminous', payload: { spec: { kind: 'level', level: '13+', region: 'jp', version: 25000, difficulty: 3, theme: 'luminous' }, account } },
    { name: 'constants-sun', payload: { spec: { kind: 'constants', level: '14+', region: 'jp', version: 25000, difficulty: 3, theme: 'sun' } } },
    { name: 'constants-we-fitted', payload: { spec: { kind: 'constants', level: 'WE', weOnly: true, fittedMode: 'hyb', region: 'cn', version: 24527, theme: 'mate' } } },
    { name: 'op-mystery', payload: { spec: { kind: 'op', level: '13+', region: 'jp', version: 25000, theme: 'mystery' }, account } },
    { name: 'category-paradiselost', payload: { spec: { kind: 'category', grouping: '定数', region: 'jp', version: 25000, theme: 'paradiselost' }, account } },
    { name: 'song-crystal', payload: { spec: { kind: 'song', songId: complexSong.id, songTitle: complexSong.title, region: 'jp', version: 25000, theme: 'crystal' }, account, songInfo } },
    { name: 'song-chart-amazon', payload: { spec: { kind: 'song-chart', songId: complexSong.id, songTitle: complexSong.title, diffLabel: 'MASTER', level: '15', constStr: '15.0', region: 'jp', version: 25000, theme: 'amazon', sdvxId: '00001', sdvxFolder: '00', diffKey: 'mst' }, songInfo } },
    { name: 'version-songs-star', payload: { spec: { kind: 'version-songs', songVersion: 24500, songVersionName: 'X-VERSE-X', region: 'jp', version: 25000, difficulties: [3], theme: 'star' } } },
    { name: 'version-trophy-air', payload: { spec: { kind: 'version-trophy', trophyTier: 'Legend', trophyVersionName: 'ORIGIN', songVersion: 10000, viewDiff: '3', region: 'cn', version: 24527, theme: 'air' }, account } },
    { name: 'version-trophy-mate-jp', expectedTotal: 82, payload: { spec: { kind: 'version-trophy', trophyTier: 'Spirit', trophyVersionName: 'MATE', songVersion: 25000, viewDiff: '3', region: 'jp', version: 25500, theme: 'mate' }, account } },
    { name: 'version-trophy-verse-intl', expectedTotal: intlVerse, payload: { spec: { kind: 'version-trophy', trophyTier: 'Tribute', trophyVersionName: 'VERSE', songVersion: 23000, viewDiff: '3', region: 'intl', version: 25000, theme: 'xvx' }, account } },
    { name: 'help-origin', payload: { spec: { kind: 'help', group: true, region: 'cn', version: 24527, theme: 'origin' } } },
    { name: 'help-mystery', payload: { spec: { kind: 'help', group: true, region: 'cn', version: 24527, theme: 'mystery' } } },
    { name: 'game-lens-new', payload: { spec: { kind: 'game-lens', jacket: complexSong.id, zoomPct: 30, cx: 0.5, cy: 0.5, clues: ['BPM 200', 'ORIGINAL'], theme: 'new' } } },
    { name: 'game-chartle-reveal', payload: { spec: { kind: 'game-chartle', reveal: true, won: true, attempts: 2, visibleMeasures: 4, songTitle: complexSong.title, songMeta: { title: complexSong.title, artist: complexSong.artist, jacket: complexSong.id, genre: complexSong.genre, versionName: 'X-VERSE-X', masLevel: '15', masConst: 15.0, bpm: complexSong.bpm || 200, masNotes: 2500, designer: 'Test' }, theme: 'xvx' } } },
    { name: 'challenge-board-mate', expectedTotal: 2, payload: { spec: { kind: 'challenge-board', running: 1, detail: false, region: 'cn', version: 24527, theme: 'mate' }, challengeBoards: [CHALLENGE_BOARD] } },
    { name: 'random-penguin-xvx', expectedTotal: 7, payload: { spec: { kind: 'random-penguin', outfit: { wear: 2100001, head: 1200001, face: 1300001, skin: 1400001, item: 1500001, front: 1600001, back: 1700001 }, parts: [{ key: 'wear', label: '服装', en: 'WEAR', id: 2100001, name: 'Tシャツ「CHUNITHM」' }, { key: 'head', label: '头饰', en: 'HEAD', id: 1200001, name: 'ノーマル' }, { key: 'face', label: '脸部', en: 'FACE', id: 1300001, name: 'ノーマル' }, { key: 'skin', label: '鞋套', en: 'SKIN', id: 1400001, name: 'ノーマル' }, { key: 'item', label: '手持', en: 'ITEM', id: 1500001, name: 'ノーマル' }, { key: 'front', label: '前景', en: 'FRONT', id: 1600001, name: 'ノーマル' }, { key: 'back', label: '背景', en: 'BACK', id: 1700001, name: 'ノーマル' }], theme: 'xvx' } } }
  ];

  // A board that reaches the page empty is refused, so this case also proves the service forwards challengeBoards.
  const coveredKinds = new Set();
  const coveredThemes = new Set();
  const report = [];
  for (const tc of kindCases) {
    const r = await callRender(svc.url, tc.payload);
    if (tc.expectedTotal != null) {
      assert.equal(r.meta.total, tc.expectedTotal, `${tc.name} expected total=${tc.expectedTotal}, got ${r.meta.total}`);
    }
    coveredKinds.add(tc.payload.spec.kind);
    if (tc.payload.spec.theme) coveredThemes.add(tc.payload.spec.theme);
    report.push({
      case: tc.name,
      kind: tc.payload.spec.kind,
      theme: tc.payload.spec.theme,
      width: r.meta.width,
      height: r.meta.height,
      bytes: r.bytes,
      renderMs: r.meta.renderMs,
      totalMs: r.elapsedMs
    });
  }

  for (const k of listRenderKinds()) {
    assert.ok(coveredKinds.has(k), `Missing kind coverage: ${k}`);
  }
  for (const th of RENDER_VALID_THEMES) {
    assert.ok(coveredThemes.has(th), `Missing theme coverage: ${th}`);
  }

  // 2. Continuous stability burst (20 mixed consecutive renders including repeated B200 + mystery)
  const rzBefore = await (await fetch(`${svc.url}/readyz`)).json();
  const burstSamples = [];
  const burstPayloads = [
    kindCases[0].payload, // b50 xvx
    kindCases[1].payload, // b50 mystery
    kindCases[2].payload, // b200 mystery
    kindCases[6].payload, // op mystery
    kindCases[8].payload  // song crystal
  ];
  for (let i = 0; i < 20; i++) {
    const p = burstPayloads[i % burstPayloads.length];
    const r = await callRender(svc.url, p);
    burstSamples.push({ i, kind: p.spec.kind, renderMs: r.meta.renderMs, bytes: r.bytes });
  }
  const rzAfter = await (await fetch(`${svc.url}/readyz`)).json();
  assert.equal(rzAfter.ready, true);
  assert.equal(rzAfter.browserAlive, true);
  assert.equal(rzAfter.metrics.crashes, 0, 'Must have zero Chromium crashes during stability burst');

  const sortedMs = burstSamples.map(x => x.renderMs).sort((a, b) => a - b);
  const p50 = sortedMs[Math.floor(sortedMs.length * 0.5)];
  const p95 = sortedMs[Math.floor(sortedMs.length * 0.95)];

  console.log('PASS render-compat:', JSON.stringify({
    kindsCovered: coveredKinds.size,
    themesCovered: coveredThemes.size,
    cases: report,
    burst: {
      count: burstSamples.length,
      p50Ms: p50,
      p95Ms: p95,
      maxMs: sortedMs.at(-1),
      rssBeforeMb: rzBefore.rssMb,
      rssAfterMb: rzAfter.rssMb,
      crashes: rzAfter.metrics.crashes
    }
  }, null, 2));
} finally {
  await svc.close();
  await preview.close();
  await fsp.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
}
