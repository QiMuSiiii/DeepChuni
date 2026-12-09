// Shared rules for presentation settings and custom lists. No game thresholds are inferred here.
const CONSTANT_VERSIONS=[
 {version:10000,title:'CHUNITHM'},
 {version:10500,title:'CHUNITHM PLUS'},
 {version:11000,title:'CHUNITHM AIR'},
 {version:11500,title:'CHUNITHM AIR PLUS'},
 {version:12000,title:'CHUNITHM STAR'},
 {version:12500,title:'CHUNITHM STAR PLUS'},
 {version:13000,title:'CHUNITHM AMAZON'},
 {version:13500,title:'CHUNITHM AMAZON PLUS'},
 {version:14000,title:'CHUNITHM CRYSTAL'},
 {version:14500,title:'CHUNITHM CRYSTAL PLUS'},
 {version:15000,title:'CHUNITHM PARADISE'},
 {version:15500,title:'CHUNITHM PARADISE LOST'},
 {version:20000,title:'CHUNITHM NEW'},
 {version:20500,title:'CHUNITHM NEW PLUS'},
 {version:21000,title:'CHUNITHM SUN'},
 {version:21500,title:'CHUNITHM SUN PLUS'},
 {version:22000,title:'CHUNITHM LUMINOUS'},
 {version:22500,title:'CHUNITHM LUMINOUS PLUS'},
 {version:23000,title:'CHUNITHM VERSE'},
 {version:24000,title:'CHUNITHM X-VERSE'},
 {version:24500,title:'CHUNITHM X-VERSE-X'},
 {version:25000,title:'CHUNITHM MATE'},
 {version:23026,title:'中二节奏2026',baseVersion:23000},
 {version:24527,title:'中二节奏2027',baseVersion:24500}
];
const CONSTANT_VERSIONS_DESC=[...CONSTANT_VERSIONS].reverse();
function constantVersionOptionsHtml216(selectedVersion=null,labelFn=null){
 const escFn=typeof esc==='function'?esc:s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const fmt=typeof labelFn==='function'?labelFn:(v=>typeof versionLabel==='function'?versionLabel(v):String(v?.title||v?.version||''));
 const sel=selectedVersion==null?null:Number(selectedVersion);
 const groups=[
  {label:'国服现行',items:CONSTANT_VERSIONS_DESC.filter(v=>v.version===24527||v.version===23026)},
  {label:'新框世代 · NEW – MATE (10代)',items:CONSTANT_VERSIONS_DESC.filter(v=>v.version>=20000&&v.version<=25000&&!v.baseVersion)},
  {label:'旧框世代 · ORIGIN – PL (12代)',items:CONSTANT_VERSIONS_DESC.filter(v=>v.version<20000)}
 ];
 return groups.map(g=>`<optgroup label="${escFn(g.label)}">${g.items.map(v=>`<option value="${v.version}"${sel===v.version?' selected':''}>${escFn(fmt(v))}</option>`).join('')}</optgroup>`).join('');
}
const BOARD_ORDER=['none','silver','gold','platina','rainbow'];
function demoIdentity(a){return !!a&&(a.key==='demo'||String(a.key).startsWith('demo-'))}
function previewIdentity197(a){return !!a&&(a.previewOnly===true||String(a.key||'').startsWith('preview197-'))}
function canViewAccount(a,user,sources=[]){if(!a)return false;if(!user)return demoIdentity(a)||previewIdentity197(a);if(demoIdentity(a)||previewIdentity197(a))return false;return a.empty?a.ownerId===user.id:a.sourceId?sources.some(s=>s.id===a.sourceId):a.ownerId===user.id;}
function titleRequirements(trophy,all,index=null){const map=index||new Map(all.map(r=>[chartKey(r),r])),requirements=new Map(),threshold={s:975000,sp:990000,ss:1000000,ssp:1005000,sss:1007500,sssp:1009000};for(const rule of trophy.required||[])for(const song of rule.songs||[])for(const d of rule.difficulties||[]){const key=song.id+':'+d,r=map.get(key),rankOK=!rule.rank||!!r&&(Number.isFinite(r.score)?r.score>=threshold[rule.rank]:(threshold[r.rank]||0)>=threshold[rule.rank]),lampOK=!rule.full_combo||!!r&&(rule.full_combo==='alljustice'?aj(r):rule.full_combo==='fullcombo'?fc(r):r.full_combo===rule.full_combo),success=!!r&&rankOK&&lampOK,old=requirements.get(key);requirements.set(key,{...r,id:song.id,title:r?.title||song.title,level_index:d,constant:r?.constant??null,achieved:success&&(old?.achieved??true),requirement:[rule.rank?.toUpperCase().replace('P','+'),rule.full_combo==='alljustice'?'AJ':rule.full_combo==='fullcombo'?'FC':rule.full_combo==='alljusticecritical'?'AJC':''].filter(Boolean).join(' + ')});}return [...requirements.values()].sort((a,b)=>(a.level_index===3?0:1)-(b.level_index===3?0:1)||(b.constant??-1)-(a.constant??-1)||b.level_index-a.level_index||a.id-b.id);}
function titleAchievement(trophy,all,index=null){const entries=titleRequirements(trophy,all,index),purple=entries.filter(r=>r.level_index===3),complete=entries.filter(r=>r.achieved).length,confirmed=purple.length>0&&purple.every(r=>r.achieved);return {entries,complete,total:entries.length,purpleComplete:purple.filter(r=>r.achieved).length,purpleTotal:purple.length,confirmed,achieved:entries.length>0&&complete===entries.length};}
function compareCategoryValues(a,b,dimension,direction='desc'){
 const value=s=>{if(dimension==='level'){const n=parseFloat(s);return Number.isFinite(n)?n+(String(s).includes('+')?.5:0):null;}if(['constant','version','diff'].includes(dimension)){const n=Number(s);return Number.isFinite(n)?n:null;}if(dimension==='genre'&&typeof genreOrderIndex108==='function')return genreOrderIndex108(s);return String(s);};
 return compareSortValues(value(a),value(b),dimension==='genre'?(direction==='asc'?'desc':'asc'):direction);
}
function sortTitleEntries(entries,direction='desc',purpleFirst=false){return [...entries].sort((a,b)=>(purpleFirst?(a.level_index===3?0:1)-(b.level_index===3?0:1):0)||compareSortValues(a.constant,b.constant,direction)||(b.level_index??0)-(a.level_index??0)||a.id-b.id);}

function unlockedBoard(player,earnedBoard='none'){
 const norm=v=>typeof normalizePossessionBoard108==='function'?normalizePossessionBoard108(v):(BOARD_ORDER.includes(String(v||'').trim().toLowerCase())?String(v).trim().toLowerCase():'none');
 const a=norm(player?.rating_possession),b=norm(earnedBoard);
 return BOARD_ORDER[Math.max(BOARD_ORDER.indexOf(a),BOARD_ORDER.indexOf(b))]||'none';
}
function allowedBoards(unlocked){return BOARD_ORDER.slice(0,Math.max(0,BOARD_ORDER.indexOf(unlocked))+1)}
function validBoardChoice(choice,unlocked){
 const allowed=allowedBoards(unlocked);
 const norm=v=>typeof normalizePossessionBoard108==='function'?normalizePossessionBoard108(v):(BOARD_ORDER.includes(String(v||'').trim().toLowerCase())?String(v).trim().toLowerCase():'none');
 const c=norm(choice);
 if(allowed.includes(c))return c;
 // A previously equipped higher board is clamped to what the scores currently prove.
 return unlocked||'none';
}
// Old demo preferences could cache `none` before the scoped scores were ready.
// Equip the computed board by default, but respect an explicit choice in the editor.
function demoBoardPreferences(account,p={}){if(!demoIdentity(account))return p;const unlocked=unlockedBoard(account.player);return {...p,board:p.demoBoardManual===true?validBoardChoice(p.board,unlocked):unlocked};}
function customBest(all,count,maxVersion=null){
 const floorU=v=>typeof ratingUnits==='function'?ratingUnits(v):(Number.isFinite(v)?Math.floor(Math.max(0,v)*100+1e-7):0);
 const cutoff=maxVersion!=null&&Number.isFinite(Number(maxVersion))?Number(maxVersion):null;
 return [...new Map(all.filter(r=>r.played&&Number.isFinite(r.score)&&Number.isFinite(r.rating)&&r.constant!==null&&(cutoff===null||(r.chartVersion??r.version)<=cutoff)).map(r=>[chartKey(r),r])).values()].sort((a,b)=>floorU(b.rating)-floorU(a.rating)||b.rating-a.rating||b.score-a.score||a.id-b.id||a.level_index-b.level_index).slice(0,count);
}
function completionMarks(s){if(!s.n)return {combo:null,rank:null};const combo=s.ajc===s.n?'alljusticecritical':s.ac===s.n?'alljustice':s.cc===s.n?'fullcombo':null;let rank=null;for(const k of ['sssp','sss','ssp','ss','sp','s']){if((['sssp','sss','ssp','ss','sp','s'].slice(0,['sssp','sss','ssp','ss','sp','s'].indexOf(k)+1).reduce((n,r)=>n+(s.counts[r]||0),0))===s.n){rank=k;break}}return {combo,rank}}
const DEMO_SAMPLES=[
 {id:'sample-rookie',name:'白菜起步',style:'rookie',board:'none',level:25,avatar:'mascot-4600',description:'低难度练习',class_emblem:{base:1,medal:1},trophy:{id:1001,name:'CHUNITHM 初心者',color:'normal'}},
 {id:'sample-return',name:'咕咕回归',style:'returning',board:'none',level:184,avatar:'irodori-sd-03',description:'回归练习',class_emblem:{base:2,medal:1},trophy:{id:1002,name:'久しぶりの音ゲー',color:'copper'}},
 {id:'sample-expert',name:'红谱收藏家',style:'expert',board:'none',level:278,avatar:'character-11460',description:'红谱专精',class_emblem:{base:2,medal:2},trophy:{id:1003,name:'EXPERT MASTER',color:'silver'}},
 {id:'sample-master',name:'紫谱修行',style:'master',board:'none',level:345,avatar:'character-11790',description:'紫谱推进',class_emblem:{base:3,medal:3},trophy:{id:1004,name:'紫譜の求道者',color:'silver'}},
 {id:'sample-ultima',name:'黑谱登山客',style:'ultima',board:'none',level:482,avatar:'character-7750',description:'高难度推进',class_emblem:{base:4,medal:4},trophy:{id:1005,name:'ULTIMA Climber',color:'gold'}},
 {id:'sample-fc',name:'全连收集中',style:'combo',board:'none',level:519,avatar:'irodori-sd-06',description:'全连收集',class_emblem:{base:4,medal:3},trophy:{id:1006,name:'FULL COMBO COLLECTOR',color:'gold'}},
 {id:'sample-silver',name:'蓝海清单',style:'silver',board:'silver',level:625,avatar:'mascot-0',description:'全曲 S',class_emblem:{base:4,medal:4},trophy:{id:5005,name:'CHUNITHM NEW ログイン50日達成！',color:'silver'}},
 {id:'sample-gold',name:'黄金巡回',style:'gold',board:'gold',target:.978,level:724,avatar:'character-14420',description:'全曲 S+',class_emblem:{base:5,medal:5},trophy:{id:5006,name:'CHUNITHM NEW ログイン100日達成！',color:'gold'}},
 {id:'sample-platina',name:'白金旅人',style:'platina',board:'platina',target:.992,level:836,avatar:'irodori-sd-08',description:'全曲 SS',class_emblem:{base:6,medal:5},trophy:{id:5007,name:'CHUNITHM NEW ログイン150日達成！',color:'platina'}},
 {id:'sample-rainbow',name:'虹光企鹅',style:'rainbow',board:'rainbow',target:.997,level:1016,avatar:'avatar-blue-whale-reference',description:'全曲 SSS',class_emblem:{base:6,medal:6},trophy:{id:5010,name:'CHUNITHM NEW ログイン300日達成！',color:'rainbow'}}
];
const RATING_DEMOS92=[
 {id:'sample-extreme92',name:'虹极进阶',previewLabel:'无底板虹极',style:'rating-profile',targetRating:17.10,board:'none',level:580,avatar:'character-7750',description:'高难度推进',class_emblem:{base:6,medal:6}},
 {id:'sample-entry92',name:'初入彩虹',previewLabel:'无底板刚上虹玩家',style:'rating-profile',targetRating:16.00,board:'none',level:360,avatar:'character-11790',description:'刚到 16.00',class_emblem:{base:5,medal:4}},
 {id:'sample-15892',name:'稳步前行',previewLabel:'15.8玩家',style:'rating-profile',targetRating:15.80,board:'none',level:280,avatar:'character-11460',description:'Rating 15.80',class_emblem:{base:4,medal:4}}
];
const DEMO_PREVIEW_ORDER92=['sample-rainbow','sample-platina','sample-gold','sample-silver','sample-extreme92','sample-entry92','sample-15892','theory-versex'];
const DEMO_HOME_LABELS={
 'sample-rainbow':'虹底','sample-platina':'白金底','sample-gold':'金底','sample-silver':'银底',
 'sample-extreme92':'虹极','sample-entry92':'上虹玩家','sample-15892':'新手','theory-versex':'全理论值'
};
const DEMO_PRESETS=[...[...DEMO_SAMPLES,...RATING_DEMOS92].map(p=>({...p,sample:true})),{id:'theory-versex',name:'全理论值',theoretical:true,board:'rainbow',score:1010000,lamp:'alljusticecritical',avatar:'avatar-verse-x-god',description:'全谱理论值'},{id:'perfect',name:'全理论值',board:'rainbow',score:1010000,lamp:'alljusticecritical'},{id:'high',name:'高水平虹',board:'rainbow',score:1009800,lamp:'alljustice'},{id:'entry',name:'刚上虹',board:'rainbow',score:1009700,lamp:'alljustice'},{id:'platina',name:'白金',board:'platina',score:1009000,lamp:'alljustice'},{id:'gold',name:'金',board:'gold',score:1006000,lamp:'fullcombo'},{id:'silver',name:'银',board:'silver',score:1001000,lamp:'fullcombo'},{id:'regular',name:'进阶玩家',board:'none',score:990000,lamp:null},{id:'beginner',name:'新手',board:'none',score:965000,lamp:null}];
function isTheoreticalDemo(a){return demoIdentity(a)&&DEMO_PRESETS.some(p=>p.id===a.demoId&&p.theoretical);}
function demoPresetLabel(p){return p.previewLabel||(p.theoretical?'全理论值':({silver:'银底',gold:'金底',platina:'白金底',rainbow:'虹底'}[p.board]))||p.name;}
function personalDemoPresets(){return DEMO_PREVIEW_ORDER92.map(id=>DEMO_PRESETS.find(p=>p.id===id));}
function resolvePersonalDemoPreset(id){
 const migrated={perfect:'sample-rainbow',high:'sample-rainbow',entry:'sample-entry92',platina:'sample-platina',gold:'sample-gold',silver:'sample-silver',regular:'sample-15892',beginner:'sample-15892','sample-expert':'sample-15892','sample-master':'sample-entry92','sample-ultima':'sample-extreme92'}[id]||id;
 return personalDemoPresets().find(p=>p.id===migrated)||personalDemoPresets()[0];
}
// Progress-only records use local IDs. They never claim an official trophy ID or unlock.
function versionProgressTrophies(original,source,region){
 const base=original.filter(t=>region==='jp'||!/^\w+ of X-VERSE(?:-X)?$/.test(t.name));
 if(region!=='jp'||!source)return base;
 const tiers=[['Spirit',{rank:'s'}],['Tribute',{rank:'sss'}],['Legend',{full_combo:'alljustice'}]];
 return [...base,...[24000,24500].flatMap(version=>{
  const name=version===24000?'X-VERSE':'X-VERSE-X';
  const songs=(source.songs||[]).filter(s=>s.version===version&&!s.disabled).map(s=>({id:s.id,title:s.title}));
  return tiers.filter(([tier])=>!base.some(t=>t.name===tier+' of '+name)).map(([tier,condition])=>({
   id:'jp-progress-'+version+'-'+tier.toLowerCase(),name:tier+' of '+name,progressOnly:true,region:'jp',art:'trophy-'+(version===24000?'xverse':'xversex')+'-'+tier.toLowerCase(),
   required:[{difficulties:[0,1,2,3],...condition,songs}],
   sourceURL:source.meta?.sourceURL,sourceVersion:source.meta?.version
  }));
 })];
}
function demoBoardFor(records,op,ratingValue,version=24500){
 if(typeof computeEarnedPossessionBoard108==='function')return computeEarnedPossessionBoard108(records,op?.pct,ratingValue,version);
 const relevant=records.filter(r=>r.level_index===3||r.level_index===4);if(!relevant.length||!Number.isFinite(op?.pct)||!Number.isFinite(ratingValue)||ratingValue<16||relevant.some(r=>!r.played||!Number.isFinite(r.score)||!Number.isFinite(r.constant)))return 'none';const min=Math.min(...relevant.map(r=>r.score));const relaxed=Number(version)>=25000;if(op.pct>=99.5&&min>=(relaxed?1000000:1007500))return 'rainbow';if(op.pct>=99&&min>=(relaxed?990000:1000000))return 'platina';if(op.pct>=97.5&&min>=(relaxed?975000:990000))return 'gold';if(min>=975000)return 'silver';return 'none';
}
// Stable chart seeds keep demos reproducible when sorting or adding songs.
function demoChartSeed(chart){let n=(Number(chart.id)*2654435761+Number(chart.level_index)*2246822519)>>>0;n^=n>>>16;n=Math.imul(n,3266489917)>>>0;return (n^(n>>>13))>>>0;}
function demoSamplePlayed(p,c){
 const seed=demoChartSeed(c),constant=Number.isFinite(c.constant)?c.constant:parseFloat(c.level)||14,d=c.level_index;
 if(Number.isFinite(p.targetRating))return d<=1?seed%4!==0:seed%10<8;
 if(p.style==='rookie')return d<=1&&seed%4!==0||d===2&&constant<=10&&seed%3===0||d>=3&&constant<=11&&seed%11===0;
 if(p.style==='returning')return (Number(c.chartVersion||c.version)<24000?seed%10<8:seed%10<3)&&(constant<=13.7||seed%7===0);
 if(p.style==='expert')return d<=2||d===3&&constant<=12.9&&seed%4!==0||d===4&&seed%13===0;
 if(p.style==='master')return d<=2&&seed%5!==0||d===3&&(constant<=13.7||seed%3===0)||d===4&&seed%8===0;
 if(p.style==='ultima')return d===4||d===3&&seed%10<4||d<=2&&seed%10<3;
 return true;
}
function demoSampleResult(p,c,calibrated){
 const seed=demoChartSeed(c),constant=Number.isFinite(c.constant)?c.constant:parseFloat(c.level)||14,d=c.level_index,noise=seed%12001-6000;
 let score,lamp=null;
 if(Number.isFinite(p.targetRating))score=1008500-Math.max(0,constant-13)*4000+noise/2+(calibrated||0);
 if(p.style==='rookie')score=990000-Math.max(0,constant-5)*13000+noise*2;
 if(p.style==='returning')score=1005000-Math.max(0,constant-10)*11000+noise;
 if(p.style==='expert')score=(d===2?1009500:1004000-Math.max(0,constant-11)*13000)+noise/3;
 if(p.style==='master')score=1007000-Math.max(0,constant-12)*8500+noise;
 if(p.style==='ultima')score=1009300-Math.max(0,constant-14.5)*4500+noise/6;
 if(p.style==='combo'){score=1008500-Math.max(0,constant-11)*9000+noise;lamp=seed%10<8?'fullcombo':null;}
 if(p.style==='silver'||p.id==='silver'){
  if(constant<=12.9){if(seed%100<70){score=1007500+(seed%1500);lamp='alljustice';}else{score=980000+(seed%26500);lamp=seed%3===0?'fullcombo':null;}}
  else if(constant<=13.9){if(seed%100<25){score=1007500+(seed%1500);lamp='alljustice';}else{score=978000+(seed%28500);lamp=seed%4===0?'fullcombo':null;}}
  else if(constant<=14.6){if(seed%100<10){score=1007500+(seed%1500);lamp='alljustice';}else{score=976000+(seed%30500);lamp=seed%5===0?'fullcombo':null;}}
  else if(constant<=14.9){if(seed%1000<18){score=1007500+(seed%1200);lamp='alljustice';}else{score=976000+(seed%30000);lamp=seed%6===0?'fullcombo':null;}}
  else if(constant<=15.4){const n=(seed%10001)-5000;score=1005000+Math.round(n*0.9);score=Math.max(976000,Math.min(1008999,score));lamp=score>=1007500&&seed%4===0?'alljustice':score>=975000&&seed%3===0?'fullcombo':null;}
  else{const n=(seed%10001)-5000;score=1000000+Math.round(n*3.5);score=Math.max(975200,Math.min(1006500,score));lamp=score>=975000&&seed%4===0?'fullcombo':null;}
 }
 if(p.style==='gold'||p.id==='gold'){
  if(constant<=10.9){score=1010000;lamp='alljusticecritical';}
  else if(constant<=12.6){if(seed%10<7){score=1010000;lamp='alljusticecritical';}else{score=1009600+(seed%380);lamp='alljustice';}}
  else if(constant<=13.9){if(seed%100<80){score=1009000+(seed%900);lamp='alljustice';}else{score=1007600+(seed%800);lamp='fullcombo';}}
  else if(constant<=14.6){if(seed%100<60){score=1008800+(seed%1000);lamp='alljustice';}else{score=1007600+(seed%800);lamp='fullcombo';}}
  else if(constant<=14.9){if(seed%100<30){score=1008200+(seed%1400);lamp='alljustice';}else{score=1007500+(seed%1200);lamp=seed%3===0?'fullcombo':null;}}
  else if(constant<=15.2){score=1007500+(seed%1200);lamp=seed%5===0?'alljustice':seed%3===0?'fullcombo':null;}
  else if(constant<=15.35){if(seed%2===0){score=1007500+(seed%1000);lamp=seed%4===0?'alljustice':'fullcombo';}else{score=1005500+(seed%1800);lamp=seed%3===0?'fullcombo':null;}}
  else if(constant<=15.45){const n=(seed%2001)-1000;score=1006500+n;lamp=score>=1007500&&seed%4===0?'alljustice':'fullcombo';}
  else{const n=(seed%4001)-2000;score=1005000+n;score=Math.max(995000,score);lamp=score>=1007500&&seed%4===0?'alljustice':seed%2===0?'fullcombo':null;}
 }
 if(p.style==='platina'||p.id==='platina'){
  if(constant<=11.9){score=1010000;lamp='alljusticecritical';}
  else if(constant>=12.7&&constant<=13.6){if(seed%1000<207){score=1010000;lamp='alljusticecritical';}else{score=1009600+(seed%380);lamp='alljustice';}}
  else if(constant<=12.6){if(seed%10<4){score=1010000;lamp='alljusticecritical';}else{score=1009700+(seed%280);lamp='alljustice';}}
  else if(constant<=14.6){if(seed%10<2){score=1010000;lamp='alljusticecritical';}else{score=1009500+(seed%450);lamp='alljustice';}}
  else if(constant<=14.9){if(seed%10<8){score=1009200+(seed%750);lamp='alljustice';}else{score=1008200+(seed%700);lamp='fullcombo';}}
  else if(constant<=15.4){score=1008600+(seed%1200);lamp=seed%2===0?'alljustice':'fullcombo';}
  else{if(seed%10<5){score=1008200+(seed%1000);lamp='fullcombo';}else{score=1005000+(seed%2400);lamp=seed%2===0?'fullcombo':null;}}
 }
 if(p.style==='rainbow'||p.id==='rainbow'||['high','entry','perfect'].includes(p.id)){
  if(constant<=13.9){score=1010000;lamp='alljusticecritical';}
  else if(constant<=14.6){if(seed%100<40){score=1010000;lamp='alljusticecritical';}else{score=1009400+(seed%580);lamp='alljustice';}}
  else if(constant<=14.9){if(seed%100<25){score=1010000;lamp='alljusticecritical';}else{score=1009200+(seed%750);lamp='alljustice';}}
  else if(constant<=15.4){if(seed%100<70){if(seed%15===0){score=1010000;lamp='alljusticecritical';}else{score=1008800+(seed%1100);lamp='alljustice';}}else{score=1007800+(seed%1100);lamp='fullcombo';}}
  else{score=1009100+(seed%850);lamp=seed%3===0?'alljustice':'fullcombo';}
 }
 score=Math.max(600000,Math.min(1010000,Math.round(score)));
 if(score===1010000)lamp='alljusticecritical';
 if(!lamp)lamp=score>=1000000&&seed%9===0?'alljustice':score>=975000&&seed%4===0?'fullcombo':null;
 return {score,full_combo:score===1010000?'alljusticecritical':lamp==='alljustice'&&score<1000000?'fullcombo':lamp};
}
// Calibrate only synthetic preview scores; the canonical Rating formula is unchanged.
const demoOffsetCache92=new Map();
function demoRatingOffset92(preset,all,version,options){
 const played=all.filter(c=>demoSamplePlayed(preset,c));
 const signature=[preset.id,options.region||'cn',version,...played.map(c=>[chartKey(c),c.constant,c.chartVersion??c.version].join(':')).sort()].join('|');
 if(demoOffsetCache92.has(signature))return demoOffsetCache92.get(signature);
 const value=offset=>{
  const records=played.map(c=>{const result=demoSampleResult(preset,c,offset);return {...c,...result,played:true,rating:rating(c.constant,result.score,version)};});
  return (options.region==='jp'?profileRating(records,version).value:nationalProfileRating(records).value)??0;
 };
 let lo=-250000,hi=30000;
 while(lo<hi){const mid=Math.floor((lo+hi)/2);if(value(mid)>=preset.targetRating+1e-7)hi=mid;else lo=mid+1;}
 if(demoOffsetCache92.size>=24)demoOffsetCache92.clear();demoOffsetCache92.set(signature,lo);return lo;
}
function buildDemo(preset,all,version,options={}){
 let entryScore=Number.isFinite(preset.targetRating)?demoRatingOffset92(preset,all,version,options):preset.score;
 if(['entry','gold','platina'].includes(preset.id)||preset.target){
  const songs=new Map();for(const c of all.filter(c=>c.level_index===3||c.level_index===4))if(Number.isFinite(c.constant))songs.set(c.id,Math.max(songs.get(c.id)||0,c.constant));
  const constants=[...songs.values()],denom=constants.reduce((n,c)=>n+(c+3)*5,0),lamp=preset.id==='gold'||preset.style==='gold'?.5:1,target=preset.target||{entry:.9951,platina:.991,gold:.976}[preset.id],base=constants.reduce((n,c)=>n+(c+2)*5+lamp,0);
  if(constants.length)entryScore=Math.min(1009999,Math.ceil(1007500+(target*denom-base)/(constants.length*.0015)));
 }
 const scores=all.filter(c=>{
  if(preset.sample)return demoSamplePlayed(preset,c);
  const seed=demoChartSeed(c),constant=Number.isFinite(c.constant)?c.constant:parseFloat(c.level)||14;
  if(preset.id==='regular')return constant<=10||constant<=14.4&&seed%10!==0||constant>14.4&&seed%5===0;
  if(preset.id==='beginner')return constant<=7||constant<=11.4&&seed%4!==0||constant>11.4&&seed%7===0;
  return true;
 }).map(c=>{
  if(preset.sample)return {id:c.id,level_index:c.level_index,...demoSampleResult(preset,c,entryScore),full_chain:null};
  const seed=demoChartSeed(c),constant=Number.isFinite(c.constant)?c.constant:parseFloat(c.level)||14;let score=preset.score,lamp=preset.lamp;
  if(preset.id==='high')score=c.id%3===0?1009990:1010000;
  if(['entry','platina','gold'].includes(preset.id))score=entryScore;
  if(preset.id==='silver')score=1000000+(c.id*23)%5000;
  if(preset.id==='regular'){
   const base=constant<=10?1007800:constant<=12?1002500:constant<=13.4?996000:constant<=14.4?982000:950000;
   score=Math.max(900000,Math.min(1009999,base+(seed%16001)-8000));
   lamp=score>=1000000&&seed%7===0?'alljustice':score>=975000&&seed%3===0?'fullcombo':null;
  }
  if(preset.id==='beginner'){
   const base=constant<=7?995000:constant<=10?973000:constant<=12?943000:900000;
   score=Math.max(750000,Math.min(1009999,base+(seed%30001)-15000));
   lamp=score>=1000000&&seed%19===0?'alljustice':score>=950000&&seed%7===0?'fullcombo':null;
  }
  if(lamp==='alljustice'&&score<1000000)lamp=score>=975000?'fullcombo':null;
  if(score===1010000)lamp='alljusticecritical';
  return {id:c.id,level_index:c.level_index,score,full_combo:lamp,full_chain:null};
 });
 const map=new Map(scores.map(c=>[chartKey(c),c])),complete=all.map(c=>{const r=map.get(chartKey(c));return {...c,...r,played:!!r,score:r?.score??null,rating:r?rating(c.constant,r.score,version):null,op:r?power(c.constant,r.score,r.full_combo):0};});
 const op=calculateOP(complete,true),jp=options.region==='jp';
 // CN keeps the native XV + XVX new-song pool. A single XVX pool can be empty
 // in the source catalog and wrongly reduce a qualified demo's Rating below 16.
 const demoRating=(jp?profileRating(complete,version).value:options.nationalRating??nationalProfileRating(complete).value)??0;
 const board=demoBoardFor(complete.filter(r=>Number.isFinite(r.constant)),op,demoRating,version),region=jp?'日服':'国服';
 const totalLevel=preset.level??(preset.id==='regular'?624:80);
 const demoClassEmblem=preset.class_emblem||(preset.theoretical||board==='rainbow'?{base:6,medal:6}:board==='platina'?{base:6,medal:5}:board==='gold'?{base:5,medal:5}:board==='silver'?{base:4,medal:4}:{base:3,medal:2});
 // v207: Also generate realistic WORLD'S END play records for demo accounts (zero impact on regular OP / official Rating!)
 const weSource207=options.source||(typeof queryCatalog==='object'?queryCatalog:null)||(typeof baseCatalog==='object'?baseCatalog:null)||(typeof catalog==='object'?catalog:null);
 const isWeSong207=s=>s&&!s.disabled&&(Number(s.id)>=8000||(s.difficulties||[]).some(d=>d.difficulty===5));
 const weSongList207=(Array.isArray(weSource207?.worldsEndSongs)&&weSource207.worldsEndSongs.length)
  ?weSource207.worldsEndSongs
  :[...((weSource207?.songs||[]).filter(isWeSong207)),...((typeof baseCatalog==='object'&&baseCatalog!==weSource207?(baseCatalog?.songs||[]):[]).filter(isWeSong207))];
 const weScores207=[];
 const seenWe207=new Set();
 for(const s of weSongList207){
  const wid=Number(s.id);
  if(!Number.isSafeInteger(wid)||wid<8000||seenWe207.has(wid))continue;
  const wd=(s.difficulties||[]).find(d=>d.difficulty===5);
  if(!wd)continue;
  seenWe207.add(wid);
  const fitConst=typeof fittedConstantValue188==='function'?fittedConstantValue188(wid,5,'hyb',s):null;
  const effConst=Number.isFinite(fitConst)?fitConst:(wd.star?11.5+Number(wd.star)*0.75:14.2);
  const pseudo={id:wid,level_index:5,constant:effConst,level:wd.level||'WE',version:s.version||version};
  if(preset.sample&&!preset.theoretical&&Number.isFinite(preset.targetRating)&&(demoChartSeed(pseudo)%10>=7))continue;
  if(preset.theoretical){
   weScores207.push({id:wid,level_index:5,score:1010000,full_combo:'alljusticecritical',full_chain:null});
  }else if(preset.sample){
   weScores207.push({id:wid,level_index:5,...demoSampleResult(preset,pseudo,entryScore),full_chain:null});
  }else{
   const seed=demoChartSeed(pseudo);
   const baseSc=preset.score||1005000;
   const sc=Math.max(850000,Math.min(1010000,baseSc+(seed%2401)-1200));
   const lp=sc===1010000?'alljusticecritical':sc>=1007500&&seed%3===0?'alljustice':sc>=1000000&&seed%2===0?'fullcombo':null;
   weScores207.push({id:wid,level_index:5,score:sc,full_combo:lp,full_chain:null});
  }
 }
 const finalScores207=weScores207.length?scores.concat(weScores207):scores;
 return {key:'demo-'+preset.id,demoId:preset.id,player:{name:'演示 · '+preset.name,level:totalLevel%100,reborn_count:Math.floor(totalLevel/100),rating:demoRating,rating_possession:board==='none'?'normal':board,class_emblem:demoClassEmblem,trophy:preset.trophy||(preset.theoretical?{id:9999,name:'ALL JUSTICE CRITICAL 覇王',color:'rainbow'}:{id:1000,name:'CHUNITHM プレイヤー',color:'normal'})},scores:finalScores207,recents:finalScores207.slice(-50).reverse().map((r,i)=>({...r,play_time:new Date(Date.UTC(2026,9,27,5)-i*240000).toISOString()})),time:Date.now(),meta:{provider:'演示数据',version,region,readAt:new Date().toISOString(),warnings:[]},demoOP:op};
}

function recentStatusNote(a){if(demoIdentity(a))return '演示的最近游玩记录，非真实玩家。';if(a.meta?.recentsStatus==='unavailable')return '落雪最近游玩暂时无法读取；最佳成绩仍可查看，请稍后同步重试。';if(a.meta?.recentsStatus==='stale')return '本次最近游玩读取失败，显示上次已缓存的记录。';if(!(a.recents||[]).length)return '落雪尚无最近游玩缓存；需先在落雪同步最近游玩页面。本站不会用最佳成绩代替游玩记录。';return '落雪 Recent 50 缓存，按实际游玩时间排序；仅显示已上传的游玩记录。';}

function hasRecentView(a){return demoIdentity(a)||!!a?.recents?.length||['ready','empty','stale'].includes(a?.meta?.recentsStatus);}
