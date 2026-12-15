import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = p => fs.readFile(path.join(root, p), 'utf8');

// ============================================================================
// 1. Exported Song Cards: Softened Eye-Friendly Light Themes (Dark & Mystery Intact)
// ============================================================================
{
  const shareSrc = await read('src/share-export.js');
  const ctx = vm.createContext({ Math, Number, String, Array, Object, Set, Map, RegExp, JSON, console });
  // Load theme definitions up to shareExportThemeSpec108
  const themeEnd = shareSrc.indexOf('function shareExportSolidColor108');
  assert.ok(themeEnd > 0, 'shareExportSolidColor108 marker must exist');
  vm.runInContext(shareSrc.slice(0, themeEnd) + '\nglobalThis.__THEMES = SHARE_EXPORT_THEMES108;', ctx);
  const themes = ctx.__THEMES;
  const lightThemes = ['xvx', 'mate', 'luminous', 'sun', 'new', 'crystal', 'amazon', 'air'];
  for (const id of lightThemes) {
    const t = themes[id];
    assert.ok(t, `Theme ${id} must exist`);
    assert.ok(!/rgba\(\s*255\s*,\s*255\s*,\s*255\b/.test(t.cardBg), `${id}.cardBg should not be glaring pure white`);
    assert.ok(!/rgba\(\s*255\s*,\s*255\s*,\s*255\b/.test(t.cardBgTop), `${id}.cardBgTop should not be glaring pure white`);
  }
  assert.equal(themes.paradiselost.isDark, true);
  assert.equal(themes.star.isDark, true);
  assert.equal(themes.origin.isDark, true);
  assert.equal(themes.mystery.isMystery, true);
  assert.ok(!shareSrc.includes("ctx.fillStyle=t.isDark?'rgba(15,23,42,0.92)':'rgba(255,255,255,0.96)'"), 'Social vertical cards should use softened theme card gradient');
}

// ============================================================================
// 2. Combo Parser + Creator Search + Ascending Sort + Live Admin Audit Overrides
// ============================================================================
{
  const domainSrc = await read('src/domain.js');
  const creatorSrc = await read('src/creator-search103.js');
  const f107Src = await read('src/features107.js');
  const sampleRows = [
    { id: 101, title: 'Song Takanashi Direct', artist: 'A1', note_designer: '小鳥遊さん', genre: 'ORIGINAL', version: 24000, chartVersion: 24000, level_index: 3, level: '15', constant: 15.0, score: 1008500, played: true, rating: 17.10, deleted: false },
    { id: 102, title: 'Song Takanashi Phoenix', artist: 'A2', note_designer: 'Phoenix', genre: 'ORIGINAL', version: 24000, chartVersion: 24000, level_index: 3, level: '15+', constant: 15.5, score: 1007500, played: true, rating: 17.50, deleted: false },
    { id: 103, title: 'Song Takanashi OpHx', artist: 'A3', note_designer: 'Op.hx', genre: 'ORIGINAL', version: 24000, chartVersion: 24000, level_index: 3, level: '14+', constant: 14.8, score: 1006000, played: true, rating: 16.40, deleted: false },
    { id: 104, title: 'Song Minimi Direct', artist: 'A4', note_designer: 'ミニミライト', genre: 'ORIGINAL', version: 24000, chartVersion: 24000, level_index: 3, level: '14+', constant: 14.9, score: 1009000, played: true, rating: 17.05, deleted: false },
    { id: 105, title: 'Song Minimi Twinrook', artist: 'A5', note_designer: 'Twinrook', genre: 'ORIGINAL', version: 24000, chartVersion: 24000, level_index: 3, level: '15', constant: 15.2, score: 1008000, played: true, rating: 17.25, deleted: false },
    { id: 106, title: 'Song Kuroma', artist: '黒魔', note_designer: 'Someone', genre: 'ORIGINAL', version: 24000, chartVersion: 24000, level_index: 3, level: '14', constant: 14.2, score: 1008500, played: true, rating: 16.30, deleted: false },
    { id: 107, title: 'Song Hangneil', artist: 'TJ.hangneil', note_designer: 'Someone', genre: 'ORIGINAL', version: 24000, chartVersion: 24000, level_index: 3, level: '15+', constant: 15.6, score: 1007800, played: true, rating: 17.63, deleted: false },
    { id: 108, title: 'Song Violetta', artist: 'A8', note_designer: 'CODE:Violetta', genre: 'ORIGINAL', version: 24000, chartVersion: 24000, level_index: 3, level: '15', constant: 15.1, score: 1008900, played: true, rating: 17.24, deleted: false },
    { id: 109, title: 'Song Masaki', artist: 'MASAKI（ZUNTATA）', note_designer: 'Someone', genre: 'ORIGINAL', version: 24000, chartVersion: 24000, level_index: 4, level: '15', constant: 15.0, score: 1008000, played: true, rating: 17.05, deleted: false },
    { id: 110, title: 'Song CustomAdminCharter', artist: 'A10', note_designer: 'MysteryNewCharterXYZ', genre: 'ORIGINAL', version: 24000, chartVersion: 24000, level_index: 3, level: '14+', constant: 14.7, score: 1008200, played: true, rating: 16.77, deleted: false }
  ];
  const ctx = vm.createContext({
    Math, Number, String, Boolean, Array, Object, Set, Map, WeakMap, RegExp, Intl, JSON, console, Date,
    window: {},
    document: { getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], addEventListener: () => {}, body: { dataset: {} }, documentElement: { dataset: {} } },
    addEventListener: () => {},
    location: { href: 'https://deepchuni.xyz/', pathname: '/' },
    localStorage: { getItem: () => null, setItem: () => {} },
    $: () => null, $$: () => [],
    rows: sampleRows,
    libraryRegion: 'cn',
    constantVersion: 24527,
    DIFF: ['BASIC', 'ADVANCED', 'EXPERT', 'MASTER', 'ULTIMA'],
    RANKS: [['sssp', 1009000, 'SSS+'], ['sss', 1007500, 'SSS'], ['ssp', 1005000, 'SS+'], ['ss', 1000000, 'SS']],
    normalizedAliasText: v => String(v || '').normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{S}]+/gu, ''),
    ratingScope: () => ({ version: 24500, newVersions: [24500] }),
    ratingUnits: v => Math.floor(Math.max(0, v || 0) * 100 + 1e-7),
    isFullChain: v => Boolean(v),
    searchMatch: () => false
  });
  ctx.globalThis = ctx;
  ctx.window = ctx;
  vm.runInContext(domainSrc, ctx);
  vm.runInContext(creatorSrc, ctx);
  vm.runInContext(f107Src, ctx);

  const dc = ctx.DeepChuni107;
  assert.ok(dc, 'DeepChuni107 API must exist');

  // A. "小鸟游20" must NOT strip '鸟' as SSS!
  dc.parseComboCommand('小鸟游20');
  let res = dc.computeComboB50Rows(sampleRows, { region: 'cn', version: 24527 });
  let lbl = dc.comboSummaryLabel();
  assert.ok(lbl.includes('谱师/曲师: 小鸟游'), `Expected 小鸟游 in label, got: ${lbl}`);
  assert.ok(lbl.includes('完整 20 首'), `Expected 20 首 in label, got: ${lbl}`);
  assert.ok(!lbl.includes('SSS'), `小鸟游20 must not trigger SSS achievement, got: ${lbl}`);
  assert.equal(res.length, 3, '小鸟游20 must match all 3 Takanashi charts (direct + Phoenix + Op.hx)');
  assert.deepEqual([...res.map(r => r.id)], [102, 101, 103]);

  // B. "小鸟游 鸟20" keeps designer='小鸟游' AND ach='sss'
  dc.parseComboCommand('小鸟游 鸟20');
  res = dc.computeComboB50Rows(sampleRows, { region: 'cn', version: 24527 });
  lbl = dc.comboSummaryLabel();
  assert.ok(lbl.includes('谱师/曲师: 小鸟游'), `Got: ${lbl}`);
  assert.ok(lbl.includes('SSS'), `Expected SSS in label, got: ${lbl}`);
  assert.ok(lbl.includes('完整 20 首'), `Got: ${lbl}`);
  assert.equal(res.length, 2, '小鸟游 鸟20 filters out 1006000 chart (#103)');

  // C. "小鳥遊さん20 升序" must strip 升序, extract 20, match ALL pen names, AND sort ascending!
  dc.parseComboCommand('小鳥遊さん20 升序');
  res = dc.computeComboB50Rows(sampleRows, { region: 'cn', version: 24527 });
  lbl = dc.comboSummaryLabel();
  assert.ok(lbl.includes('谱师/曲师: 小鳥遊さん'), `Got: ${lbl}`);
  assert.ok(lbl.includes('升序'), `Summary label should reflect 升序, got: ${lbl}`);
  assert.ok(lbl.includes('完整 20 首'), `Got: ${lbl}`);
  assert.equal(res.length, 3, '小鳥遊さん20 升序 must match ALL pen names (not just literal 小鳥遊)');
  assert.deepEqual([...res.map(r => r.id)], [103, 101, 102], '升序 must sort lowest rating first');

  // D. "323", "323 20", "32320", "三二三20" all match ミニミライト + Twinrook!
  for (const [cmd, wantLim] of [['323', 50], ['323 20', 20], ['32320', 20], ['三二三20', 20]]) {
    dc.parseComboCommand(cmd);
    res = dc.computeComboB50Rows(sampleRows, { region: 'cn', version: 24527 });
    assert.ok(dc.comboSummaryLabel().includes(`完整 ${wantLim} 首`), `${cmd} limit label: ${dc.comboSummaryLabel()}`);
    assert.equal(res.length, 2, `${cmd} must match both ミニミライト & Twinrook`);
  }

  // E. Other single-char trap creators: 红牛20, 黑魔20, 紫罗兰20, masaki20
  dc.parseComboCommand('红牛20');
  assert.ok(!dc.comboSummaryLabel().includes('EXP'), `红牛20 must not trigger EXP: ${dc.comboSummaryLabel()}`);
  assert.equal(dc.computeComboB50Rows(sampleRows, { region: 'cn', version: 24527 }).length, 1);

  dc.parseComboCommand('黑魔20');
  assert.ok(!dc.comboSummaryLabel().includes('ULT'), `黑魔20 must not trigger ULT: ${dc.comboSummaryLabel()}`);
  assert.equal(dc.computeComboB50Rows(sampleRows, { region: 'cn', version: 24527 }).length, 1);

  dc.parseComboCommand('紫罗兰20');
  assert.ok(!dc.comboSummaryLabel().includes('MAS'), `紫罗兰20 must not trigger MAS: ${dc.comboSummaryLabel()}`);
  assert.equal(dc.computeComboB50Rows(sampleRows, { region: 'cn', version: 24527 }).length, 1);

  dc.parseComboCommand('masaki20');
  assert.ok(!dc.comboSummaryLabel().includes('MAS'), `masaki must not trigger mas difficulty: ${dc.comboSummaryLabel()}`);
  assert.equal(dc.computeComboB50Rows(sampleRows, { region: 'cn', version: 24527 }).length, 1);

  // F. LIVE Admin Alias Audit Override (including trap chars 红/鸟/黑!) takes effect IMMEDIATELY!
  ctx.applyCreatorAliasOverrides222({
    items: {
      'custom:designer:live1': {
        role: 'designer',
        name: 'MysteryNewCharterXYZ',
        identities: ['MysteryNewCharterXYZ'],
        aliases: ['红鸟新谱师', '黑猫测试']
      }
    }
  });
  dc.parseComboCommand('红鸟新谱师20 升序');
  lbl = dc.comboSummaryLabel();
  assert.ok(lbl.includes('谱师/曲师: 红鸟新谱师'), `Got: ${lbl}`);
  assert.ok(!lbl.includes('SSS'), `Live admin alias containing 鸟 must be protected from SSS: ${lbl}`);
  assert.ok(!lbl.includes('EXP'), `Live admin alias containing 红 must be protected from EXP: ${lbl}`);
  assert.ok(lbl.includes('升序'), `Expected 升序: ${lbl}`);
  res = dc.computeComboB50Rows(sampleRows, { region: 'cn', version: 24527 });
  assert.equal(res.length, 1, 'Live admin-added designer alias must match immediately');
  assert.equal(res[0].id, 110);
}

// ============================================================================
// 3. render-client.js 409 ASSET_REV_MISMATCH Fallback Must Propagate Real Error
// ============================================================================
{
  const rcSrc = await read('src/render-client.js');
  const regSrc = await read('src/render-registry.js');
  class AppError extends Error {
    constructor(msg, status = 400, code = '') { super(msg); this.status = status; this.code = code; }
  }
  let callCount = 0;
  let capturedBody = null;
  const fakeFetch = async (_url, opts) => {
    callCount++;
    if (opts?.body) {
      const raw = Buffer.from(opts.body);
      const text = opts.headers?.['Content-Encoding'] === 'gzip'
        ? (await import('node:zlib')).gunzipSync(raw).toString('utf8')
        : raw.toString('utf8');
      capturedBody = JSON.parse(text);
    }
    if (callCount === 1) {
      return new Response(JSON.stringify({ code: 'ASSET_REV_MISMATCH', error: 'mismatch' }), { status: 409, headers: { 'Content-Type': 'application/json' } });
    }
    return new Response(JSON.stringify({ code: 'RENDER_EXECUTION_FAILED', error: 'page.evaluate: Error: 没有符合分表条件的成绩\n    at qq150BrowserRender (http://127.0.0.1/render-bundle.js:1:1)' }), { status: 500, headers: { 'Content-Type': 'application/json' } });
  };
  const ctx = vm.createContext({
    Math, Number, String, Boolean, Array, Object, Set, Map, Date, JSON, Promise, Uint8Array, TextEncoder, TextDecoder,
    URL, Response, AbortSignal, setTimeout, btoa, atob, console,
    crypto: globalThis.crypto,
    fetch: fakeFetch,
    AppError,
    BUILD_INFO: { renderRevision: 'testrev1234567890' }
  });
  vm.runInContext(regSrc + '\n' + rcSrc, ctx);
  const sampleOv = { items: { 'designer:3': { role: 'designer', name: 'アミノハバキリ', identities: ['アミノハバキリ'], aliases: ['哈八基米'] } } };
  await assert.rejects(
    () => ctx.renderViaRemoteService(
      { RENDER_SERVICE_URL: 'https://render.example', RENDER_SHARED_SECRET: 'secret123' },
      { spec: { kind: 'combo', command: '哈八基米30 升序' }, account: { scores: [] }, creatorOverrides: sampleOv },
      { expectedAssetRev: 'rev-old' }
    ),
    err => err.message === '没有符合分表条件的成绩' && err.status === 500
  );
  assert.equal(callCount, 2, 'Should have retried once without expectedAssetRev and unwrapped Playwright error message');
  assert.deepEqual(capturedBody?.creatorOverrides, sampleOv, 'renderViaRemoteService MUST forward creatorOverrides to HK render-node');
}

// ============================================================================
// 4. QQ Bot 【随机企鹅】 Command Parsing, Bare Group, Outfit Generation & Caption
// ============================================================================
{
  const { default: worker } = await import('../worker/index.js');
  assert.ok(worker, 'Built worker/index.js must load cleanly');
  const regSrc = await read('src/render-registry.js');
  const qq132Src = await read('src/qqbot132.js');
  const qq149Src = await read('src/qqbot149.js');
  const wardrobe = JSON.parse(await read('src/penguin-wardrobe244.json'));
  const domainSrc = await read('src/domain.js');
  const ctx = vm.createContext({
    Math, Number, String, Boolean, Array, Object, Set, Map, RegExp, Date, JSON, Promise, Uint8Array, Uint32Array, TextEncoder, TextDecoder,
    btoa, atob, console,
    crypto: globalThis.crypto,
    BUILD_INFO: { version: 'v329', renderRevision: 'revtest0000000001' },
    ASSETS: { 'penguin-wardrobe244': { type: 'application/json', b64: Buffer.from(JSON.stringify(wardrobe)).toString('base64') } }
  });
  vm.runInContext(domainSrc + '\n' + regSrc + '\n' + qq132Src + '\n' + qq149Src.replace(/\bexport\s+(?=(?:async\s+)?function\b)/g, ''), ctx);

  // Command parsing
  assert.deepEqual({ ...ctx.qq132Parse('随机企鹅') }, { name: 'random_penguin', input: '' });
  assert.deepEqual({ ...ctx.qq132Parse('随企鹅 神秘') }, { name: 'random_penguin', input: '神秘' });
  assert.deepEqual({ ...ctx.qq132Parse('企鹅换装 主题:mate') }, { name: 'random_penguin', input: '主题:mate' });
  assert.deepEqual({ ...ctx.qq132Parse('随机 14') }, { name: 'random', input: '14' });

  // Bare group allowlist (must allow 随机企鹅, must NOT hijack bare 企鹅)
  assert.ok(ctx.qq195AllowBareGroup('随机企鹅', { name: 'random_penguin', input: '' }));
  assert.ok(ctx.qq195AllowBareGroup('随机企鹅 mate', { name: 'random_penguin', input: 'mate' }));
  assert.equal(ctx.qq132Parse('企鹅'), null, 'Bare 企鹅 must not trigger random_penguin');

  // Random 7-slot generation
  const picked = ctx.qq244PickRandomPenguin(wardrobe);
  assert.equal(picked.parts.length, 7);
  for (const part of picked.parts) {
    assert.ok(Number.isFinite(part.id) && part.id > 0);
    assert.notEqual(part.id, wardrobe.defaults[part.key], `Random penguin slot ${part.key} should pick non-default item`);
    assert.ok(part.name && part.name.length > 0);
  }

  // Command dispatch & caption (no bot cross-trigger text)
  const cmdRes = await ctx.qq132Command({}, { group: true, recipient: 'g1', sender: 'u1' }, { name: 'random_penguin', input: '神秘' });
  assert.equal(cmdRes?.__qq149Image, true);
  assert.equal(cmdRes?.spec?.kind, 'random-penguin');
  assert.equal(cmdRes?.spec?.theme, 'mystery');
  assert.equal(cmdRes?.spec?.parts?.length, 7);
  assert.equal(ctx.validateRenderSpec(cmdRes.spec).ok, true);
  assert.deepEqual({ ...ctx.qq149Caption(cmdRes.spec) }, { title: '', content: '' });
}

// ============================================================================
// 5. To-Do Newly Added Pin Button TempID -> Server UUID Resolution
// ============================================================================
{
  const f105Src = await read('src/features105.js');
  assert.ok(f105Src.includes("['todo-pin','todoPin']"), 'addTodoItem105 must sync data-todo-pin in place on server ID swap');
  assert.ok(
    f105Src.includes("listHost.querySelectorAll('[data-todo-pin]').forEach(btn=>{\n   btn.onclick=()=>{\n    const id=resolveTodoServerId171(btn.dataset.todoPin);"),
    'data-todo-pin click handler must resolve tempId via resolveTodoServerId171'
  );
  assert.ok(
    f105Src.includes("const id=resolveTodoServerId171(btn.dataset.todoEditNote);"),
    'data-todo-edit-note click handler must resolve tempId via resolveTodoServerId171'
  );
  assert.ok(
    f105Src.includes("const id=resolveTodoServerId171(sel.dataset.todoTargetSel);"),
    'data-todo-target-sel handler must resolve tempId via resolveTodoServerId171'
  );
}

console.log('combo-penguin-todo-polish: ALL assertions passed!');
