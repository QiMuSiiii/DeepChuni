// The 「调参数」 panel on /qq-bot: every panel opens with the printed example, and the choices end up in the copied command.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {previewServer} from './preview-server.mjs';
const server=await previewServer(),browser=await chromium.launch();
try{
 const context=await browser.newContext({permissions:['clipboard-read','clipboard-write'],viewport:{width:390,height:844}});
 const page=await context.newPage(),errors=[];
 page.on('pageerror',e=>errors.push(String(e)));
 await page.goto(server.url+'/qq-bot',{waitUntil:'networkidle'});
 const row=goal=>page.locator('.qb-list li').filter({has:page.locator('.qb-goal b',{hasText:new RegExp('^'+goal+'$')})});
 const command=goal=>row(goal).locator('.qb-build-out code').textContent();
 const pick=(goal,name)=>row(goal).locator('.qb-chip').filter({hasText:new RegExp('^'+name)}).click();
 await page.evaluate(()=>document.querySelectorAll('.qb-list details').forEach(d=>{d.open=true;}));
 await page.waitForFunction(()=>[...document.querySelectorAll('[data-build]')].every(box=>box.querySelector('.qb-build-copy')));
 const texts=await page.locator('.qb-build-out code').allTextContents();
 assert.ok(texts.length>20&&texts.every(text=>text.trim()&&!/undefined|[‹›]/.test(text)),'every panel starts with a complete command');
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390,'open panels must not widen the page');
 const goal='我一个等级的成绩';
 assert.equal(await command(goal),'分数 14+');
 await row(goal).locator('input').fill(' 15 ');
 for(const name of ['日服','ult','mas','升序'])await pick(goal,name);
 assert.equal(await command(goal),'分数 15 日服 mas+ult 升序');
 await row(goal).locator('.qb-build-copy').click();
 await page.waitForFunction(()=>document.getElementById('qbToast').classList.contains('is-on'));
 assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),'分数 15 日服 mas+ult 升序');
 for(const name of ['日服','升序','mas'])await pick(goal,name);
 await row(goal).locator('input').fill('');
 assert.equal(await command(goal),'分数 14+ ult','choices can be taken back');
 await pick('我的 OP 进度','我的OP');
 assert.equal(await command('我的 OP 进度'),'我的OP');
 assert.equal(await row('我的 OP 进度').locator('.is-slot').isVisible(),false);
 await row('我的 B50').locator('input').fill('80');
 await row('我的 B50').getByLabel('主题').last().selectOption('air');
 assert.equal(await command('我的 B50'),'b80 主题:air');
 // 指令速查 in the toolbox opens this page at the commands.
 await page.goto(server.url);await page.waitForFunction(()=>typeof runHomeTool==='function'&&!!current&&!document.body.classList.contains('app-loading'));
 await page.evaluate(()=>runHomeTool('cmd-guide'));await page.waitForURL(/\/qq-bot\?theme=.*#cmds$/);await page.locator('#cmds h2').waitFor();
 assert.deepEqual(errors,[]);
 console.log('PASS /qq-bot parameter panel: '+texts.length+' panels');
}finally{await browser.close();await server.close();}
