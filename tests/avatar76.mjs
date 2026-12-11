import assert from 'node:assert/strict';import fs from 'node:fs/promises';import worker from '../worker/index.js';
const c=JSON.parse(await fs.readFile('src/avatar-catalog.json','utf8'));
assert.equal(c.avatars.length,c.meta.total);assert.equal(new Set(c.avatars.map(a=>a.id)).size,c.avatars.length);assert.ok(c.avatars.every(a=>a.series!=='retained'&&a.seriesName!=='原有素材'));
const mascot=c.avatars.find(a=>a.id==='avatar-blue-whale-reference');assert.equal(mascot.name,'大肥鹅');assert.equal(mascot.series,'deepchuni');assert.equal(c.avatars.filter(a=>a.series==='deepchuni').length,1);
for(const a of c.avatars.filter(a=>a.id.startsWith('irodori-sd-'))){assert.equal(a.series,'irodori-midori');assert.ok(!/Q版/.test(a.name));assert.equal(a.label,'SD 插画');assert.ok(a.aliases.includes('Q版'));}
const page=await (await worker.fetch(new Request('https://avatar76.test/'),{})).text();assert.ok(page.includes('<title>DeepChuni | 深度查分</title>'));assert.ok(page.includes('<span>DeepChuni | 深度查分</span>'));assert.ok(!page.includes('肥鱼推分司'));
const app=await (await worker.fetch(new Request('https://avatar76.test/app.js'),{})).text();assert.ok(!app.includes('id="avatarLibraryKind"'));assert.ok(!app.includes('<option value="retained">'));assert.ok(!app.includes('玩家意见箱'));assert.ok(app.includes('许愿箱'));
console.log('PASS avatar76: unique IDs, unified series, official SD names, Whalpen default group, unified title/brand and no material selector.');
