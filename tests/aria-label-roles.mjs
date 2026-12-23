// Screen readers ignore aria-label on plain elements such as div and span: they need a role.
import assert from 'node:assert/strict';
import fs from 'node:fs';

const src = new URL('../src/', import.meta.url), missing = [];
const tag = /<(div|span|p|small|b|i|em|strong)\b((?:[^>$]|\$\{(?:[^{}]|\{[^{}]*\})*\}|\$)*)>/g;
for (const file of fs.readdirSync(src).filter(name => /\.(js|html)$/.test(name))) {
  const text = fs.readFileSync(new URL(file, src), 'utf8');
  for (const match of text.matchAll(tag)) {
    if (match[2].includes('aria-label=') && !match[2].includes('role=')) missing.push(`${file}:${text.slice(0, match.index).split('\n').length} ${match[0].slice(0, 120)}`);
  }
}
assert.deepEqual(missing, [], 'aria-label without a role; use role="img" for a picture, role="group" for a container');
console.log('PASS aria-label-roles');
