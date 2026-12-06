#!/usr/bin/env node
/**
 * Promote the latest validated v221 merge into the bundled static fallback.
 * Run offline before a build / deploy; the daily Worker never writes source files.
 *
 * Usage:
 *   node scripts/promote-fitted-static221.mjs --active audit/.../v221-active-compact.json
 *   node scripts/promote-fitted-static221.mjs --dry-run
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { sourceMaskForResult, resultToFittedEntry } from '../src/fitted-model221.js';
import { buildFittedTable221, assertFittedTable221, fittedTableStats221 } from '../src/fitted-refresh221.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (name, fallback = null) => {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] : fallback;
};
const readJson = file => JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
const activePath = path.resolve(ROOT, arg('--active', 'audit/fitted-constants-v221/03-validation/v221-active-compact.json'));
const frozenPath = path.resolve(ROOT, arg('--frozen', 'src/fitted-deleted-frozen221.json'));
const outPath = path.resolve(ROOT, arg('--out', 'src/fitted-constants188.json'));
const dryRun = process.argv.includes('--dry-run');

const active = readJson(activePath);
const frozen = readJson(frozenPath);
const staticCurrent = readJson(outPath);
const frozenKeys = new Set(Object.keys(frozen.m));
const baselineActiveCount = Object.keys(staticCurrent.m || {}).filter(key => !frozenKeys.has(key)).length;
const table = buildFittedTable221({
  activeResults: active,
  frozen,
  date: new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 10),
  helpers: { sourceMaskForResult, resultToFittedEntry },
});
const stats = assertFittedTable221(table, { frozen, baselineActiveCount });
const text = JSON.stringify(table) + '\n';
if (dryRun) {
  console.log(JSON.stringify({ dryRun: true, ...stats, bytes: Buffer.byteLength(text), outPath }, null, 2));
} else {
  fs.writeFileSync(outPath, text);
  console.log(JSON.stringify({ ...stats, bytes: Buffer.byteLength(text), outPath, ...fittedTableStats221(table) }, null, 2));
}
