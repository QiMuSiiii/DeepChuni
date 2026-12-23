import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';
const source=(await Promise.all(['board-art','share-export'].map(name=>fs.readFile(new URL('../src/'+name+'.js',import.meta.url),'utf8')))).join('\n');
const domain=await fs.readFile(new URL('../src/domain.js',import.meta.url),'utf8');
const labels=[];
const ctx2d=new Proxy({measureText:s=>({width:String(s).length*11}),createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}}),fillText:(s,x,y)=>labels.push({s:String(s),x,y})},{get:(o,k)=>k in o?o[k]:(()=>{})});
const sandbox=vm.createContext({URL,setTimeout,clearTimeout,console,Promise,location:{origin:'https://test.local',protocol:'https:',href:'https://test.local/'},
 Image:class{set src(value){if(value)Promise.resolve().then(()=>this.onerror?.());}},COLORS:['green','orange','red','purple','black'],DIFF:['BAS','ADV','EXP','MAS','ULT'],RANKS:[['sssp',1009000,'SSS+','#d8a2e9'],['sss',1007500,'SSS','#f0c64e'],['ssp',1005000,'SS+','#e5a25b'],['ss',1000000,'SS','#de8062'],['sp',990000,'S+','#a5c0e5'],['s',975000,'S','#70b6da'],['aaa',950000,'AAA','#96b5ae'],['aa',925000,'AA','#9aacb9'],['a',900000,'A','#99a2b6'],['bbb',800000,'BBB','#969eb0'],['bb',700000,'BB','#8c94a7'],['b',600000,'B','#868fa1'],['c',500000,'C','#7d8799'],['d',0,'D','#77808f']],
 fixed:n=>Math.floor(n*100+1e-7)/100+'',opFixed:(n,p=2)=>Number.isFinite(n)?(Math.floor(n*10**p+1e-7)/10**p).toFixed(p):'—',
 document:{fonts:{ready:Promise.resolve()},body:{dataset:{artTheme:'xvx'}},createElement:tag=>{assert.equal(tag,'canvas');return {width:0,height:0,getContext:()=>ctx2d};}}});
vm.runInContext(domain+'\n'+source,sandbox);
const run=s=>vm.runInContext(s,sandbox);
sandbox.all=Array.from({length:70},(_,i)=>({id:i+1,level_index:3,title:'Song '+(i+1),version:i<40?24000:25000,chartVersion:i<40?24000:25000,played:true,score:1009900,rating:17-i*.01,constant:15,level:'15',full_combo:i%2?'alljustice':null}));
let chosen=run('shareExportSelection(all,{version:25000})');
assert.deepEqual(Array.from(chosen.groups,g=>g.rows.length),[30,20]);
assert.equal(chosen.groups[0].rows[0].id,1);
assert.equal(chosen.groups[1].rows[0].id,41);
assert.equal(run('shareExportSelection(all,{version:22500}).groups.length'),1);
sandbox.activeList=[sandbox.all[0],sandbox.all[0],sandbox.all[45]];
chosen=run('shareExportSelection(all,{active:true,activeList,version:25000})');
assert.deepEqual(Array.from(chosen.groups,g=>g.rows.length),[1,1]);
chosen=run('shareExportSelection(all,{active:true,mode:"old30",activeList,version:25000})');
assert.equal(chosen.groups.length,1);assert.equal(chosen.groups[0].rows.length,1);
chosen=run('shareExportSelection(all,{active:true,mode:"mixed50",activeList,version:25000})');
assert.equal(chosen.custom,true);assert.equal(chosen.groups[0].rows.length,2);
assert.equal(run('shareExportAssetURL("https://other.test/track.png")'),null);
assert.equal(run('shareExportAssetURL("javascript:alert(1)")'),null);
assert.equal(run('shareExportAssetURL("/theme/art-xvx-pc")'),'https://test.local/theme/art-xvx-pc');
assert.equal(run('shareExportAssetURL("data:image/svg+xml;base64,AA==")'),null);
assert.equal(run('shareExportAssetURL("data:image/png;base64,AA==")'),'data:image/png;base64,AA==');
assert.equal(run('shareExportSafeFilename("a/b:c?d")'),'a-b-c-d');
sandbox.model={kind:'b50',theme:'mate',board:'gold',name:'Test Player',demo:false,hideCode:true,friendCode:'',avatar:'/theme/avatar',totalLevel:624,
 rating:17.12,ratingLabel:'虹极',ratingTier:'extreme',profileRatingLabel:'国服主页 RATING',ratingLegacy:false,selectionLegacy:false,
 region:'cn',versionName:'MATE',version:25000,op:{op:100000,max:110000,pct:90.909,missing:false},groups:run('shareExportSelection(all,{version:25000}).groups'),
 label:'B30 + N20',selectedCount:50,selectedMean:17,filtered:false,custom:false,date:'2026/11/08'};
const canvas=await run('shareExportRender(model,"hd",()=>{})');
assert.equal(canvas.width,1920);
assert.ok(canvas.height>2000);
assert.equal(labels.filter(x=>/^Song \d+$/.test(x.s)).length,50,'all 50 cards render even when every artwork request fails');
assert.ok(labels.some(x=>x.s.includes('国服主页 RATING')));
assert.ok(labels.some(x=>x.s.includes('好友码已隐藏')));
assert.ok(labels.every(l=>l.y>=0&&l.y<=canvas.height&&l.x>=0&&l.x<=canvas.width),'all text stays within image');
sandbox.model.kind='profile';
const profile=await run('shareExportRender(model,"mobile",()=>{})');
assert.equal(profile.width,1600);assert.ok(profile.height>=920&&profile.height<=1200);
console.log('Passed: B30/N20/custom/filter export selection, same-origin image protection, hidden code, all 50 cards with failed art, mobile/HD geometry and explicit Rating scope.');

