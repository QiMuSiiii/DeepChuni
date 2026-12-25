// Shared rules for presentation settings and custom lists. No game thresholds are inferred here.
const CONSTANT_VERSIONS_DESC=[...CONSTANT_VERSIONS].reverse();
function constantVersionOptionsHtml216(selectedVersion=null,labelFn=null){
 const escFn=typeof esc==='function'?esc:s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const fmt=typeof labelFn==='function'?labelFn:(v=>typeof versionLabel==='function'?versionLabel(v):String(v?.title||v?.version||''));
 const sel=selectedVersion==null?null:Number(selectedVersion);
 const groups=[
  {label:'国服现行',items:CONSTANT_VERSIONS_DESC.filter(v=>v.version===24527||v.version===23026)},
  {label:'新框世代 · NEW – MATE PLUS (11代)',items:CONSTANT_VERSIONS_DESC.filter(v=>v.version>=20000&&!v.baseVersion)},
  {label:'旧框世代 · ORIGIN – PL (12代)',items:CONSTANT_VERSIONS_DESC.filter(v=>v.version<20000)}
 ];
 return groups.map(g=>`<optgroup label="${escFn(g.label)}">${g.items.map(v=>`<option value="${v.version}"${sel===v.version?' selected':''}>${escFn(fmt(v))}</option>`).join('')}</optgroup>`).join('');
}
const BOARD_ORDER=['none','silver','gold','platina','rainbow','kiwami'];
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
 {id:'sample-rainbow',name:'虹光企鹅',style:'rainbow',board:'rainbow',target:.997,level:1016,avatar:'avatar-blue-whale-reference',description:'全曲 SSS',class_emblem:{base:6,medal:6},trophy:{id:5010,name:'CHUNITHM NEW ログイン300日達成！',color:'rainbow'}},
 {id:'sample-kiwami',name:'虹极星辉',previewLabel:'虹极底',style:'kiwami',board:'kiwami',target:.9978,level:1482,avatar:'uni-character',description:'全曲 SSS · 虹(極)展示',class_emblem:{base:6,medal:6},trophy:{id:5010,name:'CHUNITHM NEW ログイン300日達成！',color:'rainbow'}}
];
const RATING_DEMOS92=[
 {id:'sample-extreme92',name:'虹极进阶',previewLabel:'无底板虹极',style:'rating-profile',targetRating:17.10,board:'none',level:580,avatar:'character-7750',description:'高难度推进',class_emblem:{base:6,medal:6}},
 {id:'sample-entry92',name:'初入彩虹',previewLabel:'无底板刚上虹玩家',style:'rating-profile',targetRating:16.00,board:'none',level:360,avatar:'character-11790',description:'刚到 16.00',class_emblem:{base:5,medal:4}},
 {id:'sample-15892',name:'稳步前行',previewLabel:'15.8玩家',style:'rating-profile',targetRating:15.80,board:'none',level:280,avatar:'character-11460',description:'Rating 15.80',class_emblem:{base:4,medal:4}}
];
const DEMO_PREVIEW_ORDER92=['sample-rainbow','sample-kiwami','sample-platina','sample-gold','sample-silver','sample-extreme92','sample-entry92','sample-15892','theory-versex'];
const DEMO_HOME_LABELS={
 'sample-rainbow':'虹底','sample-kiwami':'虹极底','sample-platina':'白金底','sample-gold':'金底','sample-silver':'银底',
 'sample-extreme92':'虹极','sample-entry92':'上虹玩家','sample-15892':'新手','theory-versex':'全理论值'
};
const DEMO_PRESETS=[...[...DEMO_SAMPLES,...RATING_DEMOS92].map(p=>({...p,sample:true})),{id:'theory-versex',name:'全理论值',theoretical:true,board:'rainbow',score:1010000,lamp:'alljusticecritical',avatar:'avatar-verse-x-god',description:'全谱理论值'},{id:'perfect',name:'全理论值',board:'rainbow',score:1010000,lamp:'alljusticecritical'},{id:'high',name:'高水平虹',board:'rainbow',score:1009800,lamp:'alljustice'},{id:'entry',name:'刚上虹',board:'rainbow',score:1009700,lamp:'alljustice'},{id:'platina',name:'白金',board:'platina',score:1009000,lamp:'alljustice'},{id:'gold',name:'金',board:'gold',score:1006000,lamp:'fullcombo'},{id:'silver',name:'银',board:'silver',score:1001000,lamp:'fullcombo'},{id:'regular',name:'进阶玩家',board:'none',score:990000,lamp:null},{id:'beginner',name:'新手',board:'none',score:965000,lamp:null}];
function isTheoreticalDemo(a){return demoIdentity(a)&&DEMO_PRESETS.some(p=>p.id===a.demoId&&p.theoretical);}
function demoPresetLabel(p){return p.previewLabel||(p.theoretical?'全理论值':({silver:'银底',gold:'金底',platina:'白金底',rainbow:'虹底',kiwami:'虹极底'}[p.board]))||p.name;}
function personalDemoPresets(){return DEMO_PREVIEW_ORDER92.map(id=>DEMO_PRESETS.find(p=>p.id===id));}
function resolvePersonalDemoPreset(id){
 const migrated={perfect:'sample-rainbow',high:'sample-rainbow',entry:'sample-entry92',platina:'sample-platina',gold:'sample-gold',silver:'sample-silver',regular:'sample-15892',beginner:'sample-15892','sample-expert':'sample-15892','sample-master':'sample-entry92','sample-ultima':'sample-extreme92'}[id]||id;
 return personalDemoPresets().find(p=>p.id===migrated)||personalDemoPresets()[0];
}
// Progress-only records use local IDs. They never claim an official trophy ID or unlock.
function versionProgressTrophies(original,source,region){
 const base=original.filter(t=>region!=='cn'||!/^\w+ of X-VERSE(?:-X)?$/.test(t.name));
 if(region==='cn'||!source)return base;
 const tiers=[['Spirit',{rank:'s'}],['Tribute',{rank:'sss'}],['Legend',{full_combo:'alljustice'}]];
 return [...base,...[24000,24500].flatMap(version=>{
  const name=version===24000?'X-VERSE':'X-VERSE-X';
  const songs=(source.songs||[]).filter(s=>s.version===version&&!s.disabled).map(s=>({id:s.id,title:s.title}));
  return tiers.filter(([tier])=>!base.some(t=>t.name===tier+' of '+name)).map(([tier,condition])=>({
   id:'jp-progress-'+version+'-'+tier.toLowerCase(),name:tier+' of '+name,progressOnly:true,region,art:'trophy-'+(version===24000?'xverse':'xversex')+'-'+tier.toLowerCase(),
   required:[{difficulties:[0,1,2,3],...condition,songs}],
   sourceURL:source.meta?.sourceURL,sourceVersion:source.meta?.version
  }));
 })];
}
function demoBoardFor(records,op,ratingValue,version=24500){return computeEarnedPossessionBoard108(records,op?.pct,ratingValue,version);}
// Anonymized real-player empirical chart tiers (generated by scripts/build-demo-real-model.mjs
// from 1,600+ real DeepChuni players & Chunirec; zero PII; hardness uses FITTED_CONSTANTS188).
const DEMO_REAL_CHART_PACKED='ObOLEBUDBHEMIBBKCEIGCECORFEECCBBVhEIGGIQBLEBLBNPRKFNSMCMBDcUCybnBIBCKKB~BpECIcEmBBYCMPRCCGEeaKE4IUGQWa~BECCMGBF~BICCCCKCCmGEUCSQIeCCCCSaCCOGCWKECBXBFCCQCEmSEeCMBLEgOSieOICCGGCECWCGCCGMCCCICCeCEMECWGCMCUCCCMCKCEIEKCC~cOkMCCEESCGOIoKCGMUEMCCECISECEICEcIGGWECKGCCIOEEQGQCCEMCCImMCEMMGOCEECKWGMCOEECCIECCECECCC0CCCGUCCCKCECOKKCCCCCGICCCEQEEICMQECCCKGeIEQMEICCCCCCECCCEKCKCCCCECECECCCCCCCCIECCCCCCIGCCGCECCCCCCMCCCCICCGICCCECCCCCEGCCCCECCKCCCCIQCEKHJBHCCCCCCGCCCCCCCCCCBKBECOCCCOCCGCCCBBECCOKCCCCCGSGCCEKIGCCCECCCIKCBBCDBDBECECECCCCCCCCCCCCCCCCCEKCCCCMQ|kBMZ~DC~B6qC2BM~CIN~BWK~DM2~B4LQTCMK~ByK~CiOg~BeQ~BQ8~EO~By~cyC~A_~BKCCCCuC~Cb~CF~BMCCCy~DgCy~BW~F8OB~CFCCCoib~BVEG2ECCCCMGGCGUOCCCCCCECICCCCCCCCCCCCCCEECCCCCCCCCCCEHBESCBBEGCGECGCCICCCCCECCEKaCCECCUCCCCCEKCCECCCCCECCECCCCBDCCCCYCECCCCCCCCCCCCCECBBGCCCS~BwCO|pOkkUG~B5R4Nqkbz~BPoIN~B0OcEnOLdRC~C8~B0CC~B3~BD~BK4OIn~CTNLyS~BAaMGCYKUCKEkowOQYC~crbeO68EcKqUasEEQeMCC6SqoMYCCaC~BaCCMoICUEicEQ~BQMEIiEMCOSGWCGGMQEIKgMCECCQ~BICCCICMCDLYSICmCCECGYaGGEhEFCKEKMEIQCUIOQCECeUE~A_gCEKqIeIOquT3~Cy|~BHk~CCfyBQoR~BcMF~CF~De~B0~Ec~BSCQiEGsQ~ByiEiSG4u~D6K2u0Q~dMMSC~B2~B2ci8C~BSEYGUG~CoykCWg~CSSi~Be~BKm13SQEf~BRaKZVeEECIUGWGgWIiWUCKSKGICCCMIvHKIGOIEGQIECMIGCCGOC8i~By|GGYBRQUCCBBKMKCBDGCGCCGGCMGGBBGCICECSCcIIEIECECKMGCCESkMCMeQWoeYOuK~BgC~Gy~Fa~Ba2~E0~BM~eY~BGkKIEECG~FW~BEOyIK~BW4o~BWOC~B_UQKQaCCMEEaK~BOES~BQq~Bg~BM6~CIkKG|~BNq~Dza~C2HSH~BCI8YWygNrkIGkaiiIEWqKMOsCGCG4cBPK~BMOIECSCEaMmEo2GImEGaQeOMCKGKKCGUW~BOUKKe~A_aeF~dR~BSGcEgWGwgIO~BiOIM6mUCC~BQ0ukSUCMQuUUIWMCECWI~CCwYaUK0BFBBIOCqYGKa~BiSIGSYQCCECMGEECGICmCCBDGKIYMCaECEMEMCGMIICGMCECCGMCCCCEIWECICGECECOECCEGCCMKCIKCEKCkCIEQ~CE';
const DEMO_B64='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_$';
let demoRealChartMapCache=null;
function demoRealChartMap(){
 if(demoRealChartMapCache)return demoRealChartMapCache;
 const m=demoRealChartMapCache=new Map();
 DEMO_REAL_CHART_PACKED.split('|').forEach((seg,bi)=>{
  const bit=1<<bi;
  for(let i=0,cur=0;i<seg.length;){
   const ch=seg[i++];
   cur+=ch==='~'?((DEMO_B64.indexOf(seg[i++])<<6)|DEMO_B64.indexOf(seg[i++])):ch==='!'?((DEMO_B64.indexOf(seg[i++])<<12)|(DEMO_B64.indexOf(seg[i++])<<6)|DEMO_B64.indexOf(seg[i++])):DEMO_B64.indexOf(ch);
   m.set(cur,(m.get(cur)||0)|bit);
  }
 });
 return m;
}
function demoChartProfileVec(c){
 const m=demoRealChartMap(),id=Number(c.id),d=Number(c.level_index);
 const f=m.get(id*2+(d===4?1:0))||0,fPop=d<=2?(m.get(id*2)||0):f;
 const srcFlag=typeof FITTED_CONSTANTS188==='object'?FITTED_CONSTANTS188?.src?.[id+':'+d]||0:0;
 const pop=(fPop&1)?0.84:(fPop&2)?0.14:(srcFlag&1)?0.52:0.38;
 const b30=d>=3?((f&4)?0.78:(f&8)?0.42:0.08):0;
 const ajBias=d>=3?((f&16)?-0.45:(f&32)?0.42:0):0;
 const fit=d>=2&&typeof fittedConstantValue188==='function'?fittedConstantValue188(id,d,'hyb'):null;
 const hard=Number.isFinite(fit)&&Number.isFinite(c.constant)?Math.max(-0.85,Math.min(0.95,fit-c.constant)):0;
 return {pop,b30,hard,ajBias};
}
// Stable chart seeds keep demos reproducible when sorting or adding songs.
function demoChartSeed(chart){let n=(Number(chart.id)*2654435761+Number(chart.level_index)*2246822519)>>>0;n^=n>>>16;n=Math.imul(n,3266489917)>>>0;return (n^(n>>>13))>>>0;}
function demoPresetSeed(s){let h=2166136261>>>0;s=String(s||'demo');for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)>>>0;}return h;}
function demoMix32(a,b,c){let x=(Math.imul(a^0x9e3779b9,0x85ebca6b)+Math.imul(b^0xc2b2ae35,0x27d4eb2f)+Math.imul(c+1,0x165667b1))>>>0;x^=x>>>16;x=Math.imul(x,0x7feb352d)>>>0;x^=x>>>15;x=Math.imul(x,0x846ca68b)>>>0;return (x^(x>>>16))>>>0;}
function demoU01(pSeed,id,d,stream){return (demoMix32(pSeed^(stream*0x9e3779b1),id,d)+0.5)/4294967296;}
function demoGauss(pSeed,id,d){const u1=Math.max(1e-6,demoU01(pSeed,id,d,11)),u2=demoU01(pSeed,id,d,17);return Math.max(-2.25,Math.min(2.25,Math.sqrt(-2*Math.log(u1))*Math.cos(6.283185307179586*u2)));}
function demoLerpFlat(x,a){
 if(x<=a[0])return a[1];
 for(let i=2;i<a.length;i+=2)if(x<=a[i])return a[i-1]+(a[i+1]-a[i-1])*((x-a[i-2])/(a[i]-a[i-2]));
 const n=a.length;return a[n-1]+(a[n-1]-a[n-3])*((x-a[n-2])/Math.max(0.1,a[n-2]-a[n-4]));
}
function demoLerpGrid(x,xs,ds){
 let y;
 if(x<=xs[0])y=ds[0];
 else{let i=1;while(i<xs.length-1&&x>xs[i])i++;y=ds[i-1]+(ds[i]-ds[i-1])*((x-xs[i-1])/(xs[i]-xs[i-1]));}
 return 1010000-y*10;
}
function demoChartNotes(c){
 const n=Number(typeof c.notes==='number'?c.notes:c.notes?.total);
 if(Number.isSafeInteger(n)&&n>=100&&n<20000)return n;
 const d=Number(c.level_index),cv=Number.isFinite(c.constant)?c.constant:12;
 return Math.round(d===0?280+cv*35:d===1?450+cv*50:d===2?600+cv*85:900+Math.max(0,cv-10)*320);
}
// Enforce real CHUNITHM note-count physics: no impossible 1-Justice void, 1-Attack cap on FC, 1-Miss cap on clear.
function demoFinalizeScoreLamp(rawScore,wantLamp,notes,floor=0){
 const n=Math.max(100,notes||1600),oneJ=1010000-Math.ceil(10000/n),oneA=1010000-Math.ceil(510000/n),oneM=1010000-Math.ceil(1010000/n);
 let s=Math.max(Math.max(600000,floor),Math.min(1010000,Math.round(rawScore))),lp=wantLamp;
 if(lp==='alljusticecritical'||s>=1010000)return {score:1010000,full_combo:'alljusticecritical'};
 if(lp==='alljustice'){
  if(s<1000000)lp=s>=975000?'fullcombo':null;
  else{const j=Math.max(1,Math.round((1010000-Math.min(oneJ,s))*n/10000));return {score:Math.max(Math.max(1000000,floor),Math.min(oneJ,Math.floor(1010000-j*10000/n))),full_combo:'alljustice'};}
 }
 if(lp==='fullcombo'){
  if(s>oneA)s=Math.max(floor,oneA-Math.round(Math.max(0,(s-oneA)*0.15)));
  if(s<950000)lp=null;
  else return {score:Math.max(Math.max(500000,floor),s>oneJ?oneJ:s),full_combo:'fullcombo'};
 }
 if(s>oneM)s=Math.max(floor,Math.min(oneM,s));
 return {score:s>oneJ&&s<1010000?oneJ:s,full_combo:null};
}
const DEMO_EXP_X=[8,11,12.5,13.5,14.5],DEMO_MAS_X=[11,12.5,13.5,14.2,14.8,15.1,15.4,15.6,15.9];
// [opTarget,floor,play0-4,playMFlat,bas,adv,expDef10,expSd,masDef10,masSd,b30Push,ajcFlat,ajFlat,fcFlat]
const DEMO_EMPIRICAL_PROFILES={
 'sample-15892':[0,0,[.06,.09,.25,.14],[11,.36,13,.48,14,.56,14.5,.34,15,.12,15.5,.04],[1008950,1050,.04,.74,.93],[1003500,3100,.01,.24,.48],[440,840,1080,1440,2250],3700,[550,680,960,1400,2190,2660,3140,3445,3900],3700,[13.3,14.5,5800],[10,.04,12,.01,12.8,0],[10,.16,12.5,.06,13.4,.015,14,0],[10,.34,12.5,.18,13.5,.08,14.3,.025,15,0]],
 'sample-entry92':[0,0,[.06,.09,.23,.2],[11,.4,13,.52,14.2,.62,14.8,.44,15.1,.18,15.5,.06],[1009100,1000,.06,.76,.93],[1004200,2900,.01,.26,.5],[360,720,940,1260,1950],3400,[460,600,840,1200,1860,2260,2680,2970,3400],3500,[13.6,14.8,5600],[10,.06,12.2,.015,13,0],[10,.22,12.5,.09,13.6,.02,14.3,0],[10,.4,12.5,.22,13.8,.11,14.6,.035,15.2,0]],
 'sample-extreme92':[0,0,[.05,.07,.18,.68],[11,.44,13,.6,14.5,.78,15.1,.9,15.5,.8],[1009550,600,.4,.9,.96],[1007500,1750,.16,.58,.72],[150,380,520,700,960],2200,[190,250,340,410,490,560,850,1180,1600],1900,[14.7,15.5,4400],[10,.1,12.5,.025,13.4,.004,14,0],[10,.5,12.5,.34,13.5,.18,14.2,.07,14.8,.015,15.2,0],[10,.68,12.5,.54,13.5,.4,14.4,.25,15,.13,15.4,.03,15.7,.005]],
 'sample-silver':[96.55,975000,[.12,.15,.28,1],[11,1],[1009350,720,.22,.86,.95],[1006400,2000,.06,.44,.62],[220,500,680,900,1250],2300,[35,75,135,215,360,620,1180,1850,2650],1350,[14.6,15.3,1400],[10,.34,12,.18,13,.06,13.8,0],[10,.88,12.5,.76,13.5,.58,14.2,.34,14.8,.12,15.2,.02,15.45,0],[10,.94,12.5,.88,13.5,.76,14.4,.58,15,.34,15.4,.08,15.7,.01]],
 'sample-gold':[98.25,990000,[.18,.22,.36,1],[11,1],[1009650,500,.34,.92,.97],[1007900,1400,.14,.68,.82],[140,340,480,660,920],1750,[9,24,52,92,160,270,600,1080,1550],860,[14.8,15.5,800],[10,.64,12.5,.44,13.6,.22,14.3,.06,14.7,0],[10,.98,12.8,.95,13.8,.88,14.4,.74,14.9,.46,15.2,.18,15.45,.025,15.6,0],[10,.99,13,.97,14,.93,14.6,.84,15.1,.64,15.45,.25,15.7,.04]],
 'sample-platina':[99.18,1000000,[.26,.3,.46,1],[11,1],[1009800,360,.42,.95,.985],[1008700,1050,.22,.78,.89],[90,210,310,440,650],1250,[1.5,5,13,28,58,105,295,580,820],480,[14.9,15.5,450],[10,.88,12.8,.74,13.8,.5,14.4,.26,14.9,.08,15.2,0],[10,.998,13,.992,14,.975,14.6,.92,15,.74,15.25,.42,15.5,.08,15.65,0],[10,.999,13.5,.992,14.5,.96,15,.88,15.4,.48,15.7,.12]],
 'sample-rainbow':[99.6,1007500,[.86,.86,.9,1],[11,1],[1009910,220,.54,.97,.995],[1009420,620,.32,.9,.96],[40,95,150,210,300],700,[.4,1,2.8,8,21,44,90,163,215],210,[15,15.55,160],[10,.98,13.2,.94,14.2,.84,14.8,.62,15.1,.3,15.32,.08,15.48,0],[10,.999,13.8,.997,14.6,.99,15,.95,15.28,.78,15.48,.42,15.68,.1,15.85,0],[10,.999,14.2,.996,14.9,.985,15.3,.92,15.6,.64,15.8,.3,15.98,.14]],
 'sample-kiwami':[99.82,1007500,[.92,.92,.95,1],[11,1],[1009970,120,.76,.992,.998],[1009750,350,.54,.96,.988],[12,44,74,110,160],400,[0,.2,.4,1,2.5,6,19,60,115],105,[15.1,15.6,90],[10,.998,13.8,.994,14.5,.98,15,.92,15.28,.76,15.5,.46,15.66,.14,15.76,0],[10,.9998,14.8,.999,15.25,.994,15.5,.96,15.7,.78,15.86,.44,15.98,.1,16.08,0],[10,.9998,15.2,.999,15.55,.98,15.78,.92,15.94,.72,16.08,.4]]
};
function demoSamplePlayed(p,c){
 const prof=DEMO_EMPIRICAL_PROFILES[p.id],constant=Number.isFinite(c.constant)?c.constant:parseFloat(c.level)||12,d=c.level_index;
 if(prof){
  if(d>=3&&prof[0])return true;
  const vec=demoChartProfileVec(c),u=demoU01(demoPresetSeed(p.id),c.id,d,3);
  const baseP=d===3?demoLerpFlat(constant,prof[3]):(prof[2][d===4?3:d]??0.25);
  if(baseP>=0.999)return true;
  let prob=baseP*(d<=1?(0.45+1.15*vec.pop):(0.52+0.98*vec.pop));
  const bp=prof[10];
  if(d>=3&&bp&&constant>=bp[0]&&constant<=bp[1]&&vec.b30>0.25)prob=Math.min(0.96,prob+vec.b30*0.42);
  return u<Math.max(0.02,Math.min(0.98,prob));
 }
 const seed=demoChartSeed(c);
 if(p.style==='rookie')return d<=1&&seed%4!==0||d===2&&constant<=10&&seed%3===0||d>=3&&constant<=11&&seed%11===0;
 if(p.style==='returning')return (Number(c.chartVersion||c.version)<24000?seed%10<8:seed%10<3)&&(constant<=13.7||seed%7===0);
 if(p.style==='expert')return d<=2||d===3&&constant<=12.9&&seed%4!==0||d===4&&seed%13===0;
 if(p.style==='master')return d<=2&&seed%5!==0||d===3&&(constant<=13.7||seed%3===0)||d===4&&seed%8===0;
 if(p.style==='ultima')return d===4||d===3&&seed%10<4||d<=2&&seed%10<3;
 return true;
}
function demoSampleResult(p,c,calibrated=0){
 const prof=DEMO_EMPIRICAL_PROFILES[p.id],constant=Number.isFinite(c.constant)?c.constant:parseFloat(c.level)||12,d=c.level_index;
 const vec=demoChartProfileVec(c),effC=constant+(constant>=15.6&&vec.hard<0?vec.hard*0.45:vec.hard),notes=demoChartNotes(c);
 const pSeed=demoPresetSeed(p.id),z=demoGauss(pSeed,c.id,d),uL=demoU01(pSeed,c.id,d,29);
 if(prof){
  if(d<=1){
   const [muB,sd,pAjc,pAj,pFc]=prof[d===0?4:5];
   const raw=muB-Math.max(0,constant-(d===1?7:4))*(d===1?550:120)+z*sd;
   const ajcT=pAjc*(raw>=1009500?1.35:0.45);
   const want=uL<ajcT?'alljusticecritical':uL<Math.max(ajcT,pAj*(raw>=1006500?1.05:0.45))?'alljustice':uL<pFc&&raw>=980000?'fullcombo':null;
   return demoFinalizeScoreLamp(want==='alljusticecritical'?1010000:raw,want,notes);
  }
  const calib=Number.isFinite(calibrated)?calibrated:0,effShift=calib*(prof[0]?Math.max(0,Math.min(1,(15.32-effC)/0.95)):1);
  let mu,sd;
  if(d===2){mu=demoLerpGrid(effC-effShift*0.35,DEMO_EXP_X,prof[6]);sd=prof[7];}
  else{
   mu=demoLerpGrid(effC-effShift,DEMO_MAS_X,prof[8]);
   sd=prof[9]*(effC>=15.2?1.15:effC<=13?0.65:1);
   const bp=prof[10];
   if(bp&&constant>=bp[0]&&constant<=bp[1]&&vec.b30>0.12&&demoU01(pSeed,c.id,d,41)<0.35+0.55*vec.b30){
    const mid=(bp[0]+bp[1])/2;mu+=bp[2]*vec.b30*(0.45+0.55*Math.max(0,1-Math.abs(constant-mid)/((bp[1]-bp[0])/2+0.1)));
   }
  }
  let raw=mu+z*sd;
  const floor=d>=3&&prof[1]?prof[1]:0;
  if(floor){
   const mg=floor>=1007500?360:floor>=1000000?1100:1600;
   if(raw<floor+mg)raw=floor+25+(mg-25)*Math.exp((raw-(floor+mg))/Math.max(800,mg*2.1));
  }
  const lC=effC-effShift*0.75,ajM=Math.exp(vec.ajBias*0.45+z*0.25),ajcK=prof[11],ajK=prof[12];
  let pAjc=effC>=ajcK[ajcK.length-2]?0:Math.max(0,demoLerpFlat(lC,ajcK));
  let pAj=effC>=ajK[ajK.length-2]?0:Math.max(0,demoLerpFlat(lC,ajK));
  let pFc=Math.max(0,demoLerpFlat(lC,prof[13]));
  pAjc=raw<1009100?0:Math.min(0.992,pAjc*Math.min(1.35,ajM));
  pAj=raw<(effC<=13.2?1005200:1006800)?0:Math.min(0.998,Math.max(pAjc,pAj*Math.min(1.25,ajM)));
  pFc=raw<995000?0:Math.min(0.999,Math.max(pAj,pFc*Math.min(1.2,Math.exp(vec.ajBias*0.25+z*0.15))));
  if(raw>=1009990&&pAjc>0.05)pAjc=Math.max(pAjc,0.85);
  const want=uL<pAjc?'alljusticecritical':uL<pAj?'alljustice':uL<pFc?'fullcombo':null;
  return demoFinalizeScoreLamp(want==='alljusticecritical'?1010000:Math.min(raw,1010000-Math.ceil(10000/Math.max(100,notes))),want,notes,floor);
 }
 let sc=990000,lp=null;
 if(p.style==='rookie')sc=995000-Math.max(0,effC-5)*11500+z*5200;
 else if(p.style==='returning')sc=1004500-Math.max(0,effC-10)*9500+z*3600;
 else if(p.style==='expert')sc=(d===2?1008200-Math.max(0,effC-10)*1200:1003500-Math.max(0,effC-11)*10500)+z*2600;
 else if(p.style==='master')sc=1006500-Math.max(0,effC-12)*7200+z*2800;
 else if(p.style==='ultima')sc=1008500-Math.max(0,effC-14.2)*4600+z*1800;
 else if(p.style==='combo'){sc=1007800-Math.max(0,effC-11)*7500+z*2600;lp=sc>=990000&&uL<0.72?'fullcombo':null;}
 const want=lp||(sc>=1008500&&uL<0.28?'alljustice':sc>=994000&&uL<0.22?'fullcombo':null);
 return demoFinalizeScoreLamp(Math.min(sc,1010000-Math.ceil(10000/Math.max(100,notes))),want,notes);
}
const demoOffsetCache92=new Map();
function demoCalibShift(preset,all,version,options){
 const prof=DEMO_EMPIRICAL_PROFILES[preset.id];
 if(!prof)return 0;
 const isBoard=prof[0]>0;
 if(!isBoard&&!Number.isFinite(preset.targetRating))return 0;
 const delIds=options.excludeDeletedIds;
 const activeAll=delIds?.size?all.filter(c=>!delIds.has(c.id)):all;
 const played=activeAll.filter(c=>demoSamplePlayed(preset,c));
 let hx=0,hs=0;
 for(const c of played){const h=demoMix32(Number(c.id)||0,Number(c.level_index)||0,Math.round((Number(c.constant)||0)*100)^Number(c.chartVersion??c.version??0));hx=(hx^h)>>>0;hs=(hs+h)>>>0;}
 const sig=[preset.id,options.region||'cn',version,played.length,hx.toString(36),hs.toString(36)].join('|');
 if(demoOffsetCache92.has(sig))return demoOffsetCache92.get(sig);
 const target=isBoard?prof[0]:preset.targetRating+0.004;
 const val=sh=>{
  const recs=played.map(c=>{const r=demoSampleResult(preset,c,sh);return {...c,...r,played:true,rating:rating(c.constant,r.score,version),op:power(c.constant,r.score,r.full_combo)};});
  if(isBoard){const mp=new Map(recs.map(r=>[chartKey(r),r]));return calculateOP(activeAll.map(c=>mp.get(chartKey(c))||{...c,played:false,score:null,op:0}),true).pct;}
  return (options.region==='jp'?profileRating(recs,version).value:nationalProfileRating(recs).value)??0;
 };
 let lo=-1.4,hi=1.4;
 for(let i=0;i<20;i++){const mid=(lo+hi)/2;if(val(mid)>=target)hi=mid;else lo=mid;}
 if(!isBoard){
  let v=val(hi);
  for(let k=0;k<8&&v<preset.targetRating+0.002;k++){hi+=0.006;v=val(hi);}
  for(let k=0;k<8&&v>=preset.targetRating+0.0085;k++){hi-=0.004;v=val(hi);}
 }
 if(demoOffsetCache92.size>=48)demoOffsetCache92.clear();
 demoOffsetCache92.set(sig,hi);
 return hi;
}
function demoBuildRealisticRecents(preset,allCharts,scoreMap,weScores){
 const pSeed=demoPresetSeed((preset.id||'demo')+':recents'),byK=new Map(allCharts.map(c=>[chartKey(c),c]));
 const prefC=Number.isFinite(preset.targetRating)?preset.targetRating-2:preset.board==='silver'?14.4:preset.board==='gold'?14.8:preset.board==='platina'?15:preset.board==='rainbow'||preset.board==='kiwami'?15.2:13.8;
 const scored=[];
 for(const [k,r] of scoreMap){
  const c=byK.get(k);if(!c)continue;
  const d=c.level_index,cv=Number.isFinite(c.constant)?c.constant:12,dist=Math.abs(cv-prefC);
  const w=(d===3?1:d===4?0.82:d===2?0.28:0.06)*(0.35+0.65*Math.exp(-0.5*(dist/1.4)*(dist/1.4)))*(0.5+0.9*demoChartProfileVec(c).pop);
  scored.push({r,rk:-Math.log(Math.max(1e-6,demoU01(pSeed,c.id,d,73)))/Math.max(0.01,w)});
 }
 scored.sort((a,b)=>a.rk-b.rk);
 const picked=scored.slice(0,48).map(x=>x.r);
 if(weScores.length){
  for(const w of [...weScores].sort((a,b)=>demoU01(pSeed,a.id,5,79)-demoU01(pSeed,b.id,5,79)).slice(0,Math.min(2,50-picked.length)))
   picked.splice(Math.min(picked.length,11+Math.floor(demoU01(pSeed,w.id,5,83)*26)),0,w);
 }
 if(picked.length<50)for(const r of scoreMap.values()){if(picked.length>=50)break;if(!picked.includes(r))picked.push(r);}
 let ms=Date.UTC(2026,11,24,12,40,0);
 return picked.slice(0,50).map((r,i)=>{
  if(i>0){const uT=demoU01(pSeed,r.id,r.level_index,97+i);ms-=(i%4===0?(i%12===0?Math.round(54000+uT*72000):Math.round(900+uT*2100)):Math.round(165+uT*75))*1000;}
  return {...r,play_time:new Date(ms).toISOString()};
 });
}
function buildDemo(preset,all,version,options={}){
 const hasEmpirical=Boolean(preset.sample&&DEMO_EMPIRICAL_PROFILES[preset.id]);
 let entryScore=hasEmpirical?demoCalibShift(preset,all,version,options):preset.score;
 if(!hasEmpirical&&(['entry','gold','platina'].includes(preset.id)||preset.target)){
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
 const demoClassEmblem=preset.class_emblem||(preset.theoretical||board==='rainbow'||board==='kiwami'?{base:6,medal:6}:board==='platina'?{base:6,medal:5}:board==='gold'?{base:5,medal:5}:board==='silver'?{base:4,medal:4}:{base:3,medal:2});
 // v207: Also generate realistic WORLD'S END play records for demo accounts (zero impact on regular OP / official Rating!)
 const weSource207=options.source||(typeof queryCatalog==='object'?queryCatalog:null)||(typeof baseCatalog==='object'?baseCatalog:null)||(typeof catalog==='object'?catalog:null);
 const isWeSong207=s=>s&&!s.disabled&&(Number(s.id)>=8000||(s.difficulties||[]).some(d=>d.difficulty===5));
 const weSongList207=(Array.isArray(weSource207?.worldsEndSongs)&&weSource207.worldsEndSongs.length)
  ?weSource207.worldsEndSongs
  :[...((weSource207?.songs||[]).filter(isWeSong207)),...(typeof baseCatalog==='object'&&baseCatalog!==weSource207&&Array.isArray(baseCatalog?.worldsEndSongs)?baseCatalog.worldsEndSongs:[]),...((typeof baseCatalog==='object'&&baseCatalog!==weSource207?(baseCatalog?.songs||[]):[]).filter(isWeSong207))];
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
  const pseudo={id:wid,level_index:5,constant:effConst,level:wd.level||'WE',version:s.version||version,notes:wd.notes};
  if(preset.sample&&!preset.theoretical&&!DEMO_EMPIRICAL_PROFILES[preset.id]?.[0]&&(demoU01(demoPresetSeed(preset.id),wid,5,53)>=0.42))continue;
  if(preset.sample&&!preset.theoretical&&DEMO_EMPIRICAL_PROFILES[preset.id]?.[0]&&!['sample-rainbow','sample-kiwami'].includes(preset.id)&&(demoU01(demoPresetSeed(preset.id),wid,5,53)>=0.65))continue;
  if(preset.theoretical||(Number(preset.score)>=1010000&&preset.lamp==='alljusticecritical')){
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
 const recents=demoBuildRealisticRecents(preset,all,map,weScores207);
 return {key:'demo-'+preset.id,demoId:preset.id,player:{name:'演示 · '+preset.name,level:totalLevel%100,reborn_count:Math.floor(totalLevel/100),rating:demoRating,rating_possession:board==='none'?'normal':board,class_emblem:demoClassEmblem,trophy:preset.trophy||(preset.theoretical?{id:9999,name:'ALL JUSTICE CRITICAL 覇王',color:'rainbow'}:{id:1000,name:'CHUNITHM プレイヤー',color:'normal'})},scores:finalScores207,recents,time:Date.now(),meta:{provider:'演示数据',version,region,readAt:new Date().toISOString(),warnings:[]},demoOP:op};
}

function recentStatusNote(){return '';}

function hasRecentView(a){return demoIdentity(a)||!!a?.recents?.length||['ready','empty','stale'].includes(a?.meta?.recentsStatus);}
