import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

console.log('--- Running v66 Features Test Suite ---');

// 1. Verify parseAdviceConstBound logic
const evolution=readFileSync('src/evolution.js','utf8'),appSource=readFileSync('src/app.js','utf8');
const parseAdviceConstBound=vm.runInNewContext(evolution.match(/^function parseAdviceConstBound.*$/m)[0]+';parseAdviceConstBound');

assert.equal(parseAdviceConstBound('14+', false), 14.5, '14+ min should be 14.5');
assert.equal(parseAdviceConstBound('14+', true), 14.9, '14+ max should be 14.9');
assert.equal(parseAdviceConstBound('14＋', false), 14.5, '14＋ fullwidth min should be 14.5');
assert.equal(parseAdviceConstBound('14＋', true), 14.9, '14＋ fullwidth max should be 14.9');
assert.equal(parseAdviceConstBound('14', false), 14.0, '14 min should be 14.0');
assert.equal(parseAdviceConstBound('14', true), 14.4, '14 max should be 14.4');
assert.equal(parseAdviceConstBound('14.7', false), 14.7, '14.7 min should be 14.7');
assert.equal(parseAdviceConstBound('14.7', true), 14.7, '14.7 max should be 14.7');
assert.equal(parseAdviceConstBound('13+', false), 13.5, '13+ min should be 13.5');
assert.equal(parseAdviceConstBound('13+', true), 13.9, '13+ max should be 13.9');
assert.equal(parseAdviceConstBound('', false), 10.0, 'empty min should be 10.0');
assert.equal(parseAdviceConstBound('', true), 16.0, 'empty max should be 16.0');
assert.equal(parseAdviceConstBound('16', true),16.0,'actual default 16 is a precise upper bound');
console.log('✓ 1. parseAdviceConstBound level matching passed.');

// 2. Verify calcNext001Gap calculation
const calcNext001Gap=vm.runInNewContext(appSource.match(/^function opFixed.*$/m)[0]+'\n'+appSource.match(/^function calcNext001Gap.*$/m)[0]+';calcNext001Gap');

const gapTest = calcNext001Gap(115053.77, 117483.00);
assert.ok(gapTest, 'gapTest should exist');
assert.equal(gapTest.achieved, false);
assert.equal(gapTest.nextPct, '97.94');
assert.equal(gapTest.gap, '9.080');

const completeGap = calcNext001Gap(117483.00, 117483.00);
assert.equal(completeGap.achieved, true);
console.log('✓ 2. calcNext001Gap calculation passed.');

// 3. Verify rankSegments SSS and SSS+ styling
const appBundle = readFileSync('worker/index.js', 'utf8');
assert.ok(appBundle.includes('vibrant-rainbow prismatic sssp'), 'appBundle must contain vibrant-rainbow prismatic sssp for SSS+');
assert.ok(appBundle.includes('soft-rainbow sss'), 'appBundle must contain soft-rainbow sss for SSS');
assert.ok(appBundle.includes('calcNext001Gap'), 'appBundle must include calcNext001Gap');
assert.ok(appBundle.includes('hideFriendCode'), 'appBundle must include hideFriendCode in preferences and profileEditor');
assert.ok(appBundle.includes('profileHideFriendCode'), 'appBundle must include profileHideFriendCode checkbox');
assert.ok(appBundle.includes('toggleFriendCodeBtn'), 'appBundle must include toggleFriendCodeBtn');
assert.ok(appBundle.includes('parseAdviceConstBound'), 'appBundle must include parseAdviceConstBound');
console.log('✓ 3. app.mjs compiled bundle verification passed.');

// 4. Verify CSS styling in compiled app.mjs / styles
assert.ok(appBundle.includes('.soft-rainbow'), 'appBundle must contain .soft-rainbow CSS');
assert.ok(appBundle.includes('.vibrant-rainbow'), 'appBundle must contain .vibrant-rainbow CSS');
assert.ok(appBundle.includes('.op-next-goal'), 'appBundle must contain .op-next-goal CSS');
assert.ok(appBundle.includes('.advice-range-inputs'), 'appBundle must contain .advice-range-inputs CSS');
console.log('✓ 4. CSS rules verification passed.');

console.log('--- ALL v66 FEATURE TESTS PASSED! ---');
