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
const DEMO_PRESETS=[...[...DEMO_SAMPLES,...RATING_DEMOS92].map(p=>({...p,sample:true})),{id:'theory-versex',name:'全理论值',theoretical:true,board:'rainbow',score:1010000,lamp:'alljusticecritical',avatar:'avatar-verse-x-god',description:'全谱理论值'},{id:'perfect',name:'全理论值',board:'rainbow',score:1010000,lamp:'alljusticecritical'},{id:'high',name:'高水平虹',board:'rainbow',score:1009800,lamp:'alljustice'},{id:'entry',name:'刚上虹',board:'rainbow',score:1009700,lamp:'alljustice'},{id:'platina',name:'白金',board:'platina',score:1009650,lamp:'alljustice'},{id:'gold',name:'金',board:'gold',score:1006000,lamp:'fullcombo'},{id:'silver',name:'银',board:'silver',score:1001000,lamp:'fullcombo'},{id:'regular',name:'进阶玩家',board:'none',score:990000,lamp:null},{id:'beginner',name:'新手',board:'none',score:965000,lamp:null}];
function isTheoreticalDemo(a){return demoIdentity(a)&&DEMO_PRESETS.some(p=>p.id===a.demoId&&p.theoretical);}
function demoPresetLabel(p){return p.previewLabel||(p.theoretical?'全理论值':({silver:'银底',gold:'金底',platina:'白金底',rainbow:'虹底',kiwami:'虹极底'}[p.board]))||p.name;}
function personalDemoPresets(){return DEMO_PREVIEW_ORDER92.map(id=>DEMO_PRESETS.find(p=>p.id===id));}
function resolvePersonalDemoPreset(id){
 const migrated={perfect:'sample-rainbow',high:'sample-rainbow',entry:'sample-entry92',platina:'sample-platina',gold:'sample-gold',silver:'sample-silver',regular:'sample-15892',beginner:'sample-15892','sample-expert':'sample-15892','sample-master':'sample-entry92','sample-ultima':'sample-extreme92'}[id]||id;
 return personalDemoPresets().find(p=>p.id===migrated)||personalDemoPresets()[0];
}
// Only ordinary charts belong to version trophies. A song may have been WE-only
// for years before its normal charts debuted (e.g. Garakuta clutter remix).
function versionTrophyPools(songs){
 const pools=new Map();
 for(const song of songs){
  if(song.disabled||song.deleted)continue;
  const versions=new Map();
  for(const chart of song.difficulties||[]){
   const d=chart.difficulty;
   if(chart.deleted||chart.disabled||!Number.isInteger(d)||d<0||d>3)continue;
   const version=Number(chart.version||song.version);
   versions.set(version,(versions.get(version)||0)|(1<<d));
  }
  // Group identical difficulty sets to keep one compact rule per normal pool.
  for(const [version,mask] of versions){
   if(!pools.has(version))pools.set(version,new Map());
   const pool=pools.get(version);
   if(!pool.has(mask))pool.set(mask,[]);
   pool.get(mask).push({id:song.id,title:song.title});
  }
 }
 return pools;
}
function versionProgressTrophies(original,source,region){
 // Regional awards are appended after the shared titles, in release order.
 const base=original.filter(t=>!t.region&&(region!=='cn'||!/^\w+ of X-VERSE(?:-X)?$/.test(t.name)));
 if(region==='cn'||!source)return base;
 const pools=versionTrophyPools(source.songs||[]);
 // Shared IDs, artwork and thresholds come from the trophy catalog. Its song
 // lists are for CN and cannot describe licenses or removals in JP and INTL.
 const regionalize=t=>{
  const version=findGameVersionByAlias(t.name.replace(/^(Spirit|Tribute|Legend) of /,''));
  if(!version)return t;
  const groups=pools.get(version);
  const required=t.required.flatMap(rule=>Array.from(groups||[],([mask,songs])=>({
   ...rule,songs,difficulties:rule.difficulties.filter(d=>mask&(1<<d))
  })).filter(rule=>rule.difficulties.length));
  return {...t,required};
 };
 // X-VERSE and X-VERSE-X still use progress-only records, without claiming ownership.
 const tiers=[['Spirit',{rank:'s'}],['Tribute',{rank:'sss'}],['Legend',{full_combo:'alljustice'}]];
 const extra=PROGRESS_TITLE_VERSIONS.flatMap(version=>{
  const name=version===24000?'X-VERSE':'X-VERSE-X';
  return tiers.filter(([tier])=>!base.some(t=>t.name===tier+' of '+name)).map(([tier,condition])=>({
   id:'jp-progress-'+version+'-'+tier.toLowerCase(),name:tier+' of '+name,progressOnly:true,region,art:'trophy-'+(version===24000?'xverse':'xversex')+'-'+tier.toLowerCase(),
   required:[{difficulties:[0,1,2,3],...condition}],
   sourceURL:source.meta?.sourceURL,sourceVersion:source.meta?.version
  }));
 });
 // The three Mate titles were introduced in Mate PLUS, for songs from Mate only.
 const regional=original.filter(t=>t.region===region&&source.meta?.version>=t.availableFrom);
 return [...base,...extra,...regional].map(regionalize);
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
function demoPhi(x){return 1/(1+Math.exp(-1.702*Math.max(-6,Math.min(6,x))));}
function demoGaussPair(pSeed,id,d){
 const u1=Math.max(1e-6,demoU01(pSeed,id,d,11)),th=6.283185307179586*demoU01(pSeed,id,d,17),r=Math.sqrt(-2*Math.log(u1));
 return [Math.max(-2.25,Math.min(2.25,r*Math.cos(th))),Math.max(-2.6,Math.min(2.6,r*Math.sin(th)))];
}
const DEMO_MIN_AJ_SCORE=1009500;
// Enforce real CHUNITHM note-count physics & AJ realism: AJ is strictly >= 1,009,500, no 1-Justice void, 1-Attack cap on FC, 1-Miss cap on clear.
function demoFinalizeScoreLamp(rawScore,wantLamp,notes,floor=0,uTail=0.5){
 const n=Math.max(100,notes||1600),oneJ=1010000-Math.ceil(10000/n),oneA=1010000-Math.ceil(510000/n),oneM=1010000-Math.ceil(1010000/n);
 let s=Math.max(Math.max(600000,floor),Math.min(1010000,Math.round(rawScore))),lp=wantLamp;
 if(lp==='alljusticecritical')return {score:1010000,full_combo:'alljusticecritical'};
 if(lp==='alljustice'){
  if(s<DEMO_MIN_AJ_SCORE)lp=s>=990000?'fullcombo':null;
  else{
   const minAj=Math.max(DEMO_MIN_AJ_SCORE,floor);
   const jMax=Math.max(1,Math.floor((1010000-minAj)*n/10000));
   const j=Math.max(1,Math.min(jMax,Math.round((1010000-Math.min(oneJ,s))*n/10000)));
   const sc=Math.floor(1010000-j*10000/n);
   return {score:Math.max(minAj,Math.min(oneJ,sc)),full_combo:'alljustice'};
  }
 }
 if(lp==='fullcombo'){
  if(floor>oneA)return demoFinalizeScoreLamp(Math.max(DEMO_MIN_AJ_SCORE,floor),'alljustice',n,floor,uTail);
  if(s>oneA)s=Math.max(floor,oneA-Math.round(Math.max(0,(s-oneA)*0.18)+uTail*110));
  if(s<990000&&floor<990000)lp=null;
  else return {score:Math.max(Math.max(500000,floor),Math.min(oneA,s)),full_combo:'fullcombo'};
 }
 if(s>oneM){
  if(floor>oneM)return floor<=oneA?{score:Math.max(floor,Math.min(oneA,s)),full_combo:'fullcombo'}:demoFinalizeScoreLamp(Math.max(DEMO_MIN_AJ_SCORE,floor),'alljustice',n,floor,uTail);
  s=Math.max(floor,oneM-Math.round(uTail*180));
 }
 return {score:s>oneJ&&s<1010000?oneJ:s,full_combo:null};
}
function demoAjScore(effC,ajTight,uAj,notes,floor=0){
 const n=Math.max(100,notes||1600),oneJ=1010000-Math.ceil(10000/n),minAj=Math.max(DEMO_MIN_AJ_SCORE,floor);
 // Realistic AJ Justice deficit: strictly <= 500 pts (score >= 1,009,500), natural right-skewed tail across [1,009,500, oneJ].
 const diffScale=Math.max(0.30,Math.min(1.55,0.44+Math.max(0,effC-10.2)*0.185));
 const maxDef=Math.min(500,Math.max(95,Math.round(480*diffScale*ajTight)));
 const baseDef=Math.min(maxDef-20,Math.round(22*diffScale*ajTight));
 const def=baseDef+Math.pow(1-Math.max(0,Math.min(1,uAj)),1.22)*(maxDef-baseDef);
 return Math.max(minAj,Math.min(oneJ,1010000-def));
}
const DEMO_EXP_X=[8,11,12.5,13.5,14.5],DEMO_MAS_X=[11,12.5,13.5,14.2,14.8,15.1,15.4,15.6,15.9];
// [opTarget,floor,play0-4,playMFlat,bas,adv,expDef10,expSd,masDef10,masSd,b30Push,ajcFlat,ajFlat,fcFlat,ajTight]
const DEMO_EMPIRICAL_PROFILES={
 'sample-15892':[0,0,[.06,.09,.25,.14],[11,.36,13,.48,14,.56,14.5,.34,15,.12,15.5,.04],[1008500,1450,.03,.60,.84],[1002800,3200,.005,.14,.36],[480,880,1150,1520,2350],3700,[620,760,1040,1480,2250,2720,3200,3500,3950],3700,[13.3,14.5,5800],[10,.02,11.6,.004,12.2,0],[10,.10,12.0,.04,13.0,.015,13.6,0],[10,.30,12.5,.15,13.5,.06,14.3,.02,15,0],1.35],
 'sample-entry92':[0,0,[.06,.09,.23,.2],[11,.4,13,.52,14.2,.62,14.8,.44,15.1,.18,15.5,.06],[1008800,1250,.05,.68,.88],[1003500,3000,.01,.20,.42],[390,760,1000,1340,2050],3400,[520,660,900,1260,1920,2320,2740,3020,3450],3500,[13.6,14.8,5600],[10,.03,11.8,.006,12.5,0],[10,.16,12.2,.06,13.2,.025,13.9,0],[10,.36,12.5,.20,13.8,.09,14.6,.03,15.2,0],1.30],
 'sample-extreme92':[0,0,[.05,.07,.18,.68],[11,.44,13,.6,14.5,.78,15.1,.9,15.5,.8],[1009100,900,.30,.84,.93],[1006600,1950,.14,.52,.68],[210,440,600,790,1080],2200,[240,310,410,490,580,660,960,1290,1700],1900,[14.7,15.5,4400],[10,.07,12.4,.02,13.3,.003,13.8,0],[10,.46,12.5,.34,13.5,.16,14.2,.06,14.8,.012,15.2,0],[10,.66,12.5,.54,13.5,.36,14.4,.22,15,.11,15.4,.02,15.7,.004],1.20],
 'sample-silver':[96.55,975000,[.12,.15,.28,1],[11,1],[1009200,820,.20,.82,.94],[1006000,2100,.08,.44,.64],[260,540,730,960,1320],2200,[75,140,225,345,540,860,1380,1980,2680],1400,[14.6,15.3,1350],[10,.18,12.2,.10,13.2,.035,14.0,0],[10,.80,12.6,.66,13.6,.46,14.3,.25,14.9,.08,15.3,.015,15.48,0],[10,.92,12.8,.84,13.8,.70,14.5,.50,15,.26,15.4,.07,15.7,.01],1.10],
 'sample-gold':[98.25,990000,[.18,.22,.36,1],[11,1],[1009450,620,.30,.88,.96],[1007500,1550,.14,.64,.80],[180,380,530,720,1000],1750,[36,75,135,220,350,550,920,1280,1620],920,[14.8,15.5,780],[10,.34,12.5,.24,13.6,.10,14.3,.025,14.8,0],[10,.94,12.8,.88,13.8,.78,14.4,.62,14.9,.36,15.25,.14,15.48,.02,15.62,0],[10,.98,13,.94,14,.88,14.6,.76,15.1,.54,15.45,.22,15.7,.04],0.96],
 'sample-platina':[99.18,1000000,[.26,.3,.46,1],[11,1],[1009620,460,.40,.93,.98],[1008400,1150,.22,.76,.88],[110,240,350,490,710],1250,[16,40,78,135,220,350,580,760,860],540,[14.9,15.5,420],[10,.50,12.8,.38,13.8,.22,14.4,.09,14.9,.02,15.25,0],[10,.985,13,.96,14,.91,14.6,.80,15,.58,15.28,.28,15.5,.06,15.65,0],[10,.996,13.5,.98,14.5,.93,15,.80,15.4,.46,15.7,.14],0.82],
 'sample-rainbow':[99.60,1007500,[1,1,1,1],[11,1],[1009780,300,.52,.97,.994],[1009200,680,.36,.92,.975],[60,130,195,270,380],700,[10,24,46,78,122,175,210,235,260],340,[15,15.55,150],[10,.64,13.2,.52,14.2,.38,14.8,.20,15.15,.06,15.36,.012,15.5,0],[10,.998,13.8,.992,14.6,.965,15,.84,15.28,.60,15.48,.28,15.58,0],[10,.9995,14.2,.995,14.9,.975,15.3,.88,15.6,.56,15.8,.26,15.98,.10],0.68],
 'sample-kiwami':[99.80,1007500,[1,1,1,1],[11,1],[1009880,180,.78,.994,.998],[1009600,400,.62,.98,.994],[25,68,110,160,230],420,[6,14,28,54,96,150,205,255,305],240,[15.1,15.6,90],[10,.86,13.8,.78,14.5,.68,15,.50,15.28,.30,15.5,.10,15.66,.02,15.76,0],[10,.9995,14.8,.995,15.25,.965,15.5,.78,15.7,.42,15.86,.16,15.98,.04,16.08,0],[10,.9998,15.2,.996,15.55,.94,15.78,.78,15.94,.50,16.08,.24],0.52]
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
function demoPrepEmpirical(pSeed,prof,c){
 const constant=Number.isFinite(c.constant)?c.constant:parseFloat(c.level)||12,d=c.level_index;
 const vec=demoChartProfileVec(c),effC=constant+(constant>=15.6&&vec.hard<0?vec.hard*0.45:vec.hard),notes=demoChartNotes(c);
 const [z,z2]=demoGaussPair(pSeed,c.id,d);
 const perf=demoPhi(0.74*z+0.67*z2+0.34*vec.ajBias);
 const uAj=demoU01(pSeed,c.id,d,59),uTail=demoU01(pSeed,c.id,d,67);
 let b30Bonus=0;
 const bp=prof[10];
 if(d>=3&&bp&&constant>=bp[0]&&constant<=bp[1]&&vec.b30>0.12&&demoU01(pSeed,c.id,d,41)<0.35+0.55*vec.b30){
  const mid=(bp[0]+bp[1])/2;b30Bonus=bp[2]*vec.b30*(0.45+0.55*Math.max(0,1-Math.abs(constant-mid)/((bp[1]-bp[0])/2+0.1)));
 }
 return {c,constant,d,effC,notes,z,perf,uAj,uTail,b30Bonus};
}
function demoEvalEmpirical(prof,q,calibrated=0){
 const {constant,d,effC,notes,z,perf,uAj,uTail,b30Bonus}=q,ajTight=prof[14]||1;
 if(d<=1){
  const [muB,sd,pAjc0,pAj0,pFc0]=prof[d===0?4:5];
  const diffPen=Math.max(0,constant-(d===1?7:4))*(d===1?0.045:0.015);
  const pAjc=Math.max(0,Math.min(0.90,pAjc0-diffPen*0.5));
  const pAj=Math.max(pAjc,Math.min(0.996,pAj0-diffPen));
  const pFc=Math.max(pAj,Math.min(0.999,pFc0-diffPen*0.5));
  const want=perf>=1-pAjc?'alljusticecritical':perf>=1-pAj?'alljustice':perf>=1-pFc?'fullcombo':null;
  if(want==='alljusticecritical')return {score:1010000,full_combo:'alljusticecritical'};
  if(want==='alljustice')return demoFinalizeScoreLamp(demoAjScore(d===0?10.2:11.6,ajTight,uAj,notes),'alljustice',notes,0,uTail);
  const raw=muB-Math.max(0,constant-(d===1?7:4))*(d===1?520:110)+z*sd-(want==='fullcombo'?450:1400);
  return demoFinalizeScoreLamp(raw,want,notes,0,uTail);
 }
 const calib=Number.isFinite(calibrated)?calibrated:0,effShift=calib*(prof[0]?Math.max(0,Math.min(1,(15.58-effC)/0.85)):1);
 let mu,sd,lC;
 if(d===2){
  mu=demoLerpGrid(effC-effShift*0.35,DEMO_EXP_X,prof[6]);sd=prof[7];
  // EXPERT lamp probabilities stay cleanly below ADV/BAS so BAS >= ADV >= EXP naturally holds.
  lC=effC+(prof[0]>=99.5?2.05:prof[0]>0?1.85:1.55)-effShift*0.30;
 }else{
  mu=demoLerpGrid(effC-effShift,DEMO_MAS_X,prof[8])+b30Bonus;
  sd=prof[9]*(effC>=15.2?1.15:effC<=13?0.65:1);
  lC=effC-effShift*0.75;
 }
 const ajcK=prof[11],ajK=prof[12],capC=Math.max(constant,effC);
 const pAjc=capC>=ajcK[ajcK.length-2]?0:Math.max(0,Math.min(0.93,demoLerpFlat(lC,ajcK)));
 const pAj=capC>=ajK[ajK.length-2]?0:Math.max(pAjc,Math.min(0.999,demoLerpFlat(lC,ajK)));
 const pFc=Math.max(pAj,Math.min(0.9995,demoLerpFlat(lC,prof[13])));
 const floor=d>=3&&prof[1]?prof[1]:0;
 const want=perf>=1-pAjc?'alljusticecritical':perf>=1-pAj?'alljustice':perf>=1-pFc?'fullcombo':null;
 if(want==='alljusticecritical')return {score:1010000,full_combo:'alljusticecritical'};
 if(want==='alljustice')return demoFinalizeScoreLamp(demoAjScore(Math.max(10.5,lC),ajTight,uAj,notes,floor),'alljustice',notes,floor,uTail);
 let raw=mu+z*sd+(want==='fullcombo'?Math.round(sd*0.48):0);
 if(want==='fullcombo')raw=Math.min(raw,1009650-Math.round((1-uTail)*220));
 else if(prof[0]>=99.5&&raw>1009150)raw-=Math.round(140+(1-uTail)*280);
 if(floor){
  const mg=floor>=1007500?460:floor>=1000000?1100:1600;
  if(raw<floor+mg)raw=floor+40+(mg-40)*Math.exp((raw-(floor+mg))/Math.max(850,mg*2.1));
 }
 return demoFinalizeScoreLamp(raw,want,notes,floor,uTail);
}
function demoSampleResult(p,c,calibrated=0){
 const prof=DEMO_EMPIRICAL_PROFILES[p.id],pSeed=demoPresetSeed(p.id);
 if(prof)return demoEvalEmpirical(prof,demoPrepEmpirical(pSeed,prof,c),calibrated);
 const constant=Number.isFinite(c.constant)?c.constant:parseFloat(c.level)||12,d=c.level_index;
 const vec=demoChartProfileVec(c),effC=constant+(constant>=15.6&&vec.hard<0?vec.hard*0.45:vec.hard),notes=demoChartNotes(c);
 const z=demoGauss(pSeed,c.id,d),uL=demoU01(pSeed,c.id,d,29),uTail=demoU01(pSeed,c.id,d,67);
 let sc=990000,lp=null;
 if(p.style==='rookie')sc=995000-Math.max(0,effC-5)*11500+z*5200;
 else if(p.style==='returning')sc=1004500-Math.max(0,effC-10)*9500+z*3600;
 else if(p.style==='expert')sc=(d===2?1008200-Math.max(0,effC-10)*1200:1003500-Math.max(0,effC-11)*10500)+z*2600;
 else if(p.style==='master')sc=1006500-Math.max(0,effC-12)*7200+z*2800;
 else if(p.style==='ultima')sc=1008500-Math.max(0,effC-14.2)*4600+z*1800;
 else if(p.style==='combo'){sc=1007800-Math.max(0,effC-11)*7500+z*2600;lp=sc>=990000&&uL<0.72?'fullcombo':null;}
 const want=lp||(sc>=DEMO_MIN_AJ_SCORE&&uL<0.65?'alljustice':sc>=994000&&uL<0.24?'fullcombo':null);
 return demoFinalizeScoreLamp(Math.min(sc,1010000-Math.ceil(10000/Math.max(100,notes))),want,notes,0,uTail);
}
const demoOffsetCache92=new Map();
function demoCalibShift(preset,all,version,options){
 const prof=DEMO_EMPIRICAL_PROFILES[preset.id];
 if(!prof)return 0;
 const isBoard=prof[0]>0;
 if(!isBoard&&!Number.isFinite(preset.targetRating))return 0;
 const delIds=options.excludeDeletedIds;
 const activeAll=delIds?.size?all.filter(c=>!delIds.has(c.id)):all;
 const played=isBoard?activeAll.filter(c=>c.level_index===3||c.level_index===4):activeAll.filter(c=>demoSamplePlayed(preset,c));
 let hx=0,hs=0;
 for(const c of played){const h=demoMix32(Number(c.id)||0,Number(c.level_index)||0,Math.round((Number(c.constant)||0)*100)^Number(c.chartVersion??c.version??0));hx=(hx^h)>>>0;hs=(hs+h)>>>0;}
 const sig=[preset.id,options.region||'cn',version,played.length,hx.toString(36),hs.toString(36)].join('|');
 if(demoOffsetCache92.has(sig))return demoOffsetCache92.get(sig);
 const pSeed=demoPresetSeed(preset.id);
 const evalList=isBoard?played:(()=>{const hi=played.filter(c=>Number.isFinite(c.constant)&&c.constant>=preset.targetRating-3.5);return hi.length>=80?hi:played;})();
 const prepped=evalList.map(c=>demoPrepEmpirical(pSeed,prof,c));
 const target=isBoard?prof[0]:preset.targetRating+0.004;
 const val=sh=>{
  const recs=prepped.map(q=>{const r=demoEvalEmpirical(prof,q,sh);return {...q.c,...r,played:true,rating:rating(q.c.constant,r.score,version),op:power(q.c.constant,r.score,r.full_combo)};});
  if(isBoard)return calculateOP(recs,true).pct;
  return (options.region==='jp'?profileRating(recs,version).value:nationalProfileRating(recs).value)??0;
 };
 let lo=-1.6,hi=1.8;
 for(let i=0;i<12;i++){const mid=(lo+hi)/2;if(val(mid)>=target)hi=mid;else lo=mid;}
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
   lamp=score>=DEMO_MIN_AJ_SCORE&&seed%2===0?'alljustice':score>=990000&&seed%3===0?'fullcombo':null;
  }
  if(preset.id==='beginner'){
   const base=constant<=7?995000:constant<=10?973000:constant<=12?943000:900000;
   score=Math.max(750000,Math.min(1009999,base+(seed%30001)-15000));
   lamp=score>=DEMO_MIN_AJ_SCORE&&seed%5===0?'alljustice':score>=985000&&seed%7===0?'fullcombo':null;
  }
  if(lamp==='alljustice'&&score<DEMO_MIN_AJ_SCORE)lamp=score>=990000?'fullcombo':null;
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
   const lp=sc===1010000?'alljusticecritical':sc>=DEMO_MIN_AJ_SCORE&&seed%3===0?'alljustice':sc>=1000000&&seed%2===0?'fullcombo':null;
   weScores207.push({id:wid,level_index:5,...demoFinalizeScoreLamp(sc,lp,demoChartNotes(pseudo)),full_chain:null});
  }
 }
 const finalScores207=weScores207.length?scores.concat(weScores207):scores;
 const recents=demoBuildRealisticRecents(preset,all,map,weScores207);
 return {key:'demo-'+preset.id,demoId:preset.id,player:{name:'演示 · '+preset.name,level:totalLevel%100,reborn_count:Math.floor(totalLevel/100),rating:demoRating,rating_possession:board==='none'?'normal':board,class_emblem:demoClassEmblem,trophy:preset.trophy||(preset.theoretical?{id:9999,name:'ALL JUSTICE CRITICAL 覇王',color:'rainbow'}:{id:1000,name:'CHUNITHM プレイヤー',color:'normal'})},scores:finalScores207,recents,time:Date.now(),meta:{provider:'演示数据',version,region,readAt:new Date().toISOString(),warnings:[]},demoOP:op};
}

function recentStatusNote(){return '';}

function hasRecentView(a){return demoIdentity(a)||!!a?.recents?.length||['ready','empty','stale'].includes(a?.meta?.recentsStatus);}
