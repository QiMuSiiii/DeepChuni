import assert from 'node:assert/strict';

// Test standalone index.js or app.mjs directly
const app = (await import('../deploy/standalone/app.mjs')).default;

console.log('Testing feedback avatar fix and theme asset fallbacks...');

const fakeCtx = { waitUntil: () => {} };
const env = { DB: null };

// 1. Test /theme/irodori-sd-02 (the broken ID from user's screenshot)
const req1 = new Request('http://localhost/theme/irodori-sd-02?v=56');
const res1 = await app.fetch(req1, env, fakeCtx);
assert.equal(res1.status, 200, '/theme/irodori-sd-02 should return 200 OK via alias redirection');
assert.equal(res1.headers.get('Content-Type'), 'image/webp', 'Should be image/webp');
const b1 = await res1.arrayBuffer();
assert(b1.byteLength > 1000, 'Image should have valid content');
console.log('✓ /theme/irodori-sd-02 alias mapping verified: 200 OK (' + b1.byteLength + ' bytes)');

// 2. Test /theme/irodori-sd-04 (canonical ID)
const req2 = new Request('http://localhost/theme/irodori-sd-04?v=56');
const res2 = await app.fetch(req2, env, fakeCtx);
assert.equal(res2.status, 200, '/theme/irodori-sd-04 should return 200 OK');
const b2 = await res2.arrayBuffer();
assert.equal(b1.byteLength, b2.byteLength, 'Alias should resolve to the exact canonical asset');
console.log('✓ /theme/irodori-sd-04 canonical asset verified: 200 OK (' + b2.byteLength + ' bytes)');

// 3. Test /theme/irodori-sd-01 alias
const req3 = new Request('http://localhost/theme/irodori-sd-01?v=56');
const res3 = await app.fetch(req3, env, fakeCtx);
assert.equal(res3.status, 200, '/theme/irodori-sd-01 should return 200 OK');
console.log('✓ /theme/irodori-sd-01 alias verified: 200 OK');

// 4. Test completely unknown theme ID fallback
const req4 = new Request('http://localhost/theme/unknown-character-xyz?v=56');
const res4 = await app.fetch(req4, env, fakeCtx);
assert.equal(res4.status, 200, 'Unknown theme ID should fallback to default mascot and return 200 OK');
assert(res4.headers.get('Content-Type').startsWith('image/'), 'Should return an image MIME type');
console.log('✓ Unknown theme ID fallback verified: 200 OK (no 404 broken image!)');

console.log('All feedback avatar tests passed successfully!');
