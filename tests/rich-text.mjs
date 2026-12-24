import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';

const src=await readFile(new URL('../src/rich-text.js',import.meta.url),'utf8');
const ctx={globalThis:{}};
ctx.globalThis=ctx;
vm.runInNewContext(src,ctx);
const RT=ctx.DeepRichText;
assert.ok(RT,'DeepRichText should load');

const xss=[
 '<script>alert(1)</script>',
 '<img src=x onerror="alert(1)">',
 '<a href="javascript:alert(1)">x</a>',
 '<a href="https://ok.example" onclick="alert(1)">ok</a>',
 '<div style="background:url(javascript:alert(1))">x</div>',
 '<div style="color:expression(alert(1))">x</div>',
 '<svg onload=alert(1)></svg>',
 '<iframe src="https://evil.example"></iframe>',
 '<p style="color:#112233;background:url(https://x)">safe</p>',
 '<<script>script>alert(1)<</script>/script>'
];
for(const sample of xss){
 const clean=RT.sanitizeRichHtml(sample);
 assert.doesNotMatch(clean,/<script|<iframe|<svg|<img|onerror|onclick|javascript:|expression\(|url\(/i,sample+' => '+clean);
}

assert.equal(RT.sanitizeRichHtml('<b>粗体</b>'),'<b>粗体</b>');
assert.match(RT.sanitizeRichHtml('<span style="color:#c00;font-size:18px;font-family:Comic Sans MS">红</span>'),/color:#c00/);
assert.doesNotMatch(RT.sanitizeRichHtml('<span style="font-size:18px;font-family:Comic Sans MS">红</span>'),/Comic Sans/);
assert.match(RT.sanitizeRichHtml('<span style="font-size:18px">大</span>'),/font-size:18px/);
assert.doesNotMatch(RT.sanitizeRichHtml('<span style="font-size:99px">大</span>'),/font-size/);
assert.match(RT.sanitizeRichHtml('<a href="https://deepchuni.xyz/path">站</a>'),/href="https:\/\/deepchuni.xyz\/path"/);
assert.doesNotMatch(RT.sanitizeRichHtml('<a href="http://evil.example" onclick="x">x</a>'),/onclick/);
assert.equal(RT.sanitizeRichHtml('<a href="javascript:alert(1)">x</a>'),'x');
assert.doesNotMatch(RT.sanitizeRichHtml('<a href="javascript:alert(1)">x</a>'),/href=/);

const plain='第一行\n第二行 <script>window.x=1</script>';
assert.equal(RT.looksLikeRichHtml(plain),false);
assert.equal(RT.toStorage(plain),plain.trim());
assert.equal(RT.renderHtml(plain),RT.escapeHtml(plain));
assert.match(RT.renderHtml(plain),/&lt;script&gt;/);

const md='**不是自动 Markdown**\n- 列表仍按原文';
assert.equal(RT.renderHtml(md),RT.escapeHtml(md));

const rich='<p>公告</p><p><strong>加粗</strong>与<u>下划线</u></p><ul><li>一项</li></ul>';
assert.equal(RT.looksLikeRichHtml(rich),true);
assert.equal(RT.toStorage(rich),RT.sanitizeRichHtml(rich));
assert.equal(RT.visibleLength(rich),RT.htmlToPlain(RT.sanitizeRichHtml(rich)).length);
assert.ok(RT.visibleLength('<p>'+'字'.repeat(20)+'</p>')===20);

const round=RT.toEditorHtml('旧公告\n第二行');
assert.equal(round,'旧公告<br>第二行');
assert.equal(RT.toStorage(round),'旧公告\n第二行');

const formatted=RT.toStorage('<div>标题</div><div><b>重点</b></div>');
assert.match(formatted,/<b>重点<\/b>/);
assert.equal(RT.renderHtml(formatted),RT.sanitizeRichHtml(formatted));

assert.equal(RT.excerpt('<p>希望许愿箱支持加粗与换行显示，并且历史纯文本继续可读。</p>',12).includes('<'),false);
assert.ok([...RT.excerpt('abcdefghij',4)].length===4);

console.log('PASS rich-text: sanitizer XSS samples, plain-text compatibility, and format round-trip');
