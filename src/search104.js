// Prepared queries, unified relevance ranking, and normalized row indexes.
const musicQueries104=new Map(),musicRoman104=new Map();
let musicRows104=new WeakMap(),musicWarm104=null,musicWarmHandle104=0;
const searchFolded104=v=>String(v??'').normalize('NFKC').toLowerCase().replace(/[\u4e00-\u9fff]/g,c=>typeof KANJI_SIMP173==='object'&&KANJI_SIMP173[c]||c).replace(/[\u30a1-\u30f6]/g,c=>String.fromCharCode(c.charCodeAt(0)-0x60)).replace(/[\s\p{P}\p{S}]+/gu,' ').trim();
const hasWordBoundary104=(f,q)=>Boolean(f&&q)&&(' '+f+' ').includes(' '+q+' ');
function prepareMusicQuery104(raw){
 const text=String(raw||'');let q=musicQueries104.get(text);if(q)return q;
 const trimmed=text.trim(),m=text.match(/^\s*(曲师|曲師|artist|composer|谱师|譜師|charter|designer)\s*[:：]\s*(.*?)\s*$/i),value=m?m[2]:text;
 const nf=typeof searchNorm173==='function'?searchNorm173:normalizedAliasText,plain=nf(text),vp=nf(value),tok=typeof searchTokens173==='function'?searchTokens173:s=>nf(s)?[nf(s)]:[];
 q={raw:text,trimmed,plain,folded:searchFolded104(text),tokens:tok(text),vp,vf:searchFolded104(value),vt:tok(value),isId:/^\d+$/.test(trimmed),credit:typeof creatorName103==='function'?creatorName103(value):String(value||'').normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{S}]/gu,''),latin:/[a-z]/i.test(value),scoped:m?{role:/^(曲师|曲師|artist|composer)$/i.test(m[1])?'artist':'designer',value}:null};
 if(musicQueries104.size>256)musicQueries104.clear();musicQueries104.set(text,q);return q;
}
function romanMusicText104(value){
 const text=String(value||'');if(!/\p{Script=Han}/u.test(text)||!globalThis.pinyinPro?.pinyin)return '';
 if(musicRoman104.has(text))return musicRoman104.get(text);
 const nf=typeof searchNorm173==='function'?searchNorm173:normalizedAliasText,simp=typeof KANJI_SIMP173==='object'?text.replace(/[\u4e00-\u9fff]/g,c=>KANJI_SIMP173[c]||c):text;
 const res=nf(globalThis.pinyinPro.pinyin(simp,{toneType:'none'})+' '+globalThis.pinyinPro.pinyin(simp,{pattern:'first',toneType:'none'}));
 if(musicRoman104.size>8192)musicRoman104.clear();musicRoman104.set(text,res);return res;
}
const rowDesignerText104=r=>!r||typeof r!=='object'?'':(r.note_designer||r.masDesigner||(Array.isArray(r.difficulties)?r.difficulties.map(d=>d?.note_designer||'').filter(Boolean).join(' '):''));
// Normalizing text is the expensive part of a search. A song is prepared once for all its difficulties, and stays
// valid while its aliases and pinyin are the same objects.
const musicSongs104=new Map(),musicDesigners104=new Map(),musicNorm104=v=>(typeof searchNorm173==='function'?searchNorm173:normalizedAliasText)(v);
function musicSongIndex104(row,own,aliases,py){
 const key=JSON.stringify([row?.id,row?.title,row?.artist,own]);let s=musicSongs104.get(key);
 if(s&&s.aliases===aliases&&s.py===py)return s;
 const ts=String(row?.title||''),as=String(row?.artist||''),al=[],seen=new Set();
 for(const a of [...(own||[]),...(aliases||[])]){const raw=String(a||'').trim(),n=raw?musicNorm104(raw):'';if(n&&!seen.has(n)){seen.add(n);al.push([raw,n]);}}
 const pn=(py||[]).map(p=>musicNorm104(p)).filter(Boolean);
 s={aliases,py,idStr:row?.id!=null?String(row.id):'',nid:musicNorm104(row?.id),tn:musicNorm104(ts),tf:searchFolded104(ts),an:musicNorm104(as),af:searchFolded104(as),al,pn,
  fallback:[...(pn.length?[]:[ts]),as,...(own||[]),...(aliases||[])].filter(t=>/\p{Script=Han}/u.test(String(t||''))),roman:null,rp:null};
 if(musicSongs104.size>8192)musicSongs104.clear();musicSongs104.set(key,s);return s;
}
function musicDesignerIndex104(ds){
 let d=musicDesigners104.get(ds);
 if(!d){d=[musicNorm104(ds),searchFolded104(ds)];if(musicDesigners104.size>4096)musicDesigners104.clear();musicDesigners104.set(ds,d);}
 return d;
}
function musicRowIndex104(row){
 const aliases=typeof aliasIndex!=='undefined'&&aliasIndex instanceof Map?aliasIndex.get(Number(row?.id)):undefined,py=(typeof pinyinData==='object'&&pinyinData?pinyinData[row?.id]:undefined)||row?.pinyin,own=row?.aliases,aVer=typeof aliasVersion173==='number'?aliasVersion173:0,ds=rowDesignerText104(row);
 let c=musicRows104.get(row);
 if(c&&c.aVer===aVer&&c.title===row.title&&c.artist===row.artist&&c.ds===ds&&c.aliases===aliases&&c.py===py&&c.own===own&&c.ownLen===(own?.length||0)&&searchIndex.get(c.key)===c)return c;
 const key=JSON.stringify([row?.id,row?.title,row?.artist,ds,own,aVer]),ex=searchIndex.get(key);
 if(ex&&typeof ex==='object'&&ex.aVer===aVer&&ex.aliases===aliases&&ex.py===py&&ex.ds===ds){musicRows104.set(row,ex);return ex;}
 const song=musicSongIndex104(row,own,aliases,py),[dn,df]=musicDesignerIndex104(ds);
 c={...song,song,key,aVer,title:row?.title,artist:row?.artist,ds,own,ownLen:own?.length||0,dn,df,
  plainCompact:[song.tn,song.an,dn,song.nid,...song.al.map(x=>x[1]),...song.pn].filter(Boolean).join('\u0000')};
 if(searchIndex.size>20000)searchIndex.clear();searchIndex.set(key,c);musicRows104.set(row,c);return c;
}
function ensureMusicRoman104(e){
 const s=e.song;
 if(s.roman===null){
  // Without the pinyin library there is nothing to keep: the next search after it has loaded computes it.
  if(!globalThis.pinyinPro?.pinyin){e.rp=[];e.roman='';return;}
  s.rp=s.fallback.map(romanMusicText104).filter(Boolean);s.roman=s.rp.join('\u0000');
 }
 e.rp=s.rp;e.roman=s.roman;
}
const musicHit104=(t,s,v,d)=>({matched:true,tier:t,score:s,via:v,...(d?{detail:d}:{})}),musicAllIn104=(s,ts)=>ts.length>1&&ts.every(t=>s.includes(t));
// What a query finds in the song itself (ID, title, aliases, pinyin, artist) holds for all its difficulties. Kept for
// the current query, until the pinyin library or the creator index arrives or the aliases change (aliasVersion173).
let musicSongHits104={query:null,hits:null};
function musicSongHit104(e,row,q,raw){
 const pinyin=Boolean(globalThis.pinyinPro?.pinyin),creators=typeof creatorSearchMatch103;let m=musicSongHits104;
 if(m.query!==q||m.version!==e.aVer||m.pinyin!==pinyin||m.creators!==creators)m=musicSongHits104={query:q,version:e.aVer,pinyin,creators,hits:new Map()};
 let found=m.hits.get(e.song);if(found===undefined)m.hits.set(e.song,found=findMusicSong104(e,row,q,raw));
 return found;
}
function findMusicSong104(e,row,q,raw){
 const hit=musicHit104,allIn=musicAllIn104;
 if(q.isId&&e.idStr===q.trimmed)return hit(10,1000,'id');
 if(e.tn===q.plain)return hit(9,950,'title');
 const dLen=Math.max(0,e.tn.length-q.plain.length);
 if(e.tn&&((q.folded&&e.tf.startsWith(q.folded))||e.tn.startsWith(q.plain)))return hit(8,880+Math.max(0,20-dLen),'title');
 if(hasWordBoundary104(e.tf,q.folded))return hit(7,810+Math.max(0,20-dLen),'title');
 if(e.tn&&(e.tn.includes(q.plain)||allIn(e.tn,q.tokens)))return hit(6,740+Math.max(0,15-dLen),'title');
 if(e.al.length){
  let bs=0,ba='';for(const [ra,na] of e.al){const sc=na===q.plain?650:na.startsWith(q.plain)?610:(na.includes(q.plain)||allIn(na,q.tokens))?570:0;if(sc>bs){bs=sc;ba=ra;if(sc===650)break;}}
  if(bs)return hit(5,bs,'alias',ba);
 }
 const mPy=arr=>{let bs=0;for(const s of arr){const sc=s===q.plain?520:s.startsWith(q.plain)?480:(s.includes(q.plain)||allIn(s,q.tokens))?440:0;if(sc>bs){bs=sc;if(sc===520)break;}}return bs;};
 const ps=e.pn.length?mPy(e.pn):0;if(ps)return hit(4,ps,'pinyin');
 if(q.latin){ensureMusicRoman104(e);const rs=e.rp?.length?mPy(e.rp):0;if(rs)return hit(4,rs,'pinyin');}
 if(e.an&&(e.an===q.plain||hasWordBoundary104(e.af,q.folded)))return hit(3,380,'artist',String(row.artist||''));
 if((e.an&&(e.an.includes(q.plain)||allIn(e.an,q.tokens)))||(typeof creatorSearchMatch103==='function'&&creatorSearchMatch103(row,raw,'artist',q)))return hit(3,340,'artist',String(row.artist||''));
 return null;
}
function scoreMusicSearch104(row,raw){
 const q=prepareMusicQuery104(raw),hit=musicHit104,allIn=musicAllIn104,miss={matched:false,tier:0,score:0,via:''};
 if(!q.plain)return {matched:true,tier:0,score:0,via:''};
 if(!row||typeof row!=='object')return miss;
 const e=musicRowIndex104(row);
 if(!q.scoped){const found=musicSongHit104(e,row,q,raw);if(found)return found;}
 const cRow=e.ds&&!row.note_designer?{...row,note_designer:e.ds}:row;
 if(q.scoped){
  const isA=q.scoped.role==='artist',fn=isA?e.an:e.dn,ff=isA?e.af:e.df,qv=q.vp,qf=q.vf,via=q.scoped.role,d=isA?String(row.artist||''):e.ds;
  if(!qv)return miss;
  if(fn===qv)return hit(9,950,via,d);
  if((qf&&ff.startsWith(qf))||fn.startsWith(qv))return hit(8,880+Math.max(0,20-Math.max(0,fn.length-qv.length)),via,d);
  if(hasWordBoundary104(ff,qf))return hit(7,810+Math.max(0,20-Math.max(0,fn.length-qv.length)),via,d);
  if(fn.includes(qv)||allIn(fn,q.vt))return hit(3,380,via,d);
  return typeof creatorSearchMatch103==='function'&&creatorSearchMatch103(cRow,q.scoped.value,via,q)?hit(3,360,via,d):miss;
 }
 if(e.dn&&(e.dn===q.plain||hasWordBoundary104(e.df,q.folded)))return hit(2,300,'designer',e.ds);
 if((e.dn&&(e.dn.includes(q.plain)||allIn(e.dn,q.tokens)))||(typeof creatorSearchMatch103==='function'&&creatorSearchMatch103(cRow,raw,'designer',q)))return hit(2,260,'designer',e.ds);
 if(q.tokens.length>1){
  if(allIn(e.plainCompact,q.tokens))return hit(1,180,'multi');
  if(q.latin){ensureMusicRoman104(e);if(e.roman&&allIn(e.plainCompact+' '+e.roman,q.tokens))return hit(1,180,'multi');}
 }
 return miss;
}
function rankMusicSearch104(items,rawQuery,opts={}){
 const list=Array.isArray(items)?items:[],q=prepareMusicQuery104(rawQuery),tb=typeof opts.tieBreak==='function'?opts.tieBreak:null,lim=opts.limit>0?opts.limit:0,meta=Boolean(opts.withMeta),toRow=typeof opts.toRow==='function'?opts.toRow:null;
 if(!q.plain){const cp=list.slice();if(tb)cp.sort(tb);const sl=lim?cp.slice(0,lim):cp;return meta?sl.map(item=>({item,hit:{matched:true,tier:0,score:0,via:''}})):sl;}
 const flt=opts.filter!==false,byTier=Boolean(opts.byTierOnly),sc=[];
 for(let i=0;i<list.length;i++){const item=list[i],hit=scoreMusicSearch104(toRow?toRow(item):item,rawQuery);if(!flt||hit.matched)sc.push({item,hit,i});}
 sc.sort((a,b)=>(byTier?(b.hit.tier-a.hit.tier):(b.hit.score-a.hit.score))||(tb?tb(a.item,b.item):0)||(a.i-b.i));
 const sl=lim?sc.slice(0,lim):sc;return meta?sl:sl.map(x=>x.item);
}
function sortRowsWithSearch104(arr,rawQuery,cmp){
 if(!Array.isArray(arr)||arr.length<=1)return arr;
 if(!prepareMusicQuery104(rawQuery).plain){if(typeof cmp==='function')arr.sort(cmp);return arr;}
 const r=rankMusicSearch104(arr,rawQuery,{filter:false,byTierOnly:true,tieBreak:cmp});
 for(let i=0;i<r.length;i++)arr[i]=r[i];return arr;
}
const musicSearchMatch104=(row,raw)=>scoreMusicSearch104(row,raw).matched;
// The index is built ahead of the first search, in idle time. While a search waits for it, the work goes on in short
// slices without waiting for idle time, so that typing stays fluent.
let musicWarmWaiting104=[],searchWaiting104=0;
const musicWarmDone104=()=>!musicWarm104||musicWarm104.rows!==rows||musicWarm104.position>=musicWarm104.rows.length;
function musicWarmSchedule104(){
 const wanted=musicWarmWaiting104.length;
 musicWarmHandle104=!wanted&&typeof requestIdleCallback==='function'?{idle:requestIdleCallback(musicWarmStep104,{timeout:2000})}:{timer:setTimeout(musicWarmStep104,wanted?0:40)};
}
function musicWarmStep104(dl=null){
 musicWarmHandle104=0;const t=musicWarm104;if(!t||t.rows!==rows||document.hidden)return;
 const s=performance.now(),limit=musicWarmWaiting104.length||dl&&!dl.didTimeout?20:4;
 while(t.position<t.rows.length&&performance.now()-s<limit&&(!dl||dl.didTimeout||dl.timeRemaining()>1)){const r=t.rows[t.position++],e=musicRowIndex104(r);if(e.roman===null)ensureMusicRoman104(e);if(typeof creatorSearchTerms103==='function')creatorSearchTerms103(r);}
 if(t.position<t.rows.length)musicWarmSchedule104();
 else for(const resolve of musicWarmWaiting104.splice(0))resolve();
}
// Nothing is prepared before somebody uses a search box (warmPinyin198): most visits never search.
let searchUsed104=false;
function scheduleSearchWarm104(force=false){
 if(!searchUsed104)return;
 if(typeof rows==='undefined'||!Array.isArray(rows)||typeof window==='undefined')return;
 if(!force&&musicWarm104?.rows===rows)return;
 musicWarm104={rows,position:0};if(!musicWarmHandle104)musicWarmSchedule104();
}
function musicWarmed104(){
 if(musicWarmDone104())return Promise.resolve();
 return new Promise(resolve=>{
  musicWarmWaiting104.push(resolve);
  // Somebody waits now: do not leave the next slice to idle time.
  if(musicWarmHandle104?.idle){cancelIdleCallback(musicWarmHandle104.idle);musicWarmHandle104=0;}
  if(!musicWarmHandle104)musicWarmSchedule104();
 });
}
// Before showing the results of a query: wait for the pinyin and alias data and for the index, so that the first
// answer is complete. After 0.8 s the results come with what is there and a note, and are refreshed once when the
// rest has arrived.
async function searchReady104(){
 const limit=new Promise(resolve=>setTimeout(resolve,800));
 searchWaiting104++;
 try{
  if(globalThis.searchDataPending198)await Promise.race([globalThis.searchDataPending198,limit]);
  await Promise.race([musicWarmed104(),limit]);
 }finally{searchWaiting104--;}
}
if(typeof document!=='undefined')document.addEventListener('visibilitychange',()=>{if(!document.hidden)scheduleSearchWarm104(true);});
