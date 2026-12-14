import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import worker from '../worker/index.js';
import { checkFonts, validateFontBuffer } from '../scripts/check-fonts.mjs';

const staticRes = checkFonts();
assert.equal(staticRes.ok, true, 'All src/assets fonts must pass integrity check: ' + staticRes.errors.join('; '));
assert.ok(staticRes.checked.length >= 2, 'Expected repaired Hind WOFF2 fonts');

// Negative check: validator must reject truncated / CRLF-corrupted buffers
const hindBold = await readFile('src/assets/hind-bold-latin.woff2');
assert.equal(validateFontBuffer(hindBold, 'hind-bold'), null);
assert.notEqual(validateFontBuffer(hindBold.subarray(0, hindBold.length - 1), 'truncated-woff2'), null);

// Worker serves repaired WOFF2 fonts with correct MIME type and valid binary payload
for (const key of ['hind-bold', 'hind-medium']) {
  const res = await worker.fetch(new Request(`https://fixture.test/theme/${key}?v=xvx321`), {});
  assert.equal(res.status, 200, `/theme/${key} must return 200`);
  assert.equal(res.headers.get('content-type'), 'font/woff2', `/theme/${key} must be font/woff2`);
  const buf = Buffer.from(await res.arrayBuffer());
  assert.equal(validateFontBuffer(buf, `/theme/${key}`), null, `/theme/${key} response must be valid WOFF2`);
}

// Broken 620KB WOFF references must no longer appear in site CSS or render shell
const cssRes = await worker.fetch(new Request('https://fixture.test/app.css'), {});
const css = await cssRes.text();
assert.ok(css.includes("/theme/hind-bold?v=xvx321") && css.includes("format('woff2')"), 'app.css must load Hind WOFF2 with cache-busted query');
assert.ok(!css.includes('/theme/art-font-jp-400') && !css.includes('/theme/art-font-jp-900'), 'app.css must not load removed broken JP WOFF fonts');

const renderHtml = await (await worker.fetch(new Request('https://fixture.test/qq-bot/render'), {})).text();
assert.ok(renderHtml.includes("/theme/hind-bold?v=xvx321") && renderHtml.includes("format('woff2')"), '/qq-bot/render must inject render font rules for Hind WOFF2');
assert.ok(!renderHtml.includes('/theme/art-font-jp-400'), '/qq-bot/render must not reference removed broken JP WOFF fonts');

console.log('PASS font-integrity: WOFF2 binary verification, Worker serving, negative corruption check, and CSS/render shell alignment.');
