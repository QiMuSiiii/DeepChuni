#!/usr/bin/env node
// Production D1 migrations are generated from drizzle/, the only hand-written migration set.
//
// - drizzle/*.sql + meta/_journal.json: local dev, tests and self-host SQLite (scripts/local-db.mjs).
// - drizzle/d1-applied/: the exact files production D1 already ran, recorded by file name in its
//   d1_migrations table. Frozen history: never rename or edit them.
// - Every drizzle migration after D1_BASELINE_TAG is written to deploy/cloudflare/migrations/ with the
//   next D1 number and without drizzle's `--> statement-breakpoint` lines.
//
// deploy/cloudflare/migrations/ is gitignored and rebuilt by `npm run build:cloudflare` (or this script).
// Apply it to D1 with `npx wrangler d1 migrations apply <db> --remote --config deploy/cloudflare/wrangler.prod.jsonc`
// only after the owner approves; wrangler skips the names d1_migrations already lists. Once a generated
// file has run in production, the drizzle file it came from is frozen too.
import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export const D1_BASELINE_TAG = '0019_v199_social_group';

export async function writeD1Migrations(root = path.resolve(import.meta.dirname, '..')) {
  const appliedDir = path.join(root, 'drizzle/d1-applied');
  const outDir = path.join(root, 'deploy/cloudflare/migrations');
  const applied = (await fs.readdir(appliedDir)).filter((f) => f.endsWith('.sql')).sort();
  const journal = JSON.parse(await fs.readFile(path.join(root, 'drizzle/meta/_journal.json'), 'utf8'));
  const baseIdx = journal.entries.findIndex((e) => e.tag === D1_BASELINE_TAG);
  if (baseIdx < 0) throw new Error(`D1 baseline ${D1_BASELINE_TAG} missing from drizzle/meta/_journal.json`);
  if (!applied.at(-1)?.endsWith(D1_BASELINE_TAG.replace(/^\d+_/, '_') + '.sql')) {
    throw new Error(`drizzle/d1-applied/ must end with the D1 baseline ${D1_BASELINE_TAG}`);
  }

  await fs.rm(outDir, { recursive: true, force: true });
  await fs.mkdir(outDir, { recursive: true });
  for (const f of applied) await fs.copyFile(path.join(appliedDir, f), path.join(outDir, f));
  let next = Number(applied.at(-1).slice(0, 4));
  const generated = [];
  for (const { tag } of journal.entries.slice(baseIdx + 1)) {
    const sql = await fs.readFile(path.join(root, 'drizzle', tag + '.sql'), 'utf8');
    const body = sql.split('\n').filter((line) => line.trim() !== '--> statement-breakpoint').join('\n');
    const name = String(++next).padStart(4, '0') + tag.replace(/^\d+/, '') + '.sql';
    await fs.writeFile(path.join(outDir, name), `-- Generated from drizzle/${tag}.sql by scripts/d1-migrations.mjs\n${body}`);
    generated.push(name);
  }
  return { applied: applied.length, generated };
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const r = await writeD1Migrations();
  console.log(`deploy/cloudflare/migrations: ${r.applied} applied + ${r.generated.length} generated${r.generated.length ? ' (' + r.generated.join(', ') + ')' : ''}`);
}
