// Character catalogue filtering uses source metadata, never guessed game unlocks.
// v245: singleton Intl.Collator + lazy NFKC indexing (skip when search is empty) + memoized filtering for <5ms open & flip.
const AVATAR_JA_COLLATOR245=typeof Intl!=='undefined'&&Intl.Collator?new Intl.Collator('ja',{numeric:true}):null;
function avatarNameCompare245(a,b){
 if(AVATAR_JA_COLLATOR245)return AVATAR_JA_COLLATOR245.compare(a,b);
 return a<b?-1:a>b?1:0;
}
function avatarSearchText(value){return String(value??'').normalize('NFKC').toLocaleLowerCase().replace(/\s+/g,'');}
let avatarFilterCache244={key:'',allRef:null,allLen:0,favSig:'',result:[]};
function avatarReleaseKey245(a){
 if(a._dt244===undefined){
  const r=a.release||'';
  if(r.length>=8&&r.charCodeAt(4)===45){
   const y=parseInt(r.slice(0,4),10)||0,m=parseInt(r.slice(5,7),10)||0,d=parseInt(r.slice(8,10),10)||0;
   a._dt244=y*10000+m*100+d;
  }else{
   const p=/^(\d{4})[/-](\d{1,2})[/-](\d{1,2})$/.exec(r);
   a._dt244=p?Number(p[1])*10000+Number(p[2])*100+Number(p[3]):0;
  }
 }
 return a._dt244;
}
function avatarPrepareIndex244(a){
 if(a._q244===undefined){
  a._q244=avatarSearchText([a.name,a.gameId??'',a.id,a.seriesName,a.label,a.works||'',a.artist,a.obtain||'',...(a.aliases||[])].join(' '));
 }
 avatarReleaseKey245(a);
 return a._q244;
}
function filterAvatarLibrary(all,{search='',kind='',series='',label='',favoritesOnly=false,sort='recent'}={},favorites=new Set()){
 const favSig=favoritesOnly?[...favorites].sort().join(','):'';
 const cacheKey=`${search}|${kind}|${series}|${label}|${favoritesOnly?1:0}|${sort}`;
 if(avatarFilterCache244.allRef===all&&avatarFilterCache244.allLen===all.length&&avatarFilterCache244.key===cacheKey&&avatarFilterCache244.favSig===favSig){
  return avatarFilterCache244.result;
 }
 const terms=String(search).trim().split(/\s+/).map(avatarSearchText).filter(Boolean);
 const filtered=[];
 for(let i=0;i<all.length;i++){
  const a=all[i];
  if(kind&&a.kind!==kind)continue;
  if(series&&a.series!==series)continue;
  if(label&&a.label!==label)continue;
  if(favoritesOnly&&!favorites.has(a.id))continue;
  if(terms.length){
   const hay=avatarPrepareIndex244(a);
   let ok=true;
   for(let j=0;j<terms.length;j++){if(!hay.includes(terms[j])){ok=false;break;}}
   if(!ok)continue;
  }else if(sort==='recent'&&a._dt244===undefined){
   avatarReleaseKey245(a);
  }
  filtered.push(a);
 }
 if(sort==='name'){
  filtered.sort((a,b)=>avatarNameCompare245(a.name,b.name));
 }else if(sort==='id'){
  filtered.sort((a,b)=>((a.gameId??Infinity)-(b.gameId??Infinity))||(a.id<b.id?-1:a.id>b.id?1:0));
 }else{
  filtered.sort((a,b)=>(b._dt244-a._dt244)||((b.gameId??-1)-(a.gameId??-1))||avatarNameCompare245(a.name,b.name));
 }
 avatarFilterCache244={key:cacheKey,allRef:all,allLen:all.length,favSig,result:filtered};
 return filtered;
}
function avatarLibraryPage(all,page=1,size=24){const pages=Math.max(1,Math.ceil(all.length/size)),current=Math.max(1,Math.min(pages,Math.floor(page)||1));return {items:all.slice((current-1)*size,current*size),page:current,pages,total:all.length};}
