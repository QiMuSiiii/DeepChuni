// Prepared queries and normalized immutable row indexes keep warm filtering cheap.
const musicQueries104=new Map(),musicRoman104=new Map();
let musicRows104=new WeakMap(),musicWarm104=null,musicWarmHandle104=0;
function prepareMusicQuery104(raw){
 const text=String(raw||'');let q=musicQueries104.get(text);if(q)return q;
 const m=text.match(/^\s*(曲师|曲師|artist|composer|谱师|譜師|charter|designer)\s*[:：]\s*(.*?)\s*$/i),value=m?m[2]:text;
 const plain=typeof searchNorm173==='function'?searchNorm173(text):normalizedAliasText(text);
 const tokens=typeof searchTokens173==='function'?searchTokens173(text):(plain?[plain]:[]);
 q={raw:text,plain,tokens,credit:typeof creatorName103==='function'?creatorName103(value):String(value||'').normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{S}]/gu,''),latin:/[a-z]/i.test(value),scoped:m?{role:/^(曲师|曲師|artist|composer)$/i.test(m[1])?'artist':'designer',value}:null};
 if(musicQueries104.size>256)musicQueries104.clear();musicQueries104.set(text,q);return q;
}
function romanMusicText104(value){
 const text=String(value||'');if(!/\p{Script=Han}/u.test(text)||!globalThis.pinyinPro?.pinyin)return '';
 if(musicRoman104.has(text))return musicRoman104.get(text);
 const normFn=typeof searchNorm173==='function'?searchNorm173:normalizedAliasText;
 const simp=typeof KANJI_SIMP173==='object'?text.replace(/[\u4e00-\u9fff]/g,ch=>KANJI_SIMP173[ch]||ch):text;
 const result=normFn(globalThis.pinyinPro.pinyin(simp,{toneType:'none'})+' '+globalThis.pinyinPro.pinyin(simp,{pattern:'first',toneType:'none'}));
 if(musicRoman104.size>8192)musicRoman104.clear();musicRoman104.set(text,result);return result;
}
function musicRowIndex104(row){
 const aliases=aliasIndex.get(Number(row.id)),py=pinyinData[row.id],own=row.aliases;
 const aVer=typeof aliasVersion173==='number'?aliasVersion173:0;
 let cached=musicRows104.get(row);
 if(cached&&cached.aVer===aVer&&cached.title===row.title&&cached.artist===row.artist&&cached.aliases===aliases&&cached.py===py&&cached.own===own&&cached.ownLength===(own?.length||0)&&searchIndex.get(cached.key)===cached)return cached;
 const key=JSON.stringify([row.id,row.title,row.artist,own,aVer]),existing=searchIndex.get(key);
 if(existing&&typeof existing==='object'&&existing.aVer===aVer&&existing.aliases===aliases&&existing.py===py){musicRows104.set(row,existing);return existing;}
 const normFn=typeof searchNorm173==='function'?searchNorm173:normalizedAliasText;
 const terms=[row.title,row.artist,row.note_designer,row.id,...(own||[]),...(aliases||[]),...(py||[])];
 const parts=terms.map(t=>normFn(t)).filter(Boolean);
 const fallback=[...(py?.length?[]:[row.title]),row.artist,...(own||[]),...(aliases||[])].filter(text=>/\p{Script=Han}/u.test(String(text||'')));
 cached={key,aVer,title:row.title,artist:row.artist,aliases,py,own,ownLength:own?.length||0,plain:parts.join(' '),plainCompact:parts.join('\u0000'),fallback,roman:null};
 if(searchIndex.size>20000)searchIndex.clear();searchIndex.set(key,cached);musicRows104.set(row,cached);return cached;
}
function musicSearchMatch104(row,raw){
 const q=prepareMusicQuery104(raw);if(!q.plain)return true;
 if(q.scoped)return typeof creatorSearchMatch103==='function'?creatorSearchMatch103(row,q.scoped.value,q.scoped.role,q):normalizedAliasText(q.scoped.role==='artist'?row.artist:row.note_designer).includes(q.credit);
 const entry=musicRowIndex104(row);
 if(entry.plainCompact.includes(q.plain)||(typeof creatorSearchMatch103==='function'&&creatorSearchMatch103(row,raw,'all',q)))return true;
 if(q.tokens.length>1&&q.tokens.every(tok=>entry.plainCompact.includes(tok)))return true;
 if(!q.latin)return false;
 if(entry.roman===null)entry.roman=entry.fallback.map(romanMusicText104).join('\u0000');
 if(entry.roman.includes(q.plain))return true;
 if(q.tokens.length>1){
  const combined=entry.plainCompact+' '+entry.roman;
  return q.tokens.every(tok=>combined.includes(tok));
 }
 return false;
}
function scheduleSearchWarm104(force=false){
 if(typeof rows==='undefined'||!Array.isArray(rows)||typeof window==='undefined')return;
 if(!force&&musicWarm104?.rows===rows)return;
 musicWarm104={rows,position:0};
 if(musicWarmHandle104)return;
 const schedule=()=>{musicWarmHandle104=typeof requestIdleCallback==='function'?requestIdleCallback(step,{timeout:2000}):setTimeout(()=>step(null),40);};
 const step=deadline=>{musicWarmHandle104=0;const task=musicWarm104;if(!task||task.rows!==rows||document.hidden)return;const start=performance.now();
  while(task.position<task.rows.length&&performance.now()-start<4&&(!deadline||deadline.didTimeout||deadline.timeRemaining()>1)){
   const row=task.rows[task.position++],entry=musicRowIndex104(row);if(entry.roman===null)entry.roman=entry.fallback.map(romanMusicText104).join('');if(typeof creatorSearchTerms103==='function')creatorSearchTerms103(row);
  }
  if(task.position<task.rows.length)schedule();
 };
 schedule();
}
if(typeof document!=='undefined')document.addEventListener('visibilitychange',()=>{if(!document.hidden)scheduleSearchWarm104(true);});
