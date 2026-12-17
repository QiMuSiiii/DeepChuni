import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

// Load composed worker runtime helper functions in isolated check
const workerCode = fs.readFileSync('dist/server/index.js', 'utf8');
// Extract & run targeted parse/options/cache checks via lightweight sandbox on src/qqbot132.js & src/qqbot149.js
const srcDomain = fs.readFileSync('src/domain.js', 'utf8');
const srcReg = fs.readFileSync('src/render-registry.js', 'utf8');
const srcQq132 = fs.readFileSync('src/qqbot132.js', 'utf8');
const srcQq149 = fs.readFileSync('src/qqbot149.js', 'utf8').replace(/\bexport\s+/g, '');
const srcPartner = fs.readFileSync('src/partner-api.js', 'utf8').replace(/\bexport\s+/g, '');

const ctx = {
  console, URL, URLSearchParams, TextEncoder, TextDecoder, crypto: globalThis.crypto, btoa, atob, Date, Math, Number, String, Array, Object, Set, Map, RegExp, Error, Promise, JSON, Uint8Array,
  FITTED_CONSTANTS188: JSON.parse(fs.readFileSync('src/fitted-constants188.json', 'utf8')),
  CATALOG: JSON.parse(fs.readFileSync('src/catalog-24000.json', 'utf8')),
  DELETED_SONGS_JP: JSON.parse(fs.readFileSync('src/deleted-songs-jp.json', 'utf8')),
  REGION_AVAILABILITY164: JSON.parse(fs.readFileSync('src/region-availability164.json', 'utf8')),
  BUILD_INFO: { version: 'v209' },
  BUILTIN_ALIASES: { aliases: [] },
  PINYIN: {},
  AppError: class AppError extends Error {}
};
ctx.globalThis = ctx;
vm.createContext(ctx);
vm.runInContext(srcDomain + '\n' + srcReg + '\n' + srcQq149 + '\n' + srcQq132 + '\n' + srcPartner, ctx);

// 1. Test parsing of fitted constant table & fitted score list commands
const cases = [
  ['拟合ds 15', 'fitted_constants', '15'],
  ['拟合ds15', 'fitted_constants', '15'],
  ['拟合ds we', 'fitted_constants', 'we'],
  ['nhds 14+ 站内', 'fitted_constants', '14+ 站内'],
  ['拟合定数表 15.0-15.2 站外', 'fitted_constants', '15.0-15.2 站外'],
  ['拟合fs 14+', 'fitted_scores', '14+'],
  ['拟合fs14+ 已游玩', 'fitted_scores', '14+ 已游玩'],
  ['nhfs 15.0-15.2 站内', 'fitted_scores', '15.0-15.2 站内'],
  ['拟合分数列表 15', 'fitted_scores', '15'],
  ['ds 15 拟合', 'const_auto', '15 拟合'],
  ['fs 14+ 拟合 站内', 'scores', '14+ 拟合 站内']
];
for (const [raw, expName, expInp] of cases) {
  const parsed = ctx.qq132Parse(raw);
  assert.ok(parsed, `Must parse: ${raw}`);
  assert.equal(parsed.name, expName, `Command name for "${raw}": got ${parsed.name}`);
  assert.equal(parsed.input, expInp, `Command input for "${raw}": got "${parsed.input}"`);
}
console.log('1. All 10 fitted ds/fs parse cases PASS');

// 2. Test qq132Options glued & explicit fittedMode parsing
const opt1 = ctx.qq132Options('15拟合');
assert.equal(opt1.fittedMode, 'hyb');
assert.deepEqual(Array.from(opt1.positional), ['15']);
const opt2 = ctx.qq132Options('14+ 拟合 站内 日服');
assert.equal(opt2.fittedMode, 'site');
assert.equal(opt2.region, 'jp');
const opt3 = ctx.qq132Options('15.0-15.2 拟合站外 已游玩');
assert.equal(opt3.fittedMode, 'ext');
assert.equal(opt3.playedOnly, true);
console.log('2. qq132Options fittedMode & glued parsing PASS');

// 3. Test passive group (免@) recognition
assert.ok(ctx.qq195ParseGroupFull({ content: '拟合ds 15' }).command, 'Passive group accepts 拟合ds 15');
assert.ok(ctx.qq195ParseGroupFull({ content: '拟合fs 14+' }).command, 'Passive group accepts 拟合fs 14+');
assert.ok(ctx.qq195ParseGroupFull({ content: 'ds 15 拟合' }).command, 'Passive group accepts ds 15 拟合');
assert.ok(ctx.qq195ParseGroupFull({ content: 'fs 14+ 拟合' }).command, 'Passive group accepts fs 14+ 拟合');
console.log('3. Passive group (免@) fitted ds/fs recognition PASS');

// 4. Test R2 constant cache key separation (ZERO collision between official ds 15 and fitted ds 15!)
const offFile = ctx.qq150ConstantFile({ kind: 'constants', region: 'cn', version: 24527, level: '15' });
const fitFile = ctx.qq150ConstantFile({ kind: 'constants', region: 'cn', version: 24527, level: '15', fittedMode: 'hyb' });
assert.equal(offFile, 'cn-24527-15-all.jpg');
assert.equal(fitFile, 'fit-hyb-cn-15-all.jpg');
assert.ok(ctx.qq150ConstantKey(fitFile).startsWith('qqbot-constants/fitted-v221/'));
assert.ok(!ctx.qq150ConstantKey(offFile).startsWith('qqbot-constants/fitted-v221/'));
const weFile = ctx.qq150ConstantFile({ kind: 'constants', region: 'cn', version: 24527, level: 'WE', weOnly: true, fittedMode: 'hyb', difficulties: [5] });
assert.equal(weFile, 'fit-hyb-cn-WE-we.jpg');
assert.ok(ctx.qq150ConstantKey(weFile).startsWith('qqbot-constants/fitted-v221/'));
assert.equal(ctx.qq150ConstantFile({ kind: 'constants', region: 'cn', version: 24527, level: 'WE', weOnly: true, weLevel: '15', fittedMode: 'hyb', difficulties: [5] }), null);
console.log('4. R2 fitted constant cache separation PASS:', ctx.qq150ConstantKey(fitFile));

// 5. End-to-end qq132Command drift test: Pure CN Fish player holding CN-deleted song #515 (still active in JP!)
ctx.qq132Player = async () => ({
  id: 'src-cn-fish',
  provider: 'fish',
  mergeStrategy: '',
  mergeSourceIds: null,
  sourceNote: '',
  pref: {},
  data: {
    player: { name: 'NiKo' },
    scores: [
      { id: 515, level_index: 3, score: 1007500 }, // CN-deleted, active in JP -> previously falsely triggered detectedJp189!
      { id: 8231, level_index: 5, score: 1006144 }
    ]
  }
});
const ev = { group: true, recipient: 'grp1', sender: 'usr1', unionOpenid: 'u1', messageId: 'm1' };
const fakeEnv = { DB: { prepare: () => ({ bind: () => ({ first: async () => null, run: async () => ({ meta: { changes: 1 } }) }) }) } };

const rB50 = await ctx.qq132Command(fakeEnv, ev, ctx.qq132Parse('b50'));
assert.equal(rB50.spec.region, 'cn', 'CN Fish player with CN-deleted #515 MUST stay cn on b50');
assert.equal(rB50.spec.version, 24527);

const rFs = await ctx.qq132Command(fakeEnv, ev, ctx.qq132Parse('fs 14+'));
assert.equal(rFs.spec.region, 'cn', 'CN Fish player MUST stay cn on fs 14+');
assert.equal(rFs.spec.version, 24527);

const rFitFs = await ctx.qq132Command(fakeEnv, ev, ctx.qq132Parse('拟合fs 14+ 站内'));
assert.equal(rFitFs.spec.kind, 'level');
assert.equal(rFitFs.spec.fittedMode, 'site');
assert.equal(rFitFs.spec.region, 'cn');

const rFitDs = await ctx.qq132Command(fakeEnv, ev, ctx.qq132Parse('ds 15.0-15.2 拟合'));
assert.equal(rFitDs.spec.kind, 'constants');
assert.equal(rFitDs.spec.fittedMode, 'hyb');
assert.equal(rFitDs.spec.level, 'const-range');
assert.equal(rFitDs.spec.constRange.tag, '15.0–15.2');

const rFitWe = await ctx.qq132Command(fakeEnv, ev, ctx.qq132Parse('拟合ds we'));
assert.equal(rFitWe.spec.kind, 'constants');
assert.equal(rFitWe.spec.level, 'WE');
assert.equal(rFitWe.spec.weOnly, true);
assert.equal(rFitWe.spec.fittedMode, 'hyb');
assert.equal(rFitWe.spec.region, 'cn');

const rFitWe15 = await ctx.qq132Command(fakeEnv, ev, ctx.qq132Parse('拟合ds we 15'));
assert.equal(rFitWe15.spec.weOnly, true);
assert.equal(rFitWe15.spec.weLevel, '15');

const rFitWeRange = await ctx.qq132Command(fakeEnv, ev, ctx.qq132Parse('拟合ds we 15.0-15.2 站内'));
assert.equal(rFitWeRange.spec.weOnly, true);
assert.equal(rFitWeRange.spec.weConstRange.tag, '15.0–15.2');
assert.equal(rFitWeRange.spec.fittedMode, 'site');
assert.equal(rFitWeRange.spec.region, 'cn');

const rFbCn = await ctx.qq132Command(fakeEnv, ev, ctx.qq132Parse('fb AJ50'));
assert.equal(rFbCn.spec.region, 'cn');
assert.equal(rFbCn.spec.command, 'AJ50');

const rFbLeadJp = await ctx.qq132Command(fakeEnv, ev, ctx.qq132Parse('fb 日服 AJ50'));
assert.equal(rFbLeadJp.spec.region, 'jp', 'Leading region in fb 日服 AJ50 cleanly sets jp');
assert.equal(rFbLeadJp.spec.version, 25000);
assert.equal(rFbLeadJp.spec.command, 'AJ50', 'Leading region in fb 日服 AJ50 preserves AJ50 filter');

const rFb2026 = await ctx.qq132Command(fakeEnv, ev, ctx.qq132Parse('fb AJ50 2026 主题:xvx'));
assert.equal(rFb2026.spec.region, 'cn');
assert.equal(rFb2026.spec.version, 23026);
assert.equal(rFb2026.spec.theme, 'xvx');
assert.equal(rFb2026.spec.command, 'AJ50');

const rFbFitWe = await ctx.qq132Command(fakeEnv, ev, ctx.qq132Parse('fb 拟合 WE'));
assert.equal(rFbFitWe.spec.region, 'cn_all', 'CN Fish player fb 拟合 WE stays cn_all (NEVER flips to jp_all/MATE!)');
assert.equal(rFbFitWe.spec.version, 24527);
assert.equal(rFbFitWe.spec.command, '拟合 WE');

const rFitB50 = await ctx.qq132Command(fakeEnv, ev, ctx.qq132Parse('拟合b50 WE'));
assert.equal(rFitB50.spec.region, 'cn_all', 'CN Fish player 拟合b50 WE stays cn_all');
assert.equal(rFitB50.spec.version, 24527);

// Exercise the real QQ render hand-off and combo selection, without fetching assets or drawing a canvas.
{
  const pool = [2, 3, 4, 5].flatMap(level_index =>
    Array.from({ length: level_index === 4 ? 7 : 55 }, (_, i) => ({
      id: i + 1, level_index, played: true, score: 1009000, version: 24000,
      deleted: i === 0, artist: i === 0 ? 'MASAKI' : 'Other'
    })));
  // Non-target EXP and WE outrank all MAS/ULT, so filtering after truncation cannot pass.
  const m = Object.fromEntries(pool.map(r => [r.id + ':' + r.level_index, [0, 0, 1600, 1400, 1500, 1600][r.level_index]]));
  const render = vm.createContext({
    document: { addEventListener() {}, documentElement: { dataset: {} }, body: { dataset: {} } },
    addEventListener() {}, rating: c => c, FITTED_CONSTANTS188: { m }, resolvedArtTheme: () => 'xvx',
    fetchQueryCatalog: () => ({}), makeCharts() {}, charts: [], rowsForCharts: () => pool,
    effectiveScores: () => [], preferences: () => ({}), shareExportSelection() {},
    shareExportModel: (_, hide, options) => {
      const selection = render.shareExportSelection(pool, options);
      return { ...selection, selectedCount: selection.groups[0].rows.length };
    },
    shareExportRender: model => model
  });
  render.window = render;
  for (const file of ['domain.js', 'features107.js', 'qqbot-render150.js']) {
    vm.runInContext(fs.readFileSync('src/' + file, 'utf8'), render);
  }
  render.qq150EncodeJpeg = async (model, meta) => ({ ...meta, selected: model.groups[0].rows });
  const runFit = async text => {
    const { spec } = await ctx.qq132Command(fakeEnv, ev, ctx.qq132Parse(text));
    assert.equal(spec.region, 'cn_all');
    assert.equal(spec.version, 24527);
    return render.qq150BrowserRender({ preloadedData: { spec } });
  };
  const combined = await runFit('拟合b50 mas+ult');
  assert.match(combined.label, /MAS\+ULT/);
  assert.doesNotMatch(combined.label, /谱师|曲师/);
  assert.deepEqual(Array.from(combined.selected, r => r.level_index), [...Array(7).fill(4), ...Array(43).fill(3)]);
  assert.equal((await runFit('拟合b50 站外 紫黑 MASAKI')).total, 2, 'Preserve creator filters and deleted songs');
  assert.equal((await runFit('拟合b50 ult')).total, 7, 'Never pad a short pool');
  assert.ok((await runFit('拟合b50 WE')).selected.every(r => r.level_index === 5));
  assert.ok((await runFit('拟合b50')).selected.some(r => r.level_index === 2), 'No stale difficulty in a reused tab');
}

console.log('5. All QQ bot drift-resistance & fitted ds/fs end-to-end command checks PASS!');

// 6. v315: Public constant/fitted R2 cache revision tagging & auto-invalidation on fitted/epoch updates
const fit15Spec = { kind: 'constants', region: 'cn', version: 24527, level: '15', fittedMode: 'hyb' };
ctx.applyFittedConstants188({ v: 221, date: '2026-12-06', count: 2640, m: { '100:3': [1500, 1500, 1500] }, src: {} });
const revDay1 = await ctx.qq150PublicRevTag(fit15Spec);
assert.match(revDay1, /^[a-f0-9]{12}$/, 'qq150PublicRevTag must return 12-hex revision tag');
ctx.applyFittedConstants188({ v: 221, date: '2026-12-12', count: 2651, m: { '2869:3': [1534, 1519, 1524] }, src: {} });
const revDay2 = await ctx.qq150PublicRevTag(fit15Spec);
assert.notEqual(revDay1, revDay2, 'Fitted constant table rev tag MUST change when daily fitted table refreshes');

const r2HitEnv = {
  PUBLIC_ORIGIN: 'https://deepchuni.test',
  QQ_BOT_TEST_RENDER: '1',
  SOCIAL_IMAGES: {
    async head(key) {
      if (key === 'qqbot-constants/fitted-v221/fit-hyb-cn-15-all.jpg') {
        return { size: 12345, customMetadata: { total: '30', rev: revDay1 } };
      }
      return null;
    }
  }
};
const staleRes = await ctx.qq149Render(r2HitEnv, fit15Spec);
assert.ok(staleRes.bytes, 'Stale R2 object with old revDay1 MUST miss cache and re-render under revDay2');

r2HitEnv.SOCIAL_IMAGES = {
  async head(key) {
    if (key === 'qqbot-constants/fitted-v221/fit-hyb-cn-15-all.jpg') {
      return { size: 12345, customMetadata: { total: '31', rev: revDay2 } };
    }
    return null;
  }
};
const freshHit = await ctx.qq149Render(r2HitEnv, fit15Spec);
assert.equal(freshHit.bytes, undefined, 'Fresh R2 object with matching revDay2 MUST hit cache');
assert.equal(freshHit.constantFile, 'fit-hyb-cn-15-all.jpg');
assert.equal(freshHit.constantRev, revDay2);
const r2Target = ctx.qq255ResolveR2Target(r2HitEnv, freshHit);
assert.equal(r2Target.url, `https://deepchuni.test/api/qq-bot/constant-image/fit-hyb-cn-15-all.jpg?v=${revDay2}`);
assert.equal(r2Target.customMetadata.rev, revDay2);
console.log('6. v315 fitted constant cache rev invalidation & ?v= busting PASS:', revDay1, '->', revDay2);
