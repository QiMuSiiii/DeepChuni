// 定数表（含/不含我的成绩）的「排列」：按定数分组（默认）或不分组，含成绩时可按分数升序。
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';

const src = ['src/domain.js', 'src/share-export.js', 'src/level-export99.js'];
const code = (await Promise.all(src.map(f => fs.readFile(f, 'utf8')))).join('\n');
const ctx = vm.createContext({ console, chartKey: r => r.id + ':' + r.level_index });
vm.runInContext(code, ctx);
// 结果来自 vm 沙箱，转成本 realm 的普通对象再比较。
const run = expr => JSON.parse(JSON.stringify(vm.runInContext(expr, ctx)));

ctx.rows = [
 { id: 1, level_index: 3, level: '14+', constant: 14.5, score: 1007000, played: true, title: 'A' },
 { id: 2, level_index: 3, level: '14+', constant: 14.9, score: 1009500, played: true, title: 'B' },
 { id: 3, level_index: 2, level: '14+', constant: 14.5, score: 1000000, played: true, title: 'C' },
 { id: 4, level_index: 4, level: '14+', constant: 14.7, score: null, played: false, title: 'D' },
 { id: 5, level_index: 3, level: '15', constant: 15.0, score: 1008000, played: true, title: 'E' }
];
const ids = sel => sel.groups.flatMap(g => g.rows.map(r => r.id));

// 默认按定数分组、组内分数降序，与旧版一致。
const grouped = run('levelExportSelection99(rows, "14+")');
assert.equal(grouped.grouping, 'const');
assert.deepEqual(grouped.groups.map(g => g.label), ['14.9', '14.7', '14.5']);
assert.deepEqual(ids(grouped), [2, 4, 1, 3]);
assert.ok(!grouped.label.includes('不分组'));

// 不分组：一组「全部」，已游玩在前按分数降序，未游玩垫底。
const flat = run('levelExportSelection99(rows, "14+", { grouping: "none" })');
assert.equal(flat.grouping, 'none');
assert.equal(flat.groups.length, 1);
assert.equal(flat.groups[0].label, '全部');
assert.equal(flat.groups[0].wide, true);
assert.deepEqual(ids(flat), [2, 1, 3, 4]);
assert.match(flat.label, /不分组/);

// 分数升序在分组与不分组下都生效，未游玩仍在最后。
assert.deepEqual(ids(run('levelExportSelection99(rows, "14+", { grouping: "none", ascending: true })')), [3, 1, 2, 4]);
const ascGrouped = run('levelExportSelection99(rows, "14+", { ascending: true })');
assert.deepEqual(ascGrouped.groups.find(g => g.label === '14.5').rows.map(r => r.id), [3, 1]);
assert.match(ascGrouped.label, /分数升序/);

// 全部等级（分数排序分页）固定不分组。
const all = run('levelExportSelection99(rows, "all-score-desc", { grouping: "const" })');
assert.equal(all.grouping, 'none');
assert.deepEqual(ids(all), [2, 5, 1, 3, 4]);

// 纯定数表：不分组时按定数降序、同定数按难度降序连排。
const ct = run('constTableSelection126(rows, "14+")');
assert.deepEqual(ct.groups.map(g => g.label), ['14.9', '14.7', '14.5']);
const ctFlat = run('constTableSelection126(rows, "14+", { grouping: "none" })');
assert.equal(ctFlat.groups.length, 1);
assert.deepEqual(ids(ctFlat), [2, 4, 1, 3]);
assert.match(ctFlat.label, /定数表 · 不分组$/);

// 未知取值回退到按定数分组。
assert.equal(run('levelExportSelection99(rows, "14+", { grouping: "level" })').grouping, 'const');
assert.equal(run('constTableSelection126(rows, "14+", { grouping: "level" })').grouping, 'const');

console.log('PASS export-table-grouping: 按定数分组默认不变、不分组连排、分数升序、全部等级固定不分组。');
