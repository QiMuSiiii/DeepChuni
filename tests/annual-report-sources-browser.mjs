// The annual report shows the same profile as the home page: the chosen source, the merge strategy and the region.
// Scores come from stand-ins for 落雪 and 水鱼 through real binding and syncing; the expected numbers are worked out here.
import {showSources} from './server-view-page.mjs';
import assert from 'node:assert/strict';
import {server,browser,errors,run} from './annual-report-studio.mjs';
import {upstreams} from './score-upstreams.mjs';

const up=upstreams(),DB=server.DB,URLS=server.url,day=(m,d)=>Date.parse(`2026-${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}T04:00:00Z`);
const catalogOf=async query=>(await (await fetch(URLS+'/api/catalog/query?'+query)).json());
const [cn,jp]=await Promise.all([catalogOf('region=cn&constantVersion=24527&withWe=1'),catalogOf('region=jp&constantVersion=25500')]);
const masters=c=>c.songs.filter(s=>!s.disabled&&!s.deleted).flatMap(s=>(s.difficulties||[]).filter(d=>d.difficulty===3&&Number(d.level_value)>=13.5).map(d=>({id:s.id,title:s.title,c:Number(d.level_value)}))).sort((a,b)=>b.c-a.c||a.id-b.id);
const known=new Set(up.charts.map(c=>c.id)),shared=masters(cn).filter(c=>known.has(c.id)),cnIds=new Set(cn.songs.map(s=>s.id)),jpOnly=masters(jp).filter(c=>!cnIds.has(c.id));
assert.ok(shared.length>200&&jpOnly.length>30&&cn.worldsEndSongs.length>3);
const marks=[null,'fullcombo','alljustice'],score=(chart,value,mark=0)=>({chart,score:value,mark:marks[mark]});
// 落雪 has charts 0–119 and 水鱼 80–199, each better on some of the shared ones. Then one play reaches both sites (90),
// one only 落雪 (30), and the biggest rise only 水鱼, on a chart 落雪 does not have (190).
// Harder charts are SSS+ already, because a song that answers one title is not used for the next.
const better=(list,changes)=>list.map(r=>changes[shared.indexOf(r.chart)]?{...r,score:changes[shared.indexOf(r.chart)]}:r);
const early={
 lxns:better(shared.slice(0,120).map((c,i)=>score(c,1004000+i*37%50*100,i%9?+(i%4===0):2)),{1:1009500,30:1006000,90:1000000}),
 fish:better(shared.slice(80,200).map((c,j)=>{const i=j+80;return score(c,1004000+i*37%50*100+(i%3?-2500:1000),i%7?+(i%5===0):2);}),{81:1009500,90:1001000,190:990000})
};
const late={lxns:better(early.lxns,{30:1008000,90:1009200}),fish:better(early.fish,{90:1009200,190:1009900})};
const synced=late.fish.map(r=>({...r,score:1009500}));
const rank=mark=>marks.indexOf(mark??null);
function merged(strategy,own,other){
 const all=new Map(own.map(r=>[r.chart.id,{...r}]));
 if(strategy!=='single')for(const r of other){const held=all.get(r.chart.id);if(!held)all.set(r.chart.id,{...r});else if(strategy==='best'){held.score=Math.max(held.score,r.score);if(rank(r.mark)>rank(held.mark))held.mark=r.mark;}}
 return [...all.values()];
}
const counted=list=>({played:list.length,sssp:list.filter(r=>r.score>=1009000).length,sss:list.filter(r=>r.score>=1007500).length,aj:list.filter(r=>rank(r.mark)>1).length,fc:list.filter(r=>r.mark).length});
// Every register, binding and sync counts against the visitor's limit, which is not what is tested here.
const calm=()=>DB.prepare('DELETE FROM auth_attempts').run();

async function visitor(name,modes){
 const ctx=await browser.newContext({viewport:{width:1440,height:900}}),page=await ctx.newPage();page.setDefaultTimeout(10000);page.on('pageerror',e=>errors.push(name+': '+e.message));
 const post=async(path,data)=>{await calm();const r=await page.request.post(URLS+path,{headers:{Origin:URLS},data});assert.ok(r.ok(),path+' '+await r.text());return r.json();};
 await post('/api/auth/register',{username:name,password:'annual-sources-2026',displayName:name});
 const user=(await (await page.request.get(URLS+'/api/session')).json()).user,ids={};
 for(const mode of modes)ids[mode]=(await post('/api/sources',{mode,token:name})).sourceId;
 const requests=[];page.on('request',r=>requests.push(new URL(r.url()).pathname+new URL(r.url()).search));
 const ready=()=>page.waitForFunction(()=>typeof current!=='undefined'&&current?.sourceId&&!queryBusy&&queryCatalog,{},{timeout:30000});
 const visit=async()=>{await page.goto(URLS+'/',{waitUntil:'domcontentloaded'});await ready();};
 const status=text=>page.waitForFunction(text=>document.querySelector('.ar-status')?.textContent.includes(text),text,{timeout:10000});
 const read=()=>page.evaluate(()=>{
  const d=JSON.parse(localStorage.getItem('chuni-annual-report-draft:v1')),text=q=>document.querySelector(q)?.textContent??'',number=v=>Number(String(v).replaceAll(',',''));
  document.querySelector('[data-ar-tab="info"]').click();const stat=k=>text(`[data-ar-stat="${k}"] b`);
  return {counts:Object.fromEntries(['played','sssp','sss','aj','fc'].map(k=>[k,number(stat(k))||0])),growth:number(stat('opGain').replace('+',''))||0,rating:d.ratingNow,start:d.ratingStart,end:d.rating2026,level:d.level,plays:d.plays,trend:d.trend,
   picks:Object.fromEntries(d.picks.filter(v=>v.auto).map(v=>[v.auto,[v.caption,v.badge,v.onlyIn].filter(Boolean).join(' | ')])),order:d.picks.map(v=>v.label),gain:d.picks.find(v=>v.auto==='gain'),tile:d.tiles.find(t=>t.auto==='opGain'),source:text('.ar-source'),status:text('.ar-status'),
   home:{rating:text('#playerRating'),played:number(text('#sqStatPlayed')),sssp:number(text('#sqStatSssp')),aj:number(text('#sqStatAj'))}};
 });
 const open=async(done='已读取当前档案')=>{await page.evaluate(()=>window.openAnnualReportDialog());await status(done);return read();};
 const close=()=>page.evaluate(()=>document.querySelector('#annualReportDialog').close());
 const use=async id=>{await showSources(page,[id]);await page.waitForFunction(id=>current.sourceId===id,id);};
 const strategy=async m=>{
  const order=await page.evaluate(()=>[current.sourceId,...cloudSources.map(s=>s.id).filter(id=>id!==current.sourceId)]);
  return showSources(page,m==='single'?order.slice(0,1):order,m==='primary_fill'?m:'best');
 };
 // The report must agree with what the home page shows, whatever the numbers are.
 const agrees=(r,note)=>assert.deepEqual([r.rating,r.counts.played,r.counts.sssp,r.counts.aj],[r.home.rating,r.home.played,r.home.sssp,r.home.aj],'Same as the home page '+note);
 return {ctx,page,post,user,ids,requests,visit,ready,status,read,open,close,use,strategy,agrees};
}
const days=async(id,list)=>{const rows=(await DB.prepare('SELECT id FROM source_snapshots WHERE source_id=? ORDER BY id').bind(id).all()).results;assert.equal(rows.length,list.length);for(const [i,row] of rows.entries())await DB.prepare('UPDATE source_snapshots SET recorded_at=? WHERE id=?').bind(list[i],row.id).run();};
const snapshot=async(ids,n)=>{for(let i=0;i<60;i++){if((await DB.prepare('SELECT COUNT(*) AS n FROM source_snapshots WHERE source_id IN (?,?)').bind(ids.personal,ids.fish).first()).n>=n)return;await new Promise(r=>setTimeout(r,50));}assert.fail('Snapshots were not written');};

// Each source as the current one, with each strategy; then a sync while the page stays open.
async function strategies(){
 const name='sources_both',we=cn.worldsEndSongs.slice(0,3).map(s=>({...score({id:s.id,title:s.title},1010000),level:5}));
 up.set('lxns:'+name,[...early.lxns,...we],{profile:{level:20,reborn_count:2},trend:{23000:[{date:'2026-01-05T04:00:00Z',rating:15.02},{date:'2026-08-30T04:00:00Z',rating:16.17},{date:'2026-09-20T04:00:00Z',rating:14}]}});up.set('fish:'+name,early.fish);
 const {ctx,page,post,ids,requests,visit,open,close,use,strategy,agrees}=await visitor(name,['personal','fish']);
 await snapshot(ids,2);up.set('lxns:'+name,[...late.lxns,...we]);up.set('fish:'+name,late.fish);
 for(const id of [ids.personal,ids.fish])await post(`/api/sources/${id}/sync`,{});
 await snapshot(ids,4);await days(ids.personal,[day(9,12),day(11,20)]);await days(ids.fish,[day(10,3),day(11,21)]);
 await visit();
 const label={personal:'落雪',fish:'水鱼'},site={personal:'lxns',fish:'fish'};
 for(const own of ['personal','fish']){
  const other=own==='fish'?'personal':'fish';await use(ids[own]);
  for(const mode of ['single','best','primary_fill']){
   await strategy(mode);await page.waitForFunction(n=>document.querySelector('#sqStatPlayed').textContent===String(n),merged(mode,late[site[own]],late[site[other]]).length);
   requests.length=0;const r=await open(),note=label[own]+' '+mode,before=merged(mode,early[site[own]],early[site[other]]),now=merged(mode,late[site[own]],late[site[other]]),alone=mode==='single';
   assert.deepEqual(r.counts,counted(now),note);agrees(r,note);
   assert.equal(r.source,label[own]+' · '+{single:'单源',best:`最优（含${label[other]}）`,primary_fill:`补全（含${label[other]}）`}[mode]+' · 国服 中二节奏2027');
   // Growth compares two whole profiles, so plays that both sites received count once.
   const op=await page.evaluate(lists=>lists.map(list=>calculateOP(rowsForCharts(chartsForCatalog(queryCatalog),list,preferences(),queryCatalog.meta.version,queryCatalog),true).op),[before,now].map(list=>list.map(v=>({id:v.chart.id,level_index:3,score:v.score,full_combo:v.mark}))));
   assert.ok(op[1]>op[0]&&Math.abs(r.growth-(op[1]-op[0]))<.011,note+' '+JSON.stringify([r.growth,op]));assert.equal(r.tile.caption,own==='fish'&&alone?'自 10 月 3 日起':'自 9 月 12 日起');
   // 年度之最 takes the best of both sites, whatever the home page merges.
   const [then,since]=[early,late].map(v=>merged('best',v[site[own]],v[site[other]])),rise=since.map(v=>[v.chart.id,v.score-(then.find(b=>b.chart.id===v.chart.id)?.score??v.score)]).sort((a,b)=>b[1]-a[1])[0];
   assert.equal(r.gain.songId,String(rise[0]),note);assert.ok(r.gain.badge.includes(`+${rise[1].toLocaleString('en-US')} 分`),r.gain.badge);
   // 水鱼 has no level and no Rating history. They are only taken from 落雪 where it is merged.
   const lxns=own==='personal'||!alone;assert.equal(r.level,lxns?'20':'',note);assert.deepEqual([r.start,r.end],lxns?['15.02','16.17']:['',''],note);
   if(!lxns)assert.ok(!requests.some(v=>v.includes('kind=trend')),note);assert.deepEqual(r.trend.map(v=>v[0]),lxns?own==='personal'&&alone||mode==='primary_fill'&&own==='personal'?[1,8,9,11]:mode==='best'?[1,8,9,10,11]:[1,8,10,11]:[10,11],note);
   // The picture itself does not name the source.
   assert.ok(!(await page.locator('#ar-canvas').evaluate(c=>JSON.stringify(c.reportText||[]))).includes('水鱼'));
   await close();
  }
 }
 // A plan that includes manual scores keeps the report's growth: manual scores have no history of their own.
 // This one is lower than the synced score of its chart, so only its taking part shows.
 await page.evaluate(async id=>{manualScores=(await api('/api/manual-scores',{method:'POST',body:JSON.stringify({id,level_index:3,score:900000,full_combo:null})})).scores;},late.lxns[0].chart.id);
 await use(ids.personal);
 await showSources(page,await page.evaluate(()=>[current.sourceId,...cloudSources.map(s=>s.id).filter(id=>id!==current.sourceId),'manual']));
 await page.waitForFunction(n=>document.querySelector('#sqStatPlayed').textContent===String(n),merged('best',late.lxns,late.fish).length);
 const manualOp=await page.evaluate(lists=>lists.map(list=>calculateOP(rowsForCharts(chartsForCatalog(queryCatalog),list,preferences(),queryCatalog.meta.version,queryCatalog),true).op),[merged('best',early.lxns,early.fish),merged('best',late.lxns,late.fish)].map(list=>list.map(v=>({id:v.chart.id,level_index:3,score:v.score,full_combo:v.mark}))));
 const manualReport=await open();
 assert.ok(manualReport.source.includes('手动成绩'),'The report names manual scores in the plan: '+manualReport.source);
 assert.ok(manualOp[1]>manualOp[0]&&Math.abs(manualReport.growth-(manualOp[1]-manualOp[0]))<.011,'Growth stays when the plan includes manual scores: '+JSON.stringify([manualReport.growth,manualOp]));
 await close();
 // After a sync the report opened before shows the new profile, and so does the other source that merges it.
 up.set('fish:'+name,synced);await calm();await strategy('best');await page.evaluate(id=>syncCloud(id),ids.fish);await page.waitForFunction(n=>!syncBusy&&document.querySelector('#sqStatSssp').textContent===String(n),counted(merged('best',late.lxns,synced)).sssp);
 assert.equal(await page.evaluate(()=>current.sourceId),ids.personal,'国服 keeps the profile of its first source');
 let r=await open();assert.deepEqual(r.counts,counted(merged('best',late.lxns,synced)));agrees(r,'after a sync');await close();
 await use(ids.personal);await strategy('best');await page.waitForFunction(n=>document.querySelector('#sqStatSssp').textContent===String(n),counted(merged('best',late.lxns,synced)).sssp);
 r=await open();assert.deepEqual(r.counts,counted(merged('best',late.lxns,synced)));agrees(r,'merged after a sync');
 // The source chosen last opens on every device, also on one that showed another before.
 const other=await browser.newContext({storageState:{cookies:await ctx.cookies(),origins:[{origin:URLS,localStorage:[{name:'chuni-active',value:'cloud-'+ids.fish}]}]}}),fresh=await other.newPage();
 await page.evaluate(()=>rememberTask);
 await fresh.goto(URLS+'/',{waitUntil:'domcontentloaded'});await fresh.waitForFunction(()=>typeof current!=='undefined'&&current?.sourceId);assert.equal(await fresh.evaluate(()=>current.sourceId),ids.personal);
 await other.close();await ctx.close();
}
// The merged source is slow, fails, and comes back while the report is open.
async function arrival(){
 const name='sources_late';up.set('lxns:'+name,late.lxns);up.set('fish:'+name,late.fish);
 const {ctx,page,ids,visit,status,read,open,close,use,strategy,agrees}=await visitor(name,['personal','fish']);
 let release,mode='wait';const gate=new Promise(resolve=>{release=resolve;});
 await page.addInitScript(id=>{localStorage.setItem('chuni-merge-strategy-105','"best"');localStorage.setItem('chuni-active',id);},'cloud-'+ids.personal);
 await page.route('**/api/sources/'+ids.fish,async r=>{if(mode==='wait')await gate;if(mode==='fail')return r.fulfill({status:503,json:{error:'busy'}});return r.continue();});
 await visit();let r=await open('正在读取水鱼的成绩');assert.deepEqual(r.counts,counted(late.lxns));assert.equal(r.tile,undefined,'No growth is claimed before every source is there');
 mode='fail';release();await status('水鱼的成绩读取失败');const retry=page.locator('[data-ar-action="retry"]');assert.ok(await retry.isVisible());
 mode='ok';await retry.click();await status('已读取当前档案');r=await read();assert.deepEqual(r.counts,counted(merged('best',late.lxns,late.fish)));agrees(r,'after a late source');assert.ok(await retry.isHidden());await close();
 // Records that cannot be read are named, and can be asked for again.
 let broken=true;await page.route('**/growth?kind=annual**',v=>broken?v.fulfill({status:503,json:{error:'busy'}}):v.continue());
 r=await open('读取失败');assert.equal(r.status,'2026 年记录读取失败');assert.deepEqual(r.counts,counted(merged('best',late.lxns,late.fish)));
 broken=false;await retry.click();await status('已读取当前档案');await close();
 // 水鱼 joined in December and already had the play 落雪 recorded in May. That rise stays, and what 水鱼 brought along is none.
 const summary=JSON.stringify({region:'cn',rating:15}),add=(id,at,changes=[])=>DB.prepare('INSERT INTO source_snapshots(source_id,recorded_at,fingerprint,summary,changes,records) VALUES(?,?,?,?,?,?)').bind(id,at,id+at,summary,JSON.stringify(changes),'[]').run();
 await DB.prepare('DELETE FROM source_snapshots WHERE source_id IN (?,?)').bind(ids.personal,ids.fish).run();
 const play=late.lxns[90],was=late.lxns.map(r=>r===play?{...r,score:1000000}:r);await add(ids.personal,day(3,1));await add(ids.personal,day(5,1),[{id:play.chart.id,level_index:3,before:1000000,after:play.score,beforeMark:play.mark,afterMark:play.mark}]);await add(ids.fish,day(12,1));
 const [from,to]=await page.evaluate(lists=>lists.map(list=>calculateOP(rowsForCharts(chartsForCatalog(queryCatalog),list,preferences(),queryCatalog.meta.version,queryCatalog),true).op),[was,late.lxns].map(list=>list.map(v=>({id:v.chart.id,level_index:3,score:v.score,full_combo:v.mark}))));
 for(const [own,m] of [['personal','best'],['fish','primary_fill']]){
  await use(ids[own]);await strategy(m);r=await open();assert.ok(to>from&&Math.abs(r.growth-(to-from))<.011,m+' '+JSON.stringify([r.growth,to-from]));assert.equal(r.tile.caption,'自 3 月 1 日起');
  assert.deepEqual([r.gain.songId,r.gain.badge.includes('+9,200 分（3 月 1 日起）')],[String(play.chart.id),true],r.gain.badge);await close();
 }
 await ctx.close();
}
// A 日服 card is counted with the 日服 catalog on every page.
async function region(){
 const name='sources_card';up.set('lxns:'+name,late.lxns,{profile:{level:20}});
 const {ctx,page,ids,user,visit,status,read,open,close,strategy,agrees}=await visitor(name,['personal']),card=crypto.randomUUID(),now=Date.now();
 const plays=[...jpOnly.slice(0,20).map((c,i)=>score(c,1009100+i,i%5?0:2)),...shared.slice(0,15).map((c,i)=>score(c,1007600+i))],scores=plays.map((r,i)=>({id:r.chart.id,level_index:3,score:r.score,full_combo:r.mark,play_count:i+1}));
 await DB.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,synced_at,bound_at,preferences,source_tag) VALUES(?,?,'rinnet','rinnet','rin-1','x',?,?,?,'{}','other')").bind(card,user.id,JSON.stringify({player:{name:'日服卡',rating:12.3,total_play_count:321},scores,recents:[],jsonCatalog:'jp',meta:{provider:'RinNET',readAt:new Date().toISOString()}}),now,now).run();
 for(const [at,rating] of [[day(10,2),11.5],[day(12,1),12.3]])await DB.prepare('INSERT INTO source_snapshots(source_id,recorded_at,fingerprint,summary,changes,records) VALUES(?,?,?,?,?,?)').bind(card,at,'f'+at,JSON.stringify({region:'jp',rating,op:1}),'[]','[]').run();
 await page.addInitScript(id=>localStorage.setItem('chuni-active',id),'cloud-'+card);await visit();await showSources(page,[card]);await page.waitForFunction(id=>current.sourceId===id,card);
 const seen=[];for(const tab of ['profile','records']){
  await page.locator(`.tabs [data-tab="${tab}"]`).click();const r=await open();assert.deepEqual(r.counts,counted(plays),tab);agrees(r,'日服 '+tab);assert.equal(r.source,'RinNET · 单源 · 日服 '+await page.evaluate(()=>versionLabel(CONSTANT_VERSIONS.find(v=>v.version===25500))));
  assert.deepEqual([r.trend,r.plays,r.level],[[[10,11.5],[12,12.3]],'321','']);seen.push(r.rating);await close();
 }
 assert.equal(seen[0],seen[1]);
 // Opened before the 日服 catalog is there, the report keeps the entries the player arranged and fills them in later.
 const picks=()=>page.evaluate(()=>{const key='chuni-annual-report-draft:v1',d=JSON.parse(localStorage.getItem(key));return d.picks.map(v=>[v.label,v.auto,v.songId]);}),arranged=await picks();assert.ok(arranged.some(v=>v[1]==='rating'));
 const load=await page.evaluate(()=>{const key=libraryRegion+':'+constantVersion;queryCatalogCache.delete(key);queryCatalog=null;queryBusy=true;activeQueryKey=key;return key;});assert.equal(load,'jp:25500');
 await open('正在读取曲库');assert.deepEqual(await picks(),arranged);
 await page.evaluate(()=>{queryBusy=false;ensureQueryCatalog();});await status('已读取当前档案');assert.deepEqual(await picks(),arranged);assert.deepEqual((await read()).counts,counted(plays));await close();
 // Merging adds the scores of the CN source. Its level and Rating belong to another scale.
 await strategy('best');await page.waitForFunction(()=>Number(document.querySelector('#sqStatPlayed').textContent)>35);const r=await open();
 assert.equal(r.counts.played,merged('best',plays,late.lxns).length);agrees(r,'日服 merged');assert.deepEqual([r.source,r.level,r.start,r.trend],['RinNET · 最优（含落雪） · 日服 '+await page.evaluate(()=>versionLabel(CONSTANT_VERSIONS.find(v=>v.version===25500))),'','',[[10,11.5],[12,12.3]]]);await ctx.close();
}
// 年度之最 looks at every bound source with the catalog of its own region, while the numbers stay with the home page.
async function range(){
 const name='sources_range',own=shared.slice(60,90).map((c,i)=>score(c,1009100+i,i%4?0:2));up.set('lxns:'+name,own,{profile:{level:20}});
 const {ctx,page,ids,user,visit,read,open,close,agrees}=await visitor(name,['personal']),card=crypto.randomUUID(),now=Date.now();
 // The card has harder songs that CN does not have, one of them played most often, and AJC on a shared one.
 const [top,most]=jpOnly,both=shared[5],plays=[[top,1009500,2,5],[most,1000000,0,88],[both,1010000,2,3],[shared[70],1010000,2,1]].map(([c,v,m,n])=>({id:c.id,level_index:3,score:v,full_combo:v===1010000?'alljusticecritical':marks[m],play_count:n}));
 assert.ok(top.c>both.c&&both.c>shared[60].c);
 await DB.prepare("INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,synced_at,bound_at,preferences,source_tag) VALUES(?,?,'rinnet','rinnet','rin-2','x',?,?,?,'{}','other')").bind(card,user.id,JSON.stringify({player:{name:'日服卡',rating:12.3},scores:plays,recents:[],jsonCatalog:'jp',meta:{provider:'RinNET',readAt:new Date().toISOString()}}),now,now).run();
 await page.addInitScript(id=>localStorage.setItem('chuni-active',id),'cloud-'+ids.personal);await visit();
 const chart=c=>'MAS '+c.c,settled=()=>page.waitForFunction(()=>document.querySelector('#ar-canvas').dataset.ready==='true'&&document.querySelector('.ar-status').textContent.includes('已读取当前档案')),tab=t=>page.locator(`[data-ar-tab="${t}"]`).click();
 const chips=()=>page.locator('[data-ar-source]').evaluateAll(all=>all.map(b=>b.textContent+' '+b.getAttribute('aria-pressed')));
 let r=await open();assert.deepEqual(r.counts,counted(own),'The numbers keep to 落雪');agrees(r,'with a card that is not merged');assert.equal(r.source,'落雪 · 单源 · 国服 中二节奏2027');
 assert.equal(r.picks.rating,`${top.title} | ${chart(top)} · 1,009,500 AJ | jp`);assert.equal(r.picks.ajc,`${both.title} | ${chart(both)} · 1,010,000 AJC`);
 await tab('content');assert.deepEqual(await chips(),['落雪 true','RinNET true']);
 await page.locator('[data-ar-title="游玩次数最多"]').click();assert.equal((await read()).picks.plays,`${most.title} | ${chart(most)} · 累计 88 次 | jp`);await tab('content');
 // Leaving the card out gives the songs of 落雪; one source always stays.
 await page.locator(`[data-ar-source="${card}"]`).click();await settled();assert.deepEqual(await chips(),['落雪 true','RinNET false']);
 assert.equal(await page.evaluate(()=>document.activeElement.textContent),'RinNET','The switch keeps its focus');
 r=await read();assert.ok(!Object.values(r.picks).some(v=>v.endsWith('| jp')),JSON.stringify(r.picks));assert.ok(r.picks.rating.includes(shared[60].title)||r.picks.rating.includes(chart(shared[60])),r.picks.rating);
 await tab('content');await page.locator(`[data-ar-source="${ids.personal}"]`).click();assert.match(await page.locator('.ar-status').textContent(),/至少保留一个数据源/);assert.deepEqual(await chips(),['落雪 true','RinNET false']);
 await page.locator(`[data-ar-source="${card}"]`).click();await settled();assert.ok((await read()).picks.rating.endsWith('| jp'));
 // A song only the 日服 catalog has is found with the score of the card.
 await tab('content');await page.locator('[data-ar-slot]').nth(1).click();const field=page.locator('.ar-slot-form [data-ar-field$=".caption"]');await field.fill(most.title);
 const hit=page.locator(`.ar-song-results [data-ar-song="${most.id}"][data-ar-level="3"]`);await hit.waitFor();await page.waitForFunction(id=>document.querySelector(`.ar-song-results [data-ar-song="${id}"][data-ar-level="3"]`)?.textContent.includes('1,000,000 · 日服'),String(most.id));
 await hit.click();assert.equal(await page.evaluate(()=>{const v=JSON.parse(localStorage.getItem('chuni-annual-report-draft:v1')).picks[1];return [v.score,v.onlyIn].join();}),'1000000,jp');
 // The order the player arranged stays when the card arrives late on a new page.
 const arranged=(await read()).order;await close();let release;const gate=new Promise(resolve=>{release=resolve;});
 await page.route('**/api/sources/'+card,async v=>{await gate;await v.continue();});await visit();
 // The browser keeps a copy of every source; without it the card has to be read again.
 await page.evaluate(id=>window.idbCache105.invalidateSource(id),card);r=await open('正在读取RinNET的成绩');assert.deepEqual(r.order,arranged);assert.ok(['rating','plays'].every(k=>r.picks[k].endsWith('| jp')),'What only the card has stays meanwhile '+JSON.stringify(r.picks));
 release();await settled();r=await read();assert.deepEqual(r.order,arranged);
 // 管理数据源 opens on top of the report, and the numbers follow what is changed there.
 await page.locator('[data-ar-action="sources"]').click();await page.locator('#siteAccountDialog[open] #accountMergeSection351 button').click();
 // 国服 has one source, so only 综合 has something to set, and there are no entered scores to list.
 assert.deepEqual([await page.locator('#sourcePlanDialog [data-plan-view]').count(),await page.locator('#sourcePlanDialog .source-plan-row').count()],[0,2]);
 await page.locator('#sourcePlanDialog [data-plan-mode="best"]').click();
 await page.locator('#sourcePlanDialog [data-plan-save]').click();
 await page.locator('#sourcePlanDialog').waitFor({state:'hidden'});await page.evaluate(()=>chooseServerView('all'));
 assert.ok(await page.locator('#siteAccountDialog').evaluate(d=>d.open));
 await page.keyboard.press('Escape');
 await page.waitForFunction(()=>!document.querySelector('#siteAccountDialog').open&&document.querySelector('.ar-source')?.textContent.startsWith('落雪 · 最优（含RinNET）'));assert.ok(await page.locator('#annualReportDialog').evaluate(d=>d.open));
 await settled();r=await read();agrees(r,'after merging the card');assert.equal(r.counts.played,own.length+1,'Songs CN does not have stay out of the numbers');
 await ctx.close();
}
await run('annual-report-sources-browser: 2 sources × 3 strategies, sync, late and failing sources, 日服 card, range of 年度之最',[strategies],[arrival,region,range]);
