import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';

const domainSrc = await fs.readFile('src/domain.js', 'utf8');
const levelExportSrc = await fs.readFile('src/level-export99.js', 'utf8');
const shareExportSrc = await fs.readFile('src/board-art.js', 'utf8') + '\n' + await fs.readFile('src/share-export.js', 'utf8');

const drawnTexts = [];
const mockGrad = { addColorStop() {} };
const mockCtx = {
 save() {},
 restore() {},
 scale() {},
 fillRect() {},
 beginPath() {},
 moveTo() {},
 lineTo() {},
 arcTo() {},
 arc() {},
 closePath() {},
 roundRect() {},
 clip() {},
 fill() {},
 stroke() {},
 drawImage() {},
 measureText: s => ({ width: String(s).length * 10 }),
 fillText(text) { drawnTexts.push(String(text)); },
 strokeText() {},
 createLinearGradient: () => mockGrad,
 createRadialGradient: () => mockGrad
};

const ctx = vm.createContext({
 console,
 COLORS: ['#39ab6d', '#e9a82d', '#e65a67', '#9b50cd', '#272530'],
 chartKey: r => r.id + ':' + r.level_index,
 document: {
  createElement(tag) {
   assert.equal(tag, 'canvas');
   return { width: 0, height: 0, getContext: () => mockCtx };
  }
 },
 shareExportLoadAssets: async () => {
  const map = new Map();
  map.missingJackets103 = [];
  return map;
 }
});

vm.runInContext(domainSrc + '\n' + shareExportSrc + '\n' + levelExportSrc, ctx);
const run = expr => vm.runInContext(expr, ctx);

// Fixture covering all 5 ordinary difficulties (0..4) + WE (5) + played & unplayed + duplicate + multiple levels
const rows = [
 // Lv 14+: BAS(0), ADV(1), EXP(2), MAS(3), ULT(4), WE(5)
 { id: 101, level_index: 0, level: '14+', constant: 14.5, score: 1005000, played: true, full_combo: 'fullcombo', title: 'Bas Played' },
 { id: 102, level_index: 0, level: '14+', constant: 14.5, score: null, played: false, full_combo: null, title: 'Bas Unplayed' },
 { id: 103, level_index: 1, level: '14+', constant: 14.6, score: 1008000, played: true, full_combo: 'alljustice', title: 'Adv Played' },
 { id: 104, level_index: 1, level: '14+', constant: 14.6, score: null, played: false, full_combo: null, title: 'Adv Unplayed' },
 { id: 105, level_index: 2, level: '14+', constant: 14.7, score: 1009500, played: true, full_combo: 'alljustice', title: 'Exp Played' },
 { id: 106, level_index: 2, level: '14+', constant: 14.7, score: null, played: false, full_combo: null, title: 'Exp Unplayed' },
 { id: 107, level_index: 3, level: '14+', constant: 14.8, score: 1009200, played: true, full_combo: 'fullcombo', title: 'Mas Played 1' },
 { id: 107, level_index: 3, level: '14+', constant: 14.8, score: null, played: false, full_combo: null, title: 'Mas Played 1 Dup Unplayed' },
 { id: 108, level_index: 3, level: '14+', constant: 14.9, score: null, played: false, full_combo: null, title: 'Mas Unplayed' },
 { id: 109, level_index: 4, level: '14+', constant: 14.9, score: 1007800, played: true, full_combo: null, title: 'Ult Played' },
 { id: 110, level_index: 4, level: '14+', constant: 14.8, score: null, played: false, full_combo: null, title: 'Ult Unplayed' },
 { id: 111, level_index: 5, level: '14+', constant: 14.9, score: 1010000, played: true, full_combo: 'alljusticecritical', title: 'WE Ignored' },
 // Another level (13+) to test grade isolation and all-score ordering
 { id: 201, level_index: 2, level: '13+', constant: 13.7, score: 1001000, played: true, full_combo: null, title: 'Lv13+ Exp Played' },
 { id: 202, level_index: 3, level: '13+', constant: 13.9, score: 1009900, played: true, full_combo: 'alljustice', title: 'Lv13+ Mas Played' },
 { id: 203, level_index: 4, level: '13+', constant: 13.8, score: null, played: false, full_combo: null, title: 'Lv13+ Ult Unplayed' }
];
ctx.rows = rows;
const snapshot = JSON.stringify(rows);

// 1. Default (no opts): returns all 5 ordinary difficulties + both played & unplayed, identical to legacy behavior
const defaultSel = run('levelExportSelection99(rows, "14+")');
const defaultRows = defaultSel.groups.flatMap(g => g.rows);
assert.equal(defaultRows.length, 10, 'default must include all 10 unique ordinary charts in Lv 14+ (excluding WE)');
assert.equal(defaultSel.levelCounts.total, 10);
assert.equal(defaultSel.levelCounts.played, 5);
assert.equal(defaultSel.playedOnly, false);
assert.deepEqual(Array.from(defaultSel.difficulties), [0, 1, 2, 3, 4]);
assert.equal(defaultSel.label, 'LEVEL 14+ · 分数列表');
assert.ok(defaultRows.some(r => r.played === false), 'default must retain unplayed charts');
assert.ok(!defaultRows.some(r => r.level_index === 5), 'WE must never be included');

// Passing null difficulties matches default behavior
const nullDiffSel = run('levelExportSelection99(rows, "14+", { playedOnly: false, difficulties: null })');
assert.equal(nullDiffSel.levelCounts.total, 10);
assert.equal(nullDiffSel.label, 'LEVEL 14+ · 分数列表');

// 2. playedOnly: true strictly removes all unplayed charts across all 5 difficulties
const playedOnlySel = run('levelExportSelection99(rows, "14+", { playedOnly: true })');
const playedOnlyRows = playedOnlySel.groups.flatMap(g => g.rows);
assert.equal(playedOnlyRows.length, 5);
assert.equal(playedOnlySel.levelCounts.total, 5);
assert.equal(playedOnlySel.levelCounts.played, 5);
assert.equal(playedOnlySel.playedOnly, true);
assert.deepEqual(Array.from(playedOnlySel.difficulties), [0, 1, 2, 3, 4]);
assert.ok(playedOnlyRows.every(r => r.played !== false && Number.isInteger(r.score)));
assert.deepEqual(Array.from(playedOnlyRows, r => r.id).sort((a, b) => a - b), [101, 103, 105, 107, 109]);
assert.equal(playedOnlySel.label, 'LEVEL 14+ · 仅已游玩');

// 3. Multi-select difficulties: [3, 4] (MAS + ULT) returns BOTH MAS and ULT, strictly excluding BAS/ADV/EXP
const masUltSel = run('levelExportSelection99(rows, "14+", { difficulties: [3, 4] })');
const masUltRows = masUltSel.groups.flatMap(g => g.rows);
assert.equal(masUltRows.length, 4, 'MAS(107,108) + ULT(109,110) must all be present');
assert.equal(masUltSel.levelCounts.total, 4);
assert.equal(masUltSel.levelCounts.played, 2);
assert.deepEqual(Array.from(masUltSel.difficulties), [3, 4]);
assert.ok(masUltRows.some(r => r.level_index === 3), 'must include MAS charts');
assert.ok(masUltRows.some(r => r.level_index === 4), 'must include ULT charts');
assert.ok(masUltRows.every(r => r.level_index === 3 || r.level_index === 4), 'must exclude BAS/ADV/EXP/WE');
assert.deepEqual(Array.from(masUltRows, r => r.id).sort((a, b) => a - b), [107, 108, 109, 110]);
assert.equal(masUltSel.label, 'LEVEL 14+ · MAS+ULT · 分数列表');

// 4. Combined filter: difficulties: [2, 3] + playedOnly: true
const combinedSel = run('levelExportSelection99(rows, "14+", { difficulties: [2, 3], playedOnly: true })');
const combinedRows = combinedSel.groups.flatMap(g => g.rows);
assert.equal(combinedRows.length, 2);
assert.equal(combinedSel.levelCounts.total, 2);
assert.equal(combinedSel.levelCounts.played, 2);
assert.equal(combinedSel.playedOnly, true);
assert.deepEqual(Array.from(combinedSel.difficulties), [2, 3]);
assert.deepEqual(Array.from(combinedRows, r => r.id).sort((a, b) => a - b), [105, 107]);
assert.ok(combinedRows.every(r => (r.level_index === 2 || r.level_index === 3) && r.played !== false && Number.isInteger(r.score)));
assert.equal(combinedSel.label, 'LEVEL 14+ · EXP+MAS · 仅已游玩');
assert.ok(combinedSel.label.includes('EXP+MAS'));
assert.ok(combinedSel.label.includes('仅已游玩'));

// 5. Empty difficulties: [] safely returns 0 charts without throwing
const emptyDiffSel = run('levelExportSelection99(rows, "14+", { difficulties: [] })');
assert.equal(emptyDiffSel.groups.length, 0);
assert.equal(emptyDiffSel.levelCounts.total, 0);
assert.equal(emptyDiffSel.levelCounts.played, 0);
assert.deepEqual(Array.from(emptyDiffSel.difficulties), []);

// 6. All-levels score-order mode with multi-select + playedOnly
const allScoreCombined = run('levelExportSelection99(rows, "all-score-desc", { difficulties: [3, 4], playedOnly: true })');
const allScoreRows = allScoreCombined.groups.flatMap(g => g.rows);
assert.deepEqual(Array.from(allScoreRows, r => r.id), [202, 107, 109]);
assert.equal(allScoreCombined.levelCounts.total, 3);
assert.equal(allScoreCombined.levelCounts.played, 3);
assert.equal(allScoreCombined.label, '全部等级 · MAS+ULT · 分数降序 · 仅已游玩');

// Invalid / WE values inside difficulties array are sanitized safely
const sanitizedSel = run('levelExportSelection99(rows, "14+", { difficulties: [4, 5, -1, "", null, "3"] })');
assert.deepEqual(Array.from(sanitizedSel.difficulties), [3, 4]);
assert.equal(sanitizedSel.levelCounts.total, 4);

// 7. levelExportRender99 handles 0-chart models safely without crashing
for (const [caseName, modelExpr, expectedMsg] of [
 ['filtered-zero', '({ ...levelExportSelection99(rows, "13+", { difficulties: [4], playedOnly: true }), theme: "xvx", board: "none", name: "Tester", region: "jp", versionName: "X-VERSE-X", date: "2026/11/25" })', '当前筛选条件下没有可导出的谱面'],
 ['empty-diffs', '({ ...levelExportSelection99(rows, "14+", { difficulties: [] }), theme: "paradiselost", board: "none", name: "Tester", region: "jp", versionName: "X-VERSE-X", date: "2026/11/25" })', '请至少勾选一个难度']
]) {
 drawnTexts.length = 0;
 ctx.emptyModel = run(modelExpr);
 const canvas = await run('levelExportRender99(emptyModel, "hd")');
 assert.ok(canvas.width > 0 && canvas.height > 0, `${caseName} must produce valid canvas dimensions`);
 assert.ok(drawnTexts.includes(expectedMsg), `${caseName} must render empty notice "${expectedMsg}", got: ${JSON.stringify(drawnTexts)}`);
}

// 8. Input array is never mutated
assert.equal(JSON.stringify(rows), snapshot, 'input rows must never be mutated');

// 9. v316: Multi-select Song Genre & Song Version filtering for BOTH Score List & Constant Table
ctx.gvRows = [
 { id: 301, level_index: 3, level: '15', constant: 15.2, score: 1008500, played: true, full_combo: 'fullcombo', title: 'Orig XVX', genre: 'ORIGINAL', songVersion: 24500, version: 24500 },
 { id: 302, level_index: 3, level: '15', constant: 15.1, score: 1007600, played: true, full_combo: null, title: 'Gekimai VERSE', genre: 'ゲキマイ', songVersion: 23000, version: 23000 },
 { id: 303, level_index: 4, level: '15', constant: 15.3, score: null, played: false, full_combo: null, title: 'Touhou STAR ULT-in-XV', genre: '東方Project', songVersion: 12000, chartVersion: 24000, version: 24000 },
 { id: 304, level_index: 3, level: '15', constant: 15.0, score: 1009100, played: true, full_combo: 'alljustice', title: 'Pops LUMINOUS', genre: 'POPS & ANIME', songVersion: 22000, version: 22000 },
 { id: 305, level_index: 3, level: '15', constant: 15.4, score: null, played: false, full_combo: null, title: 'Orig MATE', genre: '原创', songVersion: 25000, version: 25000 }
];
const lvMultiGenre = run('levelExportSelection99(gvRows, "15", { genres: ["original", "gekimai"] })');
assert.deepEqual(Array.from(lvMultiGenre.groups.flatMap(g => g.rows), r => r.id).sort((a, b) => a - b), [301, 302, 305], 'Score List multi-select genre must match both EN/CN canonical aliases');
const ctMultiVer = run('constTableSelection126(gvRows, "15", { songVersions: [24500, 12000] })');
assert.deepEqual(Array.from(ctMultiVer.groups.flatMap(g => g.rows), r => r.id).sort((a, b) => a - b), [301, 303], 'Constant Table multi-select songVersion matches song debut version including ULT charts');
const ctCombinedGV = run('constTableSelection126(gvRows, "15", { genres: ["original", "touhou"], songVersions: [25000, 12000] })');
assert.deepEqual(Array.from(ctCombinedGV.groups.flatMap(g => g.rows), r => r.id).sort((a, b) => a - b), [303, 305], 'Constant Table combines multi-select genre AND multi-select songVersion');
const lvAll7Genres = run('levelExportSelection99(gvRows, "15", { genres: ["pops_anime","niconico","touhou","variety","irodorimidori","gekimai","original"] })');
assert.deepEqual(Array.from(lvAll7Genres.genres), [], 'Selecting all 7 canonical genres normalizes cleanly to unfiltered []');
assert.equal(lvAll7Genres.levelCounts.total, 5);
const ctZeroGV = run('constTableSelection126(gvRows, "15", { genres: ["irodorimidori"], songVersions: [24500] })');
assert.equal(ctZeroGV.groups.length, 0);
assert.equal(ctZeroGV.levelCounts.total, 0);

console.log('PASS v143-level-export-filters: default compatibility, playedOnly, multi-select MAS+ULT, combined EXP+MAS+playedOnly, empty difficulties, all-score ordering, 0-chart canvas render safety, and v316 multi-select genre/version filtering.');
