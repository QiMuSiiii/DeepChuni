// Images that every visit loads stay small, and every image the site bundles can be served on Cloudflare.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import worker from '../worker/index.js';

const get = async path => {
  const response = await worker.fetch(new Request('https://images.test' + path), {}, { waitUntil() {} });
  assert.equal(response.status, 200, path);
  return { type: response.headers.get('content-type'), kb: (await response.arrayBuffer()).byteLength / 1024 };
};
const limits = {
  '/theme/avatar-blue-whale-reference?v=244&head=1': 45,
  '/favicon.ico': 25,
  '/favicon-192.png': 25,
  '/favicon-512.png': 90,
  '/theme/xvx-logo?v=xvx56': 30,
  '/theme/art-xvx-logo': 36,
  '/theme/art-xvx-mobile': 42,
  '/theme/art-xverse-rings': 58
};
for (const [path, limit] of Object.entries(limits)) {
  const { type, kb } = await get(path);
  assert.match(type, /^image\//, path);
  assert.ok(kb <= limit, `${path}: ${kb.toFixed(1)} KB > ${limit} KB`);
}
// The full picture and the download keep their size.
const full = (await get('/theme/avatar-blue-whale-reference?v=258')).kb;
assert.ok(full > 100);
assert.equal((await get('/theme/avatar-blue-whale-reference?head=1&download=1')).kb, full);

// scripts/prepare-cloudflare.mjs moves the bundled images into static files and rewrites these two decoders only.
const decoders = [...fs.readFileSync(new URL('../src/server.js', import.meta.url), 'utf8').matchAll(/from\(atob\((\w+)\.b64\)/g)].map(m => m[1]);
assert.ok(decoders.length && decoders.every(name => name === 'a' || name === 'def'), decoders.join());
console.log('PASS image-sizes');
