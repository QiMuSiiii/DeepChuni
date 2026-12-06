import {frontendSupport67} from './frontend-support67.mjs';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const [domain, app, features, rules, refactor] = await Promise.all([
  'domain.js', 'app.js', 'features.js', 'refactor-domain.js', 'refactor.js'
].map(f => readFile(new URL('../src/' + f, import.meta.url), 'utf8')));

const domElements = {};
function getEl(sel) {
  if (!domElements[sel]) {
    domElements[sel] = {
      innerHTML: '',
      textContent: '',
      value: '',
      checked: false,
      disabled: false,
      hidden: false,
      style: {},
      dataset: {},
      classList: {
        contains: (cls) => false,
        add: () => {},
        remove: () => {},
        toggle: () => {}
      },
      setAttribute: () => {},
      getAttribute: () => null,
      focus: () => {},
      onclick: null,
      onchange: null,
      querySelectorAll: () => [],
      querySelector: () => null
    };
  }
  return domElements[sel];
}

const context = vm.createContext({
  console,
  localStorage: {
    getItem: () => null,
    setItem: () => {}
  },
  sessionStorage: {
    getItem: () => null,
    setItem: () => {}
  },
  setTimeout: () => {},
  clearTimeout: () => {},
  document: {
    querySelector: getEl,
    querySelectorAll: (s) => [],
    addEventListener: () => {},
    body: {
      dataset: {},
      classList: {
        contains: (cls) => false,
        add: () => {},
        remove: () => {},
        toggle: () => {}
      }
    }
  },
  $: getEl,
  $$: (s) => []
});

vm.runInContext(frontendSupport67+'\n'+domain + '\n' + app.slice(0, app.indexOf("$('#bindBtn').onclick=")) + '\n' + features + '\n' + rules + '\n' + refactor.replace('\ninit();', ''), context);

const run = s => vm.runInContext(s, context);

console.log('Testing V62 Requirements...');

// Test 1: CN catalog with XV/XVX version => NEW 20 strictly picks from [24000, 24500] and converts constants
const mockRows = [
  // XVX song (24500)
  { id: 2838, title: '神鳴', level_index: 3, version: 24500, chartVersion: 24500, score: 1009000, constant: 15.4, played: true, rating: 17.55 },
  // XV song (24000)
  { id: 2800, title: 'XV Song', level_index: 3, version: 24000, chartVersion: 24000, score: 1007500, constant: 15.0, played: true, rating: 17.00 },
  // Old song (10000)
  { id: 180, title: '怒槌', level_index: 3, version: 10000, chartVersion: 10000, score: 1006933, constant: 15.4, played: true, rating: 17.2866 },
  // Another old song
  { id: 500, title: 'Old Song 2', level_index: 3, version: 20000, chartVersion: 20000, score: 1008000, constant: 14.8, played: true, rating: 16.85 }
];

context.mockRows = mockRows;
run(`
libraryRegion = 'cn';
constantVersion = 24500;
rows = mockRows;
const isLegacy = Number(constantVersion) <= 22500;
const cnNew = (libraryRegion === 'cn' && !isLegacy) ? [24000, 24500] : (isLegacy ? [] : null);
b50Selection = bestSelection(rows, null, constantVersion, cnNew);
`);

const n20 = run('b50Selection.new_bests');
const b30 = run('b50Selection.bests');

assert.equal(n20.length, 2, 'Should pick the 2 XV/XVX songs into NEW 20');
assert.equal(n20[0].title, '神鳴', 'NEW 20 #1 is 神鳴');
assert.equal(n20[1].title, 'XV Song', 'NEW 20 #2 is XV Song');
assert.equal(b30.length, 2, 'OLD 30 picks remaining older songs');
assert.equal(b30[0].title, '怒槌', 'OLD 30 #1 is 怒槌');

console.log('✓ Requirement 1 Passed: CN library correctly separates XV/XVX into NEW 20 and calculates dynamic ratings');

// Test 2: When constantVersion <= 22500 (LMN / LMNP)
run(`
constantVersion = 22500;
const isLegacy2 = Number(constantVersion) <= 22500;
const cnNew2 = (libraryRegion === 'cn' && !isLegacy2) ? [24000, 24500] : (isLegacy2 ? [] : null);
b50Selection2 = bestSelection(rows, null, constantVersion, cnNew2);
`);

const n20Legacy = run('b50Selection2.new_bests');
const b30Legacy = run('b50Selection2.bests');

assert.equal(n20Legacy.length, 0, 'Under LMN/LMNP (22500), NEW 20 must be empty');
assert.equal(b30Legacy.length, 2, 'All eligible songs fall into bests (B30)');
assert.ok(b30Legacy.every(r => r.version <= 22500), 'Only versions <= 22500 are eligible in legacy');

console.log('✓ Requirement 2 Passed: LMN/LMNP disables NEW 20 selection and defaults to old B30');

// Test 3: The v65 user request superseded v62's total-mode default.
run(`
setupOPMode();
`);
// The later v65 request explicitly changed the default to player OP.
assert.equal(run('opAggregation'), 'player', 'v65+ defaults to player OP; total remains selectable');

run(`
reset(false);
`);
assert.equal(run('opAggregation'), 'player', 'After reset, v65+ keeps the requested player OP default');

console.log('✓ Requirement 3 Passed: v65+ entering filter or reset defaults to player OP; total remains available');

console.log('\nAll V62 custom tests passed successfully!');
