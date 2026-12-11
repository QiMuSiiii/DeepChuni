import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

console.log('Testing v64 OP partition, inversion red highlight and excluded graying...');

// 1. 验证 HTML 中新的单选按钮名称与默认文案
const html = readFileSync('src/page.html', 'utf8');
// Labels were later shortened to 「OP 构成」/「全谱面 OP」.
assert.ok(html.includes('<span>OP 构成</span>'), 'page.html must include the OP 构成 mode');
assert.ok(html.includes('<span>全谱面 OP</span>'), 'page.html must include the 全谱面 OP mode');
assert.ok(html.includes('opModeAnnotation'), 'page.html must have opModeAnnotation');

// 2. 验证 refactor.js 中的倒挂检测与标灰逻辑
const refactor = readFileSync('src/refactor.js', 'utf8');
assert.ok(refactor.includes('isChartCountedInPlayerOP'), 'refactor.js must check if chart is counted in player OP');
assert.ok(refactor.includes('detectScoreInversion'), 'refactor.js must detect red-over-purple or purple-over-black inversion');
assert.ok(refactor.includes('op-score-inversion'), 'refactor.js must add op-score-inversion class');
assert.ok(refactor.includes('op-inversion-badge'), 'refactor.js must insert op-inversion-badge');
assert.ok(refactor.includes('op-not-counted'), 'refactor.js must add op-not-counted class');
assert.ok(refactor.includes('【该难度谱面不计入OP】'), 'refactor.js must add excluded OP badge');

// 3. 验证 CSS 中的高亮标红与置灰样式
const css = readFileSync('src/evolution.css', 'utf8');
assert.ok(css.includes('.op-score-inversion'), 'evolution.css must define .op-score-inversion');
assert.ok(css.includes('.op-inversion-badge'), 'evolution.css must define .op-inversion-badge');
assert.ok(css.includes('.op-not-counted'), 'evolution.css must define .op-not-counted');
assert.ok(css.includes('.op-not-counted-tag'), 'evolution.css must define .op-not-counted-tag');

console.log('v64 verification passed completely!');
