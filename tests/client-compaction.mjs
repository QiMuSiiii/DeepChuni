// The size reductions src/client-compaction.mjs applies to app.js must not change the program or the data.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { dropCommentLines, packFittedTable, unpackFittedTable, fittedTableSource } from '../src/client-compaction.mjs';

const src = new URL('../src/', import.meta.url);
// ESLint's own parser; ESLint is a direct dependency, so resolve it from there.
const espree = createRequire(createRequire(import.meta.url).resolve('eslint'))('espree');
const tokens = (code, name) => {
  let error;
  for (const sourceType of ['script', 'module']) {
    try { return espree.parse(code, { ecmaVersion: 'latest', sourceType, tokens: true }).tokens.map(t => t.type + ' ' + t.value); } catch (e) { error ||= e; }
  }
  throw new Error(name + ' does not parse', { cause: error });
};

// Comment lines: every script keeps exactly the same tokens, template literals included.
let dropped = 0;
for (const name of fs.readdirSync(src).filter(name => name.endsWith('.js'))) {
  const code = fs.readFileSync(new URL(name, src), 'utf8').replace(/\r\n/g, '\n'), short = dropCommentLines(code);
  if (short === code) continue;
  dropped += code.length - short.length;
  const before = tokens(code, name), after = tokens(short, name);
  const at = before.findIndex((token, i) => token !== after[i]);
  assert.ok(at < 0 && before.length === after.length, `${name}: dropping comment lines changes the code near: ${before[at] ?? after[before.length]}`);
}
assert.ok(dropped > 20000, 'comment lines are dropped');
// The check above does catch a line that only looks like a comment.
const inTemplate = 'const a=`x\n// not a comment\ny`;';
assert.notDeepEqual(tokens(dropCommentLines(inTemplate), 'template.js'), tokens(inTemplate, 'template.js'));

// Fitted table: same values, same key order, and the inlined source runs on its own.
const table = JSON.parse(fs.readFileSync(new URL('fitted-constants188.json', src), 'utf8'));
const restored = vm.runInNewContext(fittedTableSource(table) + 'JSON.stringify(FITTED_CONSTANTS188)');
assert.deepEqual(JSON.parse(restored), table);
assert.deepEqual(Object.keys(JSON.parse(restored).m), Object.keys(table.m));
const small = { v: 1, m: { '9:3': [1400, 1410, 1405], '8:0': [100, 100, 100] }, src: { '9:3': 3, '8:0': 5 }, wm: {} };
assert.deepEqual(unpackFittedTable(packFittedTable(small)), small, 'ids may go down');
assert.throws(() => packFittedTable({ m: { '9:3': [1, 2, 3] }, src: {} }), /same charts/);
assert.throws(() => packFittedTable({ m: { '9:3': [1, 2.5, 3] }, src: { '9:3': 3 } }), /unexpected entry 9:3/);
for (const [key, from] of [['9:3', 2.5], ['9:3', '3'], ['09:3', 3]]) assert.throws(() => packFittedTable({ m: { [key]: [1, 2, 3] }, src: { [key]: from } }), /unexpected entry/);

// The renderer image runs compose.mjs with src/ but without the other scripts.
for (const [, from] of fs.readFileSync(new URL('../scripts/compose.mjs', import.meta.url), 'utf8').matchAll(/^import .* from '([^']+)'/gm)) assert.match(from, /^(node:|\.\.\/src\/)/, 'compose.mjs imports ' + from);

// The built app.js carries both.
const { default: worker } = await import('../worker/index.js');
const app = await (await worker.fetch(new Request('https://compaction.test/app.js'))).text();
assert.ok(app.includes(fittedTableSource(table)), 'app.js uses the packed table');
assert.equal(dropCommentLines(app), app, 'app.js has no comment lines left');
console.log(`PASS client-compaction: ${dropped} characters of comment lines, ${Object.keys(table.m).length} fitted entries.`);
