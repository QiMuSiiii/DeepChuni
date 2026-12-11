// Tests for scripts/build-fingerprint.mjs: comparison logic on synthetic builds, plus one real compose.
import assert from 'node:assert/strict';
import { composeInMemory } from '../scripts/dx-runtime.mjs';
import { compareFingerprints, diffText, digest, fingerprint, parseArgs, splitWorker } from '../scripts/build-fingerprint.mjs';

const b64 = s => Buffer.from(s).toString('base64');
function build({ version = 'v1', html = '<script src="/app.js?v=aaa"></script>', app = 'const CLIENT_ASSET_REVS141={"a":1};\nfunction a(){}\nfunction b(){}', css = '.a{x:1}', chunk = 'function c(){}\nfunction d(){}', server = '// server\nfunction s(){}\n', renderInfo = {} } = {}) {
  const buildInfo = { version, date: '2026-01-01', baseline: 'v0', appRevision: 'r' };
  const assets = { 'chunk-js-x': { type: 'text/javascript; charset=utf-8', b64: b64(chunk) }, data: { type: 'application/json', b64: b64('{}') } };
  const workerCode = 'const BUILD_INFO=' + JSON.stringify(buildInfo) + ';\nconst HTML=' + JSON.stringify(html) + ';\nconst APP=' + JSON.stringify(app) + ';\nconst CSS=' + JSON.stringify(css) + ';\nconst ASSETS=' + JSON.stringify(assets) + ';\nlet CATALOG={"songs":[1]};\n' + server;
  return { workerCode, buildInfo, renderFiles: { 'dist/render/app/render-build-info.json': JSON.stringify({ version, renderRevision: 'x', ...renderInfo }) } };
}
const cmp = (a, b) => compareFingerprints(fingerprint(build(a)), fingerprint(build(b)));

// splitWorker: data constants become segments, the rest is server code.
const seg = splitWorker(build().workerCode);
assert.deepEqual(Object.keys(seg), ['BUILD_INFO', 'HTML', 'APP', 'CSS', 'ASSETS', 'CATALOG', 'SERVER_CODE']);
assert.equal(seg.SERVER_CODE, '// server\nfunction s(){}\n');

// diffText verdicts.
assert.equal(diffText('a\nb\nc', 'a\nb\nc').verdict, 'reorder'); // no middle at all
assert.equal(diffText('x\na\nb\ny', 'x\nb\na\ny').verdict, 'reorder');
assert.equal(diffText('a {x:1}', 'a{ x:1 }').verdict, 'content'); // inner spacing is not "whitespace only"
assert.equal(diffText('x\n  a();\ny', 'x\na();\ny').verdict, 'whitespace'); // indentation only
assert.equal(diffText('let a=1', 'leta=1').verdict, 'content'); // inner spacing changes meaning
assert.equal(diffText("s='a b'", "s='ab'").verdict, 'content');
const content = diffText('a\nb\nc', 'a\nB\nc');
assert.equal(content.verdict, 'content');
assert.deepEqual([content.removed, content.added, content.beforeLines], [['b'], ['B'], [2, 2]]);

// A version bump alone is not a difference, in build-info or render-build-info.
const same = cmp({ version: 'v1' }, { version: 'v2' });
assert.equal(same.identical, true);
assert.equal(digest(fingerprint(build({ version: 'v1' }))), digest(fingerprint(build({ version: 'v2' }))));

// Moving a function inside APP is reported as a pure reorder.
const moved = cmp({}, { app: 'const CLIENT_ASSET_REVS141={"a":1};\nfunction b(){}\nfunction a(){}' });
assert.equal(moved.identical, false);
assert.deepEqual(moved.parts.map(p => [p.name, p.verdict]), [['worker:APP', 'reorder']]);

// Only the ?v= query changed in HTML: derived from another segment.
const derived = cmp({}, { html: '<script src="/app.js?v=bbb"></script>' });
assert.deepEqual(derived.parts.map(p => [p.name, p.verdict]), [['worker:HTML', 'derived']]);
// The asset-revision header is derived only in APP; elsewhere the same line counts as content.
assert.equal(diffText('const CLIENT_ASSET_REVS141={"a":1};', 'const CLIENT_ASSET_REVS141={"a":2};').verdict, 'content');
assert.deepEqual(cmp({ css: 'const CLIENT_ASSET_REVS141={"a":1};' }, { css: 'const CLIENT_ASSET_REVS141={"a":2};' }).parts.map(p => [p.name, p.verdict]), [['worker:CSS', 'content']]);
const revsOnly = cmp({}, { app: 'const CLIENT_ASSET_REVS141={"a":2};\nfunction a(){}\nfunction b(){}' });
assert.equal(revsOnly.parts[0].verdict, 'derived');

// Text assets (lazy chunks, theme CSS) are decoded and diffed line by line.
const chunk = cmp({}, { chunk: 'function c(){}\nfunction e(){}' });
assert.equal(chunk.parts[0].name, 'worker:ASSETS');
assert.deepEqual(chunk.parts[0].keys, ['chunk-js-x']);
assert.equal(chunk.parts[0].textAssets[0].verdict, 'content');
assert.deepEqual(chunk.parts[0].textAssets[0].samples, { removed: ['function d(){}'], added: ['function e(){}'] });

// Server code and render build-info changes are both caught.
assert.equal(cmp({}, { server: '// server\nfunction t(){}\n' }).parts[0].verdict, 'content');
const render = cmp({}, { renderInfo: { renderRevision: 'y' } });
assert.deepEqual(render.parts.map(p => [p.name, p.verdict, p.keys]), [['dist/render/app/render-build-info.json', 'data', ['renderRevision']]]);

// Argument parsing: missing values and --print with --base are errors, not silent defaults.
assert.deepEqual(parseArgs(['--base', 'origin/main', '--head', 'HEAD']), { base: 'origin/main', head: 'HEAD', print: false, json: false, help: false });
assert.throws(() => parseArgs(['--base']), /--base/);
assert.throws(() => parseArgs(['--base', '--json']), /--base/);
assert.throws(() => parseArgs(['--print', '--base', 'HEAD']), /--print/);
assert.throws(() => parseArgs(['--bogus']), /未知参数/);
assert.equal(parseArgs(['--print', '--head', 'HEAD']).head, 'HEAD');

// Real build: segments are recognized and the fingerprint is stable across a version change.
const real = await composeInMemory();
const fp = fingerprint(real);
for (const name of ['worker:HTML', 'worker:APP', 'worker:CSS', 'worker:ASSETS', 'worker:THEME_ASSETS', 'worker:CATALOG', 'worker:SERVER_CODE', 'dist/render/app/render-bundle.js'])
  assert.ok(fp.parts[name], 'missing part ' + name);
assert.equal(fp.parts['worker:APP'].kind, 'text');
assert.ok(!/^(const|let) [A-Z][A-Z0-9_]*=[[{"]/.test(fp.parts['worker:SERVER_CODE'].value), 'server code starts with a data constant: splitWorker needs updating');
const bumped = { ...real, buildInfo: { ...real.buildInfo, version: 'v999', date: '2099-01-01' } };
bumped.workerCode = real.workerCode.replace(/^const BUILD_INFO=.*$/m, 'const BUILD_INFO=' + JSON.stringify(bumped.buildInfo) + ';');
assert.notEqual(bumped.workerCode, real.workerCode);
assert.equal(compareFingerprints(fp, fingerprint(bumped)).identical, true);

console.log('build-fingerprint tests passed');
