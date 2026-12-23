// Pure planning tools. They read canonical scores and never change saved bests.
function insightRegularRows(all){
 const rows=new Map();
 for(const row of all||[]){
  if(!isPlayerOPChart(row))continue;
  const k=chartKey(row),old=rows.get(k);
  if(!old||row.played&&!old.played||Number.isFinite(row.score)&&(!Number.isFinite(old.score)||row.score>old.score||(row.score===old.score&&insightLampRank(row.full_combo)>insightLampRank(old.full_combo))))rows.set(k,row);
 }
 return [...rows.values()];
}
const _nfkcTitleCache=new Map(),_asciiPrintableRe=/^[\x20-\x7e]*$/;
function normChunirecTitle(t){
 const raw=String(t||'');
 if(_asciiPrintableRe.test(raw))return raw.trim();
 let norm=_nfkcTitleCache.get(raw);
 if(norm===undefined){norm=raw.normalize('NFKC').trim();if(_nfkcTitleCache.size>6000)_nfkcTitleCache.clear();_nfkcTitleCache.set(raw,norm);}
 return norm;
}
function buildChunirecIndex(snapshotCharts){
 const index=new Map(),meta=Array.isArray(snapshotCharts)?{}:snapshotCharts?.meta||{},charts=Array.isArray(snapshotCharts)?snapshotCharts:snapshotCharts?.charts||[];
 for(const chart of charts){
  const k=normChunirecTitle(chart.title)+':'+(chart.difficulty??chart.level_index);
  if(!index.has(k))index.set(k,{chart,meta,_rates:undefined});else index.set(k,null);
 }
 return index;
}
function findChunirecChart(index,row){
 if(!index||!row)return null;
 return index.get(normChunirecTitle(row.title)+':'+(row.level_index??row.difficulty))||null;
}
function sampleChartRates(value){
 if(!value)return null;
 if(value._rates!==undefined)return value._rates;
 const hasSlot=Object.prototype.hasOwnProperty.call(value,'_rates');
 const chart=value.chart||value,meta=value.meta||{},players=Number(chart.players);
 if(!Number.isFinite(players)||players<=0){if(hasSlot)value._rates=null;return null;}
 const result={players,date:meta.retrievedAt||meta.retrieved_at||null};
 for(const name of ['s','ss','ssp','sss','sssp','aj','fc','max']){
  const count=chart.counts?.[name];
  result[name]=Number.isFinite(count)&&count>=0&&count<=players?count/players*100:null;
 }
 if(hasSlot)value._rates=result;
 return result;
}
function insightLampRank(lamp){return {fullcombo:1,alljustice:2,alljusticecritical:3}[lamp]||0;}
function insightTargetLamp(score,lamp){
 if(score===1010000)return 'alljusticecritical';
 if(lamp==='alljusticecritical')return score>=1000000?'alljustice':null;
 if(lamp==='alljustice'&&score<1000000)return null;
 return ['fullcombo','alljustice'].includes(lamp)?lamp:null;
}
function insightStats(row,index){return sampleChartRates(findChunirecChart(index,row));}
function insightScoreText(score){const n=Math.trunc(Number(score));if(!Number.isFinite(n))return String(score);const s=String(Math.abs(n));let out='';for(let i=s.length;i>0;i-=3)out=(i>3?',':'')+s.slice(Math.max(0,i-3),i)+out;return n<0?'-'+out:out;}
// The single-chart Rating a player reaches now: the mean of their ten best, and at least 5, as a few first plays say
// little. Without scores, an easy EXPERT.
function playerAbility(rows){
 const best=rows.filter(r=>r.played&&Number.isFinite(r.rating)&&r.rating>0).map(r=>r.rating).sort((a,b)=>b-a).slice(0,10);
 return best.length?Math.max(5,best.reduce((n,v)=>n+v,0)/best.length):7;
}
// OP advice starts at constant 10, or lower for a player whose level is not there yet.
function opAdviceMinConst(rows){return Math.max(1,Math.min(10,Math.floor(playerAbility(insightRegularRows(rows)))-2));}
// How likely a target is within reach: 1 up to 0.3 above the ability, then falling quickly. A chart whose constant is
// over 1 above the ability is too hard even for a low score. It weighs recommendations; a list the player sorts by
// gain or constant ignores it (`byLevel: false` for OP, where one chart stands for each song).
function targetReach(targetRating,constant,ability){
 const over=Math.max(Number(targetRating)-0.3,Number(constant)-1)-ability;
 return over>0?Math.max(1e-6,Math.exp(-over/0.25)):1;
}
function recommendOP(allRows,{limit=12,mode='balanced',levelRange='all',statsIndex=null,minConst=null,maxConst=null,lazyStats=false,byLevel=true}={}){
 const all=insightRegularRows(allRows),{earned}=selectPlayerOPCharts(all),unknownPlayedSongs=new Set(all.filter(r=>!r.opLocked&&r.played&&!Number.isFinite(r.score)).map(r=>String(r.id))),ability=playerAbility(all),candidates=[];

 function matchesLevelRange(lvl, range) {
  if (!range || range === 'all') return true;
  const parseLv = s => {
   const m = String(s).match(/^(\d+)(\+)?$/);
   if (!m) return parseFloat(s) || 0;
   return parseInt(m[1], 10) + (m[2] ? 0.5 : 0);
  };
  const parts = range.split('-');
  if (parts.length !== 2) return true;
  const min = parseLv(parts[0]);
  const max = parseLv(parts[1]);
  const cur = parseLv(lvl);
  return cur >= min && cur <= max + 0.01;
 }

 for(const row of all){
  if(row.opLocked||unknownPlayedSongs.has(String(row.id))||!Number.isFinite(row.constant)||row.constant<0||!Number.isFinite(row.maxOp)||row.maxOp<=0)continue;
  if(Number.isFinite(minConst)&&row.constant<minConst)continue;
  if(Number.isFinite(maxConst)&&row.constant>maxConst)continue;
  if(!matchesLevelRange(row.level, levelRange))continue;

  const prior=Number.isInteger(row.score)?row.score:0,winner=earned.get(String(row.id)),currentSongOP=winner?.op||0,oldLamp=insightLampRank(row.full_combo),targets=[];
  const opGap=Math.max(0,row.maxOp-currentSongOP);
  if(opGap<=0)continue;

  const AJ_RECOMMEND_MIN_SCORE=1009700;
  if(row.played&&prior>=975000&&oldLamp<1)targets.push({score:prior,lamp:'fullcombo',label:'保持分数补 FC',type:'lamp'});
  if(row.played&&prior>=AJ_RECOMMEND_MIN_SCORE&&oldLamp<2)targets.push({score:prior,lamp:'alljustice',label:'保持分数补 AJ',type:'lamp'});
  const resolveTargetLamp=s=>s>=AJ_RECOMMEND_MIN_SCORE&&s<1010000&&oldLamp<2?'alljustice':insightTargetLamp(s,row.full_combo);
  const steps=[975000,1000000,1005000,1007500,1009000,1009700,1009900,1010000].filter(s=>s>prior&&power(row.constant,s,resolveTargetLamp(s))>currentSongOP);
  // A chart not played yet aims at the best grade within the player's level, up to SSS+; a played one takes the next step.
  const next=(!row.played&&steps.findLast(s=>s<=1009000&&targetReach(rating(row.constant,s),row.constant,ability)===1))||steps[0];
  if(next!=null){
   const nextLamp=resolveTargetLamp(next);
   const autoAj=nextLamp==='alljustice'&&oldLamp<2;
   targets.push({score:next,lamp:nextLamp,label:next===1010000?'挑战理论值':autoAj?'推到 '+insightScoreText(next)+' 分并补 AJ':'推到 '+insightScoreText(next)+' 分',type:autoAj?'score-lamp':(row.played?'score':'unplayed')});
  }

  if(!targets.length && prior<1010000){
   targets.push({score:1010000,lamp:'alljusticecritical',label:'挑战理论值 (AJC)',type:'theory'});
  }

  for(const target of targets){
   if(target.score<prior||(target.lamp==='alljustice'&&target.score<(oldLamp<2?AJ_RECOMMEND_MIN_SCORE:1000000)))continue;
   const targetOP=power(row.constant,target.score,target.lamp),gain=Math.round(Math.max(0,targetOP-currentSongOP)*200)/200;
   if(!(gain>0)&&prior>0)continue;
   const scoreGap=target.score-prior,stats=lazyStats?null:insightStats(row,statsIndex),sampleReference=stats&&stats.players>=100?(target.lamp==='alljustice'?stats.aj:stats.sssp):null,referenceFactor=sampleReference==null?1:1+Math.max(0,Math.min(100,sampleReference))/100*.15;
   const reach=targetReach(rating(row.constant,target.score),row.constant,ability);
   const cost=target.type==='lamp'?(target.lamp==='alljustice'?1.6:1):1+scoreGap/6000;
   candidates.push({...row,targetScore:target.score,targetLamp:target.lamp,currentOP:currentSongOP,currentWinnerOP:currentSongOP,targetOP,gain,scoreGap,opGap,label:target.label,type:target.type,stats,reach,rankScore:gain/cost*referenceFactor*(byLevel?reach:1),currentWinnerKey:winner?chartKey(winner):null,representativeChanges:winner?chartKey(winner)!==chartKey(row):true});
  }
 }
 candidates.sort((a,b)=>(mode==='nearest'?a.scoreGap-b.scoreGap:mode==='gain'?b.gain-a.gain:b.rankScore-a.rankScore)||b.opGap-a.opGap||b.gain-a.gain||a.scoreGap-b.scoreGap||a.id-b.id||a.level_index-b.level_index);
 const songs=new Set(),result=[];
 for(const candidate of candidates){if(songs.has(String(candidate.id)))continue;songs.add(String(candidate.id));result.push(candidate);if(result.length>=limit)break;}
 return result;
}
// Unify per-chart 0.01 floor with canonical B50 calculation.
function ratingAdviceValue(value){return typeof ratingFloor==='function'?ratingFloor(value):Math.floor(Math.max(0,value)*100+1e-7)/100;}
function ratingAdviceGain(target,floor){return Math.max(0,(Math.floor(Math.max(0,target)*100+1e-7)-Math.floor(Math.max(0,floor)*100+1e-7))/100);}
function opRecommendationWeight99(row){
 const lamp=insightLampRank(row.full_combo),priority=lamp<1?9:lamp<2?3:1;
 const score=Number.isFinite(row.score)?row.score:row.played===false?0:1009000;
 return priority*(1+1.5*Math.max(0,Math.min(1,(1009000-score)/34000)))*(row.reach??1);
}
function ratingTargetReference99(row){
 const target=row.targetScore;
 const tier=Number.isFinite(target)?[[1009000,'sssp','SSS+'],[1007500,'sss','SSS'],[1005000,'ssp','SS+'],[1000000,'ss','SS'],[975000,'s','S']].find(([minimum])=>target>=minimum):null;
 const rate=tier?row.stats?.[tier[1]]:null,players=Number(row.stats?.players);
 return {key:tier?.[1]||null,label:tier?.[2]||null,rate:Number.isFinite(rate)&&rate>=0&&rate<=100&&players>0?rate:null,players:Number.isFinite(players)&&players>0?players:0};
}
function ratingRecommendationWeight(row){
 const reference=ratingTargetReference99(row),confidence=reference.players/(reference.players+100);
 const factor=reference.rate==null?1:1+((.6+3.4*reference.rate/100)-1)*confidence;
 return Math.pow(Math.max(1,(row.singleGain||0)*100),0.85)*factor*(row.reach??1);
}
// Exponential races sample without replacement; a larger weight wins more often.
function weightedAdviceOrder(items,weight=()=>1,random=Math.random){
 return items.map((row,i)=>({row,i,key:-Math.log(Math.max(Number.MIN_VALUE,Math.min(1,random(row))))/Math.max(Number.MIN_VALUE,weight(row))})).sort((a,b)=>a.key-b.key||a.i-b.i).map(x=>x.row);
}
function randomizeRatingAdvice(items,random=Math.random){
 return [...weightedAdviceOrder(items.filter(r=>r.singleGain>=0.01),ratingRecommendationWeight,random),...weightedAdviceOrder(items.filter(r=>!(r.singleGain>=0.01)),()=>1,random)];
}
// Deterministic orders share the full candidate list with weighted recommendations.
function sortAdvice91(items,kind,mode,direction=-1){
 const field=r=>mode==='gain'?(kind==='rating'?r.singleGain:r.gain):mode==='opGap'?r.opGap:mode==='scoreGap'?(Number.isFinite(r.targetScore)?r.targetScore-(r.score||0):null):mode==='score'?r.score:mode==='constant'?r.constant:null;
 const dir=direction===1?1:-1;
 return [...items].sort((a,b)=>{
  const tie=()=>String(a.title||'').localeCompare(String(b.title||''),'zh-CN')||Number(a.id)-Number(b.id)||(a.level_index??0)-(b.level_index??0);
  if(mode==='title')return String(a.title||'').localeCompare(String(b.title||''),'zh-CN')*dir||tie();
  const av=field(a),bv=field(b),validA=Number.isFinite(av),validB=Number.isFinite(bv);
  return !validA?validB?1:tie():!validB?-1:(av-bv)*dir||tie();
 });
}
function targetTolerance91(notes,target){
 if(!Number.isSafeInteger(notes)||notes<1||notes>10000000)return {available:false,error:'请选择谱面，或填写有效的总物量（正整数）。',targets:[]};
 if(!Number.isInteger(target)||target<0||target>1010000)return {available:false,error:'目标分数须为 0～1,010,000 的整数。',targets:[]};
 const grades=[[1010000,'理论值'],[1009000,'SSS+'],[1007500,'SSS'],[1005000,'SS+'],[1000000,'SS'],[990000,'S+'],[975000,'S']];
 const targets=[target,...grades.filter(([score])=>score!==target).map(([score])=>score)];
 const result=chartTolerance(notes,targets);
 result.targets=result.targets.map(row=>({...row,custom:row.target===target,label:(row.target===target?'你的目标'+(grades.some(([score])=>score===target)?' · ':''):'')+(grades.find(([score])=>score===row.target)?.[1]||'')}));
 return result;
}
function recommendRating(allRows,{region='cn',version=24527,newVersions,limit=12,statsIndex=null,excludeInTable=false,perChart=false}={}){
 const scope=ratingScope(region,version),all=insightRegularRows(allRows),selected=scope.version,fresh=newVersions||scope.newVersions,freshSet=new Set(fresh),legacy=scope.legacy,selection=bestSelection(all,null,selected,fresh),pools={B30:selection.bests,N20:selection.new_bests},members={B30:new Map(selection.bests.map(r=>[chartKey(r),r])),N20:new Map(selection.new_bests.map(r=>[chartKey(r),r]))},ability=playerAbility(all),candidates=[];
 const capBonus=typeof ratingCapBonus120==='function'?ratingCapBonus120(selected):(selected>0&&selected<20000?2:2.15);
 const capScore=typeof ratingCapScore120==='function'?ratingCapScore120(selected):(selected>0&&selected<20000?1007500:1009000);
 const floorUnitsFn=v=>typeof ratingUnits==='function'?ratingUnits(v):Math.floor(Math.max(0,v)*100+1e-7);
 const targets=new Map(),targetFor=(constant,value)=>{const key=constant+':'+value;if(!targets.has(key))targets.set(key,scoreToReach(constant,value,'rating','',selected));return targets.get(key);};

 for(const row of all){
  const chartVersion=row.chartVersion??row.version;
  const poolVersion=typeof ratingPoolVersion127==='function'?ratingPoolVersion127(row):chartVersion;
  if(row.opLocked||!Number.isFinite(row.constant)||!Number.isFinite(chartVersion)||chartVersion>selected||row.played&&!Number.isInteger(row.score))continue;
  const isNew=!legacy&&freshSet.has(poolVersion),group=isNew?'N20':'B30',pool=pools[group],cap=group==='N20'?20:30,member=members[group].get(chartKey(row));
  
  if(excludeInTable&&member)continue;

  const floor=member?.rating??(pool.length<cap?0:pool.at(-1)?.rating??0);
  const maxPossible=row.constant+capBonus;
  if(floorUnitsFn(maxPossible)<=floorUnitsFn(floor))continue;

  // Plan in displayed hundredths; the target must advance at least one tick.
  let reqRating=floor>0?Math.round(Math.ceil((ratingAdviceValue(floor)+0.01-1e-9)/0.05)*0.05*100)/100:Math.max(0,row.constant);
  if(reqRating>maxPossible+1e-6)reqRating=Math.floor(maxPossible*100+1e-7)/100;
  if(maxPossible<reqRating-1e-6)continue;

  const prior=Number.isInteger(row.score)?row.score:0;
  let currentTargetRating=reqRating;
  let targetScore=targetFor(row.constant,currentTargetRating);
  if(floor===0&&targetScore<975000)targetScore=975000;

  while(targetScore!=null&&prior>=targetScore&&currentTargetRating+0.05<=maxPossible+1e-6){
   currentTargetRating=Math.round((currentTargetRating+0.05)*100)/100;
   targetScore=targetFor(row.constant,currentTargetRating);
  }
  if((targetScore==null||prior>=targetScore)&&prior<capScore&&floorUnitsFn(rating(row.constant,capScore,selected))>floorUnitsFn(floor)){
   currentTargetRating=rating(row.constant,capScore,selected);
   targetScore=capScore;
  }

  if(targetScore==null||targetScore>capScore||prior>=targetScore)continue;

  const targetRating=rating(row.constant,targetScore,selected);
  const singleUnits=Math.max(0,floorUnitsFn(targetRating)-floorUnitsFn(floor));
  const singleGain=singleUnits/100;
  const gain=singleUnits/((legacy?30:50)*100);
  if(singleGain<0.01)continue;

  const scoreGap=targetScore-prior;
  const stats=insightStats(row,statsIndex);

  let r1='sss',r2='sssp',adjacentLabel='SSS + SSS+';
  if(targetScore>=1007500){r1='sss';r2='sssp';adjacentLabel='SSS + SSS+';}
  else if(targetScore>=1005000){r1='ssp';r2='sss';adjacentLabel='SS+ + SSS';}
  else if(targetScore>=1000000){r1='ss';r2='ssp';adjacentLabel='SS + SS+';}
  else{r1='s';r2='ss';adjacentLabel='S + SS';}

  const rate1=stats&&Number.isFinite(stats[r1])?stats[r1]:0;
  const rate2=stats&&Number.isFinite(stats[r2])?stats[r2]:0;
  const combinedRate=rate1+rate2;

  candidates.push({
   ...row,targetScore,targetRating,currentTargetRating,gain,singleGain,group,floor,scoreGap,stats,legacy,
   r1,r2,rate1,rate2,combinedRate,adjacentLabel,inTable:!!member,reach:targetReach(targetRating,row.constant,ability),
   label:member?('推到 '+insightScoreText(targetScore)+' 分'):(`入榜 ${group} · 需 ${insightScoreText(targetScore)} 分`),
   rankScore:(combinedRate>0?combinedRate:(1/(1+scoreGap/6000)))*(1+gain*2)
  });
 }
 candidates.sort((a,b)=>(b.singleGain*b.reach-a.singleGain*a.reach)||(b.gain-a.gain)||(b.rankScore-a.rankScore)||(a.scoreGap-b.scoreGap)||(a.id-b.id)||((b.level_index??0)-(a.level_index??0)));
 const seen=new Set(),result=[];
 for(const candidate of candidates){
  const dedupeKey=perChart?chartKey(candidate):String(candidate.id);
  if(seen.has(dedupeKey))continue;
  seen.add(dedupeKey);
  result.push(candidate);
  if(result.length>=limit)break;
 }
 return result;
}
// A score is reachable when some judgement mix gives exactly it. Each chart has a loss of 1 unit per JUSTICE,
// 51 per ATTACK and 101 per MISS (1 unit = 10000/notes points), and the score is floored (see chartTolerance).
// Exact for notes <= 10000, where every score maps to one loss value; larger counts are not judged.
function chartScoreReachable(notes,score){
 if(!Number.isSafeInteger(notes)||notes<=0||notes>10000||!Number.isInteger(score)||score<0||score>1010000)return false;
 const loss=Math.floor((1010000-score)*notes/10000);
 if(Math.floor((1010000*notes-10000*loss)/notes)!==score)return false;
 // Fewest judgements that make up this loss; the chart must have that many notes.
 let fewest=Infinity;
 for(let miss=Math.floor(loss/101);miss>=0;miss--){
  const rest=loss-101*miss,attack=Math.floor(rest/51),count=miss+attack+(rest-51*attack);
  if(count<fewest)fewest=count;
 }
 return fewest<=notes;
}
function nearestReachableScores(notes,score,span=400){
 let below=null,above=null;
 for(let d=1;d<=span&&(below===null||above===null);d++){
  if(below===null&&chartScoreReachable(notes,score-d))below=score-d;
  if(above===null&&chartScoreReachable(notes,score+d))above=score+d;
 }
 return {below,above};
}
function chartTolerance(rowOrNotes,targets=[1007500,1009000,1009900]){
 const value=typeof rowOrNotes==='number'?rowOrNotes:rowOrNotes?.notes??rowOrNotes,notes=typeof value==='number'?value:value?.total;
 if(!Number.isSafeInteger(notes)||notes<=0||notes>10000000)return {available:false,notes:null,targets:[],lossOf:null,breakdown:[],breakdownComplete:false,equivalentLoss:null};
 const scoreForLoss=loss=>Math.floor((1010000*notes-10000*loss)/notes),rows=[];
 for(const target of targets){
  if(!Number.isInteger(target)||target<0||target>1010000)continue;
  let lossUnits=Math.max(0,Math.floor((1010000-target)*notes/10000));
  while(lossUnits>0&&scoreForLoss(lossUnits)<target)lossUnits--;
  while(scoreForLoss(lossUnits+1)>=target)lossUnits++;
  const maxJustice=Math.min(notes,lossUnits),maxAttack=Math.min(notes,Math.floor(lossUnits/51)),maxMiss=Math.min(notes,Math.floor(lossUnits/101));
  rows.push({target,lossUnits,maxJustice,maxAttack,maxMiss,mixWithAttack:{attack:maxAttack,justice:Math.min(notes-maxAttack,lossUnits-51*maxAttack)},scoreAtJusticeLimit:scoreForLoss(maxJustice),scoreAfterOneMoreJustice:maxJustice<notes?scoreForLoss(maxJustice+1):null});
 }
 const types=['tap','hold','slide','air','flick'],complete=!!value&&typeof value==='object'&&types.every(t=>Number.isFinite(value[t])&&value[t]>=0),sum=complete?types.reduce((n,t)=>n+value[t],0):0;
 const breakdownComplete=complete&&sum===notes,breakdown=breakdownComplete?types.map(type=>({type,count:value[type],pct:value[type]/notes*100})):[];
 const score=rowOrNotes?.score,equivalentLoss=Number.isInteger(score)&&score>=0&&score<=1010000?(1010000-score)*notes/10000:null;
 return {available:true,notes,targets:rows,lossOf:{justice:10000/notes,attack:510000/notes,miss:1010000/notes},breakdown,breakdownComplete,equivalentLoss};
}
// Mistakes already made, in any mix, and how many more of a single kind each target still allows.
// A target that is already out of reach reports how many points are missing instead.
function chartMistakeBudget(notes,used={},targets=[1007500,1009000]){
 const justice=used.justice??0,attack=used.attack??0,miss=used.miss??0;
 if(!Number.isSafeInteger(notes)||notes<=0||![justice,attack,miss].every(n=>Number.isSafeInteger(n)&&n>=0))return {valid:false};
 const count=justice+attack+miss;
 if(count>notes)return {valid:false,count,notes};
 const loss=justice+51*attack+101*miss,score=Math.floor((1010000*notes-10000*loss)/notes),free=notes-count;
 const rows=chartTolerance(notes,targets).targets.map(t=>{
  const room=t.lossUnits-loss;
  return room<0?{target:t.target,reached:false,short:t.target-score}
   :{target:t.target,reached:true,justice:Math.min(free,room),attack:Math.min(free,Math.floor(room/51)),miss:Math.min(free,Math.floor(room/101))};
 });
 return {valid:true,count,loss,score,rows};
}

