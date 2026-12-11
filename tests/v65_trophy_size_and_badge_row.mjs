import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

console.log('Testing v65: Enlarged player trophy, OP mode default, and scorecard badge row...');

// 1. 验证 page.html 默认勾选【OP构成】
const html = readFileSync('src/page.html', 'utf8');
assert.ok(html.includes('value="player" checked'), 'page.html must check value="player" by default');
assert.ok(!html.includes('value="total" checked'), 'page.html must not check value="total"');

// 2. 验证 app.js 和 refactor.js 默认 opAggregation 为 player
const appJs = readFileSync('src/app.js', 'utf8');
// The saved mode is no longer read at start-up: every page load starts in player mode.
assert.ok(appJs.includes("let opAggregation='player'"), 'app.js must default to player');
assert.ok(appJs.includes("opAggregation='player'"), 'app.js reset must set player');

const refactorJs = readFileSync('src/refactor.js', 'utf8');
assert.ok(refactorJs.includes("function setupOPMode(){opAggregation='player'"), 'refactor.js setupOPMode must start in player');
assert.ok(refactorJs.includes('scorecard-badge-row'), 'refactor.js must render scorecard-badge-row');
assert.ok(refactorJs.includes('badges.push'), 'refactor.js must push badges into array to prevent overlap');

// 3. 验证 CSS 中称号放大和顶栏标签防遮挡
const evoCss = readFileSync('src/evolution.css', 'utf8');
assert.ok(evoCss.includes('.scorecard-badge-row'), 'evolution.css must define .scorecard-badge-row');
assert.ok(evoCss.includes('max-height: 50px'), 'evolution.css must enlarge trophy img max-height to 50px');
assert.ok(evoCss.includes('max-height: 44px'), 'evolution.css must enlarge mobile trophy img max-height to 44px');

const polishCss = readFileSync('src/player-polish.css', 'utf8');
assert.ok(!polishCss.includes('max-height:24px'), 'player-polish.css must not constrain trophy to 24px');
assert.ok(!polishCss.includes('max-height:28px'), 'player-polish.css must not constrain trophy to 28px');

console.log('All v65 tests passed successfully!');
