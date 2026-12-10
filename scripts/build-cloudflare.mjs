await import('./build.mjs');
await import('./prepare-cloudflare.mjs');
await import('./prepare-cloudflare-admin.mjs');
await import('./prepare-admin73.mjs');
const { writeD1Migrations } = await import('./d1-migrations.mjs');
const d1 = await writeD1Migrations();
console.log(`deploy/cloudflare/migrations generated: ${d1.applied} applied + ${d1.generated.length} new.`);
