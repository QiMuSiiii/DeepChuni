import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

console.log('Testing v64 OP inversion calculation and community search fixes...');

// 1. 测试 OP 倒挂计算比的是 OP 而非卷面分
const refactorSource = readFileSync('src/refactor.js', 'utf8');

assert.ok(refactorSource.includes('expOP=(exp&&Number.isFinite(exp.op)&&exp.op>0)?exp.op:0'), 'refactor.js must read exp.op');
assert.ok(refactorSource.includes('masOP=(mas&&Number.isFinite(mas.op)&&mas.op>0)?mas.op:0'), 'refactor.js must read mas.op');
assert.ok(refactorSource.includes('ultOP=(ult&&Number.isFinite(ult.op)&&ult.op>0)?ult.op:0'), 'refactor.js must read ult.op');
assert.ok(refactorSource.includes('masOP>ultOP'), 'refactor.js must check masOP > ultOP for purple-over-black');
assert.ok(refactorSource.includes('expOP>masOP'), 'refactor.js must check expOP > masOP for red-over-purple');
assert.ok(!refactorSource.includes('exp.score>masScore'), 'refactor.js must NOT compare raw score for inversion');
assert.ok(!refactorSource.includes('mas.score>ultScore'), 'refactor.js must NOT compare raw score for inversion');

// 2. 模拟运行 detectScoreInversion 逻辑
function testInversionLogic() {
  function opFixed(n, p = 3) {
    if (!Number.isFinite(n)) return '—';
    const scale = 10 ** p;
    return (Math.trunc(n * scale + Math.sign(n) * 1e-7) / scale).toFixed(p);
  }

  function isPlayerOPChart(r) { return !r.unmatched && r.level_index >= 0 && r.level_index < 5; }

  function detectScoreInversion(r, allCharts) {
    const sameSong = allCharts.filter(x => x.id === r.id && isPlayerOPChart(x));
    const exp = sameSong.find(x => x.level_index === 2), mas = sameSong.find(x => x.level_index === 3), ult = sameSong.find(x => x.level_index === 4);
    const expOP = (exp && Number.isFinite(exp.op) && exp.op > 0) ? exp.op : 0;
    const masOP = (mas && Number.isFinite(mas.op) && mas.op > 0) ? mas.op : 0;
    const ultOP = (ult && Number.isFinite(ult.op) && ult.op > 0) ? ult.op : 0;
    if (ult && masOP > 0 && masOP > ultOP) {
      if (r.level_index === 3 || r.level_index === 4) {
        const masStr = opFixed(masOP, 3), ultStr = ultOP > 0 ? ('黑 ' + opFixed(ultOP, 3)) : '黑未打';
        return { type: 'mas_over_ult', label: `紫超黑 · 紫 OP ${masStr} ＞ ${ultStr}`, short: `紫超黑 (紫 ${masStr} ＞ ${ultStr})` };
      }
    }
    if (mas && expOP > 0 && expOP > masOP) {
      if (r.level_index === 2 || r.level_index === 3) {
        const expStr = opFixed(expOP, 3), masStr = masOP > 0 ? ('紫 ' + opFixed(masOP, 3)) : '紫未打';
        return { type: 'exp_over_mas', label: `红超紫 · 红 OP ${expStr} ＞ ${masStr}`, short: `红超紫 (红 ${expStr} ＞ ${masStr})` };
      }
    }
    return null;
  }

  // 场景 A: ハートアタック (红卷面分 1009962 > 紫卷面分 1009811，但紫 OP 86.465 远大于红 OP 60)
  const heartAttackCharts = [
    { id: 101, level_index: 2, score: 1009962, op: 60.5 },
    { id: 101, level_index: 3, score: 1009811, op: 86.465 }
  ];
  assert.equal(detectScoreInversion(heartAttackCharts[1], heartAttackCharts), null, 'ハートアタック紫谱不应触发红超紫');

  // 场景 B: 最終鬼畜妹 (紫 OP 85.630 > 黑 OP 85.255)
  const flandreCharts = [
    { id: 102, level_index: 2, score: 1009962, op: 67.19 },
    { id: 102, level_index: 3, score: 1009587, op: 85.630 },
    { id: 102, level_index: 4, score: 1009006, op: 85.255 }
  ];
  const flandreInv = detectScoreInversion(flandreCharts[1], flandreCharts);
  assert.ok(flandreInv, '最終鬼畜妹紫谱应检测到紫超黑');
  assert.equal(flandreInv.short, '紫超黑 (紫 85.630 ＞ 黑 85.255)');

  // 场景 C: 同曲计入 OP 判定 (紫谱 OP 高于黑谱 OP，应判定紫谱计入 OP，黑谱不计入)
  function isChartCountedInPlayerOP(r, allCharts) {
    const key = x => `${x.id}:${x.level_index}`;
    const sameSong = allCharts.filter(x => x.id === r.id && isPlayerOPChart(x) && !x.opLocked);
    if (sameSong.length <= 1) return true;
    const playedCharts = sameSong.filter(x => Number.isFinite(x.op) && x.op > 0);
    if (playedCharts.length > 0) {
      const bestEarned = playedCharts.slice().sort((a, b) => (b.op - a.op) || (b.level_index - a.level_index))[0];
      return key(bestEarned) === key(r);
    }
    const maxChart = sameSong.slice().sort((a, b) => ((b.maxOp || 0) - (a.maxOp || 0)) || ((b.level_index || 0) - (a.level_index || 0)))[0];
    return maxChart && key(maxChart) === key(r);
  }

  assert.equal(isChartCountedInPlayerOP(flandreCharts[1], flandreCharts), true, '最终鬼畜妹紫谱OP高于黑谱，应计入玩家OP(不置灰)');
  assert.equal(isChartCountedInPlayerOP(flandreCharts[2], flandreCharts), false, '最终鬼畜妹黑谱OP低于紫谱，不计入玩家OP(置灰)');
}
testInversionLogic();

// 3. 测试 features.js 群体样本搜索与过滤脱离全局污染
const featuresSource = readFileSync('src/features.js', 'utf8');
assert.ok(featuresSource.includes('searchMatch(r,localSampleSearch)'), 'features.js must use searchMatch for community search');
assert.ok(!featuresSource.includes('structural().map(r=>({...r,sample:map.get(key(r))}))'), 'features.js must not rely on structural() which is globally filtered');
assert.match(featuresSource,/for\(const row of baseRows\)/, 'features.js must build its cached cohort from all difficulties');
assert.ok(featuresSource.includes('r.genre'), 'features.js must support r.genre for category filtering');

console.log('All v64 OP inversion & community search tests passed successfully!');
