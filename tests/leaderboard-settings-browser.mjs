import assert from 'node:assert/strict';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {previewServer} from './preview-server.mjs';
import {THEMES,VIEWPORTS} from '../scripts/dx-style-golden-pages.mjs';

const server=await previewServer();
const browser=await chromium.launch({channel:process.env.CHROMIUM_CHANNEL||'chrome',headless:true});
const headers={Origin:server.url};
const errors=[];

function inspect(dialog){
 const problems=[];
 const rect=el=>el.getBoundingClientRect();
 const all=selector=>[...dialog.querySelectorAll(selector)];
 const one=selector=>dialog.querySelector(selector);
 const bounds=rect(dialog);
 if(bounds.left<0||bounds.right>innerWidth||bounds.top<0||bounds.bottom>innerHeight||
    dialog.scrollWidth>dialog.clientWidth+1||dialog.scrollHeight>dialog.clientHeight+1||
    document.documentElement.scrollWidth>innerWidth)problems.push(['overflow',bounds.toJSON(),dialog.scrollWidth,dialog.scrollHeight]);
 const line=els=>{
  const boxes=els.map(rect);
  if(boxes.some((b,i)=>Math.abs((b.top+b.bottom)-(boxes[0].top+boxes[0].bottom))>3||
   (i>0&&b.left<boxes[i-1].right-1)))problems.push(['alignment',els.map(el=>el.textContent),boxes.map(b=>b.toJSON())]);
 };
 line(all('.dialoghead > *'));
 line(all('.leaderboard-mode-options label'));
 const boards=all('.lb-board-modes label');
 if(boards.length!==5)problems.push(['board count',boards.length]);
 line(boards.slice(0,2));
 line(boards.slice(2,4));
 if(boards[4])line([boards[4]]);
 if(rect(boards[2]).top<rect(boards[0]).bottom)problems.push('board rows');
 if(boards[4]&&rect(boards[4]).top<rect(boards[2]).bottom)problems.push('challenge board row');
 for(const b of boards)line([...b.children]);
 line(all('.lb-show-fields label'));
 line(all('.lb-best-source > *'));
 line(all('.leaderboard-anon-preview > *, .leaderboard-anon-actions button'));
 const avatar=rect(one('.leaderboard-anon-clip138'));
 if(avatar.width!==40||avatar.height!==40)problems.push(['avatar',avatar.width,avatar.height]);
 for(const el of all('h2, legend, label, label span, small, button, select')){
  const b=rect(el);
  if(!b.width||b.left<bounds.left||b.right>bounds.right||el.scrollWidth>el.clientWidth+1)
   problems.push(['clipped',el.outerHTML.slice(0,80),b.width,el.scrollWidth,el.clientWidth]);
  if(el.matches('select')){
   const ctx=document.createElement('canvas').getContext('2d'),cs=getComputedStyle(el);
   ctx.font=cs.font;
   if(ctx.measureText('不上榜').width+parseFloat(cs.paddingLeft)+parseFloat(cs.paddingRight)+18>b.width)
    problems.push(['select too narrow',b.width,cs.font,cs.padding]);
  }else for(const node of el.childNodes){
   if(node.nodeType!==3||!node.textContent.trim())continue;
   const range=new Range();
   range.selectNodeContents(node);
   const lines=[...range.getClientRects()];
   if(lines.length!==1||lines[0].left<b.left-1||lines[0].right>b.right+1)
    problems.push(['wrapped',node.textContent,b.width,lines.map(r=>r.toJSON())]);
  }
 }
 if(Math.abs(rect(one('.lb-save')).width-rect(one('.leaderboard-settings-form')).width)>1)problems.push('save width');
 return problems;
}

try{
 const owner=await browser.newContext(),guest=await browser.newContext();
 const response=await owner.request.post(server.url+'/api/auth/register',{headers,data:{username:'lb_settings_player',password:'local-leaderboard-settings'}});
 assert.equal(response.status(),201);
 const {user}=await response.json();
 const player={name:'PLAYER',rating:16.5,level:50},scores=[{id:2652,level_index:3,score:1008000}];
 await server.DB.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,preferences,summary_meta,synced_at) VALUES('lb-settings',?,'lxns','oauth','12345678','',?,'{}',?,?)")
  .bind(user.id,JSON.stringify({player,scores,meta:{version:24500}}),JSON.stringify({player,cnOp:110000,cnRating:16.5,partial:false}),Date.now()).run();
 const fish={name:'FISH',rating:17};
 await server.DB.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,preferences,summary_meta,synced_at) VALUES('lb-fish',?,'fish','fish','lb-second','',?,'{}',?,?)")
  .bind(user.id,JSON.stringify({player:fish,scores,meta:{version:24500}}),JSON.stringify({player:fish,cnOp:115000,cnRating:17,partial:false}),Date.now()).run();
 await server.DB.prepare("UPDATE users SET active_source_id='lb-settings' WHERE id=?").bind(user.id).run();
 const failures=[];
 let enabled=false;
 for(const theme of THEMES.filter(t=>['xvx','mate','paradiselost','clean-light','clean-dark'].includes(t.id))){
  for(const context of [guest,owner]){
   const page=await context.newPage();
   page.on('pageerror',err=>errors.push(err.message));
   await page.addInitScript(data=>{for(const [k,v] of Object.entries(data))localStorage.setItem(k,v);},theme.storage);
   await page.goto(server.url);
   await page.waitForFunction(owned=>!queryBusy&&(owned?!!current?.sourceId:!!document.querySelector('#guestDemoPreset')),context===owner);
   await page.locator('[data-tab=leaderboard]').click();
   await page.locator('.lb-row107').first().waitFor();
   const open=page.locator('#openLeaderboardSettings'),dialog=page.locator('#leaderboardSettings[open]');
   const toggle=dialog.locator('[name=bestAcrossSources]');
   if(context===owner){
    await open.click();
    await dialog.waitFor();
    assert.equal(await toggle.isChecked(),enabled);
    await toggle.check();
    await dialog.locator('select[name=board-rating]').selectOption('off');
    await dialog.locator('select[name=board-song]').selectOption('anonymous');
    await dialog.locator('select[name=board-challenge]').selectOption('anonymous');
    await page.evaluate(()=>document.fonts.ready);
   }
   for(const {width,height,id} of VIEWPORTS){
    await page.setViewportSize({width,height});
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
    if(context===guest){
     assert.equal(await open.count(),0);
     assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,theme.id+' guest '+id);
     continue;
    }
    const problems=await dialog.evaluate(inspect);
    if(problems.length)failures.push([theme.id,id,problems]);
    if(theme.id==='xvx'&&[375,1440].includes(width))await page.screenshot({path:join(tmpdir(),'lb-settings-'+width+'.png'),animations:'disabled'});
    if(process.env.LB_AUDIT_SHOTS&&[320,812].includes(width))await page.screenshot({path:join(tmpdir(),'lb-'+theme.id+'-'+width+'.png'),animations:'disabled'});
   }
   if(context===owner){
    enabled=!enabled;
    await toggle.setChecked(enabled);
    const saved=page.waitForResponse(r=>r.url().endsWith('/api/leaderboard/preferences')&&r.request().method()==='PATCH');
    await dialog.locator('button[type=submit]').click();
    assert.equal((await (await saved).json()).leaderboard.bestAcrossSources,enabled);
    await dialog.waitFor({state:'hidden'});
    await page.locator('.lb-row107').filter({hasText:enabled?'FISH':'PLAYER'}).first().waitFor();
    await open.click();
    assert.equal(await toggle.isChecked(),enabled);
    assert.equal(await dialog.locator('[name=board-song]').inputValue(),'anonymous');
    assert.equal(await dialog.locator('[name=board-challenge]').inputValue(),'anonymous');
   }
   await page.close();
  }
 }
 assert.deepEqual(errors,[]);
 if(failures.length)console.error(JSON.stringify(failures));
 assert.equal(failures.length,0,'failed layouts '+failures.map(f=>f.slice(0,2).join('/')).join(', '));
 console.log('PASS leaderboard settings: 5 themes × 6 viewports, guest and signed-in, no clipping or wrapping, persisted toggle.');
}finally{
 await browser.close();
 await server.close();
}
