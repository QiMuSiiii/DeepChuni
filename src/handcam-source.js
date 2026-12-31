// Keep the complete chart row for follow-up edits. Song metadata uses the same
// catalog, difficulty and official constant as the score detail dialog.
function handcamRows(query='',limit=36){
 const priority=[4,3,2,0,1,5];
 const difficulty=(a,b)=>priority[a.level_index]-priority[b.level_index];
 const best=(a,b)=>Number(b.score!=null)-Number(a.score!=null)
  ||(b.rating??0)-(a.rating??0)||difficulty(a,b);
 return rankMusicSearch104(rows,query,{limit,tieBreak:query.trim()?(a,b)=>a.id-b.id||difficulty(a,b):best});
}

function handcamJacketUrl(source){
 const id=Number(source?.jacket);
 return Number.isSafeInteger(id)&&id>0?'/jacket/'+id+'?v=90':'';
}

function handcamCombo(score,combo){
 if(score===1010000)return 'alljusticecritical';
 if(combo==='alljustice'&&score>=1000000)return combo;
 if(combo==='fullcombo'&&score>=500000)return combo;
 return null;
}

function handcamSource({row,record}={}){
 if(!row)row=record||handcamRows('',1)[0]||{};
 if(record&&record.id!=null&&chartKey(row)!==chartKey(record))record=null;
 const count=value=>{
  if(typeof value!=='number'&&!(typeof value==='string'&&value.trim()))return null;
  const n=Number(value);
  return Number.isSafeInteger(n)&&n>=0?n:null;
 };
 // A best score and its lamps can come from different attempts or sources.
 // Only single plays carry their own lamps and judgements. Never fill a
 // missing field on a play from the chart's personal best.
 const n=count((record||row).score);
 const score=n!==null&&n<=1010000?n:null;
 const judges=record?.judges??record?.judgements??record??{};
 return {
  row,title:row.title||row.song_name||'',artist:row.artist||'',
  level_index:row.level_index??3,level:row.level||'',
  constant:Number.isFinite(row.origConstant)?row.origConstant:row.constant??null,
  jacket:row.jacket||row.origin_id||row.id,
  kind:record?'recent':score!==null?'best':'manual',
  score,play_time:record?.play_time||null,
  full_combo:handcamCombo(score,record?.full_combo),
  full_chain:isFullChain(record?.full_chain)?record.full_chain:null,
  clear:LXNS_CSV_CLEARS.includes(record?.clear)?record.clear:null,
  judges:{
   jc:count(judges.jc??judges.justice_critical??judges.justiceCritical),
   j:count(judges.j??judges.justice),atk:count(judges.atk??judges.attack),
   miss:count(judges.miss),fast:count(judges.fast),late:count(judges.late)
  }
 };
}
