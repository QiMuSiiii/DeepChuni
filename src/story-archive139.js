// DeepChuni v139: Complete CHUNITHM Worldviews & Character Stories Archive (11 Worldviews, 657 Official Characters, 223 Multi-Episode Chinese Translations).
(function(){
'use strict';

let storyIndexCache139=null;
let storyIndexTask139=null;
const storyShardCache139=new Map();
const storyShardTasks139=new Map();

const storyState139={
 worldviewId:'metaverse',
 tabMode:'characters', // 'characters' | 'worldview'
 filterMode:'all', // 'all' | 'translated'
 search:'',
 selectedCharKey:'',
 selectedStoryId:'',
 episodeIdx:0,
 rosterOpen:false, // phones: the list of characters under the picked one
 factsOpen:null, // null: open where there is room
 reqSeq:0,
 paintSeq:0
};

function storyAssetRev139(){
 if(typeof CLIENT_ASSET_REVS141==='object'&&CLIENT_ASSET_REVS141?.story)return CLIENT_ASSET_REVS141.story;
 if(typeof window!=='undefined'&&typeof window.buildRev105==='function')return window.buildRev105();
 if(typeof buildRev105==='function')return buildRev105();
 return 'v141';
}

function getSpecialWorldviewId139(idx){
 if(idx?._wvById?.has('other'))return 'other';
 if(idx?._wvById?.has('special'))return 'special';
 const found=(idx?.worldviews||[]).find(w=>/特别收录/.test(String(w?.nameCn||'')));
 return found?.id||idx?.worldviews?.[idx.worldviews.length-1]?.id||'other';
}

function hydrateStoryIndex141(data){
 data._wvById=new Map(data.worldviews.map(w=>[w.id,w]));
 data._specialWvId=getSpecialWorldviewId139(data);
 data._charByKey=new Map(data.characters.map(c=>[c.key,c]));
 data._charByAvatarId=new Map(data.characters.filter(c=>c.avatarId).map(c=>[c.avatarId,c]));
 data._charByGameId=new Map(data.characters.filter(c=>Number.isInteger(c.gameId)).map(c=>[c.gameId,c]));
 data._storyMetaById=new Map((data.stories||[]).map(s=>[s.id,s]));
 data._siteOrigByKey=new Map((data.siteOriginals||[]).map(o=>[o.id,o]));
 data._siteOrigByAvatarId=new Map();
 for(const o of (data.siteOriginals||[])){
  for(const aid of (o.avatarIds||[]))data._siteOrigByAvatarId.set(aid,o);
 }
 return data;
}

async function ensureStoryIndex139(forceFresh=false){
 if(storyIndexCache139&&!forceFresh)return storyIndexCache139;
 if(forceFresh){
  storyIndexCache139=null;
  storyIndexTask139=null;
  storyShardCache139.clear();
 }
 if(!storyIndexTask139){
  const url='/asset/chunithm-story-index?v='+encodeURIComponent(storyAssetRev139());
  const opts=forceFresh?{_fresh:true,cache:'reload'}:{};
  storyIndexTask139=api(url,opts).then(async data=>{
   if(!data||!Array.isArray(data.worldviews)||!Array.isArray(data.characters))throw Error('角色故事索引暂不可用');
   // Auto-heal if a stale pre-v140 cached index somehow surfaced
   if(!forceFresh&&(!Array.isArray(data.siteOriginals)||(data.stories?.length||0)<300)){
    try{
     const fresh=await api(url,{_fresh:true,cache:'reload'});
     if(fresh&&Array.isArray(fresh.worldviews)&&Array.isArray(fresh.characters))data=fresh;
    }catch{}
   }
   storyIndexCache139=hydrateStoryIndex141(data);
   return storyIndexCache139;
  }).finally(()=>{storyIndexTask139=null;});
 }
 return storyIndexTask139;
}

async function ensureStoryShard139(shardId,forceFresh=false){
 if(!shardId)return null;
 if(forceFresh){
  storyShardCache139.delete(shardId);
  storyShardTasks139.delete(shardId);
 }
 if(storyShardCache139.has(shardId))return storyShardCache139.get(shardId);
 if(!storyShardTasks139.has(shardId)){
  const url='/asset/chunithm-stories-'+encodeURIComponent(shardId)+'?v='+encodeURIComponent(storyAssetRev139());
  const opts=forceFresh?{_fresh:true,cache:'reload'}:{};
  const task=api(url,opts).then(data=>{
   storyShardCache139.set(shardId,data);
   return data;
  }).finally(()=>{storyShardTasks139.delete(shardId);});
  storyShardTasks139.set(shardId,task);
 }
 return storyShardTasks139.get(shardId);
}

function normStoryText139(s){
 return String(s||'').normalize('NFKC').replace(/（[^）]*）|\([^)]*\)/g,'').replace(/[\s・•･‧／/【】「」『』〜~☆★♡♥!！?？:：=＝\-_—―'"“”‘’<>《》〚〛]/g,'').toLowerCase();
}

function extractStoryNameParts139(raw){
 const head=String(raw||'').normalize('NFKC').replace(/（[^）]*）|\([^)]*\)/g,'').split(/[／/【]/)[0].trim();
 if(!head)return {fulls:[],tails:[]};
 const segs=head.split(/[＆&]/).map(s=>s.trim()).filter(Boolean);
 const fulls=[];
 const tails=[];
 for(const seg of segs){
  const nf=normStoryText139(seg);
  if(nf.length>=2)fulls.push(nf);
  const spaceParts=seg.split(/[\s\u3000]+/).filter(Boolean);
  if(spaceParts.length>=2){
   const last=spaceParts[spaceParts.length-1];
   const first=spaceParts.slice(0,-1).join('');
   const nLast=normStoryText139(last);
   const looksLikeTitle=first.length>=3||/[の・•神王姫者師士竜龍魔聖冥蒼紅白黒真常熱砂裁暴憎天星月光闇]/.test(first)||/^[\u30a0-\u30ffー]+$/.test(last);
   if(nLast.length>=3&&looksLikeTitle)tails.push(nLast);
  }
  const noIdx=seg.lastIndexOf('の');
  if(noIdx>0&&noIdx<seg.length-1){
   const afterNo=normStoryText139(seg.slice(noIdx+1));
   if(afterNo.length>=3)tails.push(afterNo);
  }
  const dotParts=seg.split(/[・•･]/).filter(Boolean);
  if(dotParts.length>=2){
   const dotPrefix=dotParts.slice(0,-1).join('');
   const lastDot=normStoryText139(dotParts[dotParts.length-1]);
   if(lastDot.length>=3&&/[\u4e00-\u9fff\u3040-\u309f]/.test(dotPrefix))tails.push(lastDot);
  }
  const kataMatch=seg.match(/[\u4e00-\u9fff\u3040-\u309f]+([\u30a0-\u30ffー]{3,})$/);
  if(kataMatch){
   const k=normStoryText139(kataMatch[1]);
   if(k.length>=3)tails.push(k);
  }
 }
 return {fulls:[...new Set(fulls)],tails:[...new Set(tails)]};
}

function getCharNameParts139(c){
 if(c._storyNameParts139)return c._storyNameParts139;
 const cp=extractStoryNameParts139(c.nameJp);
 const cn=normStoryText139(c.nameCn);
 if(cn.length>=2&&!cp.fulls.includes(cn))cp.fulls.push(cn);
 c._storyNameParts139=cp;
 return cp;
}

function findLoreFallbackChar139(rawName,idx,selfKey,selfWv,requireLore){
 if(!rawName||!idx?.characters?.length)return null;
 const {fulls,tails}=extractStoryNameParts139(rawName);
 if(!fulls.length&&!tails.length)return null;
 let best=null,bestScore=-1;
 for(const c of idx.characters){
  if(selfKey&&c.key===selfKey)continue;
  const hasStory=Boolean(c.storyId||c.relatedStoryIds?.[0]);
  const hasQuotes=Boolean(c.quotes?.length);
  if(requireLore&&!hasStory&&!hasQuotes)continue;
  const cp=getCharNameParts139(c);
  let matchTier=0;
  if(fulls.some(f=>cp.fulls.includes(f)))matchTier=4;
  else if(fulls.some(f=>f.length>=3&&cp.tails.includes(f)))matchTier=3;
  else if(tails.some(t=>cp.fulls.includes(t)))matchTier=3;
  else if(tails.some(t=>cp.tails.includes(t)))matchTier=2;
  if(!matchTier)continue;
  const score=(hasStory?300:0)+(hasQuotes?80:0)+matchTier*40+(selfWv&&c.worldviewId===selfWv?25:0);
  if(score>bestScore){bestScore=score;best=c;}
 }
 return best;
}

function resolveCharacterLoreSync139(target,idx=storyIndexCache139){
 if(!idx||!target)return null;
 // Check DeepChuni fictional site-original characters FIRST so they are never conflated with CHUNITHM official lore
 const checkSiteOrig=(keyOrAv,nameStr)=>{
  if(keyOrAv){
   if(idx._siteOrigByKey?.has(keyOrAv))return idx._siteOrigByKey.get(keyOrAv);
   if(idx._siteOrigByAvatarId?.has(keyOrAv))return idx._siteOrigByAvatarId.get(keyOrAv);
   const mapped=idx.avatarMap?.[keyOrAv];
   if(mapped?.isSiteOriginal&&idx._siteOrigByKey?.has(mapped.siteOriginalKey))return idx._siteOrigByKey.get(mapped.siteOriginalKey);
  }
  if(nameStr){
   const n=normStoryText139(nameStr);
   for(const o of (idx.siteOriginals||[])){
    if(normStoryText139(o.titleCn)===n||(o.nameEn&&normStoryText139(o.nameEn)===n))return o;
   }
  }
  return null;
 };
 const matchedOrig=typeof target==='string'
  ?checkSiteOrig(target,target)
  :checkSiteOrig(target.siteOriginalKey||target.key||target.avatarId||target.themeId||'',target.name||'');
 if(matchedOrig){
  const specialWvId=idx._specialWvId||getSpecialWorldviewId139(idx);
  return {
   isSiteOriginal:true,
   siteOriginal:matchedOrig,
   worldview:idx._wvById?.get(specialWvId)||null,
   character:null,
   storyMeta:matchedOrig.storyMeta||null,
   segaAvatarUrl:matchedOrig.avatarIds?.[0]?(typeof themeURL==='function'?themeURL(matchedOrig.avatarIds[0]):('/theme/'+encodeURIComponent(matchedOrig.avatarIds[0]))):null
  };
 }
 let char=null;
 let directStoryMeta=null;
 if(typeof target==='string'){
  if(idx._storyMetaById.has(target)){
   directStoryMeta=idx._storyMetaById.get(target);
   const ok=directStoryMeta.officialKeys?.[0];
   if(ok&&idx._charByKey.has(ok))char=idx._charByKey.get(ok);
  }
  if(!char&&idx._charByKey.has(target))char=idx._charByKey.get(target);
  if(!char&&idx._charByAvatarId.has(target))char=idx._charByAvatarId.get(target);
  if(!char&&idx.avatarMap?.[target]?.key)char=idx._charByKey.get(idx.avatarMap[target].key)||null;
  if(!char&&/^(?:character|mascot)-(\d+)$/.test(target)){
   const gid=Number(target.split('-')[1]);
   char=idx._charByGameId.get(gid)||idx._charByGameId.get(Math.floor(gid/10)*10)||null;
  }
  if(!char&&!/^(?:character|mascot|sega)-/.test(target)){
   char=findLoreFallbackChar139(target,idx,null,null,false);
  }
 }else if(typeof target==='object'){
  if(target.storyId&&idx._storyMetaById.has(target.storyId))directStoryMeta=idx._storyMetaById.get(target.storyId);
  if(target.key&&idx._charByKey.has(target.key))char=idx._charByKey.get(target.key);
  const avId=target.avatarId||target.themeId||(Number.isInteger(target.id)?(target.id===0?'mascot-0':`character-${target.id}`):'');
  if(!char&&avId&&idx._charByAvatarId.has(avId))char=idx._charByAvatarId.get(avId);
  if(!char&&avId&&idx.avatarMap?.[avId]?.key)char=idx._charByKey.get(idx.avatarMap[avId].key)||null;
  const gid=Number.isInteger(target.gameId)?target.gameId:(Number.isInteger(target.id)?target.id:null);
  if(!char&&gid!=null){
   char=idx._charByGameId.get(gid)||null;
   if(!char){
    const baseGid=Math.floor(gid/10)*10;
    const cand=idx._charByGameId.get(baseGid);
    const tName=normStoryText139(String(target.name||'').split(/[／/【]/)[0]);
    const cName=cand?normStoryText139(String(cand.nameJp||'').split(/[／/【]/)[0]):'';
    if(cand&&(!tName||!cName||tName.includes(cName)||cName.includes(tName)))char=cand;
   }
  }
  if(!char&&target.name){
   const fullTarget=normStoryText139(String(target.name));
   if(fullTarget.length>=2){
    char=idx.characters.find(c=>normStoryText139(c.nameJp)===fullTarget||normStoryText139(c.nameCn)===fullTarget)||null;
   }
   if(!char){
    const baseTarget=normStoryText139(String(target.name).split(/[／/【]/)[0]);
    if(baseTarget.length>=2){
     char=idx.characters.find(c=>normStoryText139(c.nameJp)===baseTarget||normStoryText139(c.nameCn)===baseTarget||normStoryText139(String(c.nameJp||'').split(/[／/【]/)[0])===baseTarget)||null;
    }
   }
   if(!char){
    char=findLoreFallbackChar139(target.name,idx,null,null,false);
   }
  }
 }
 if(!char&&!directStoryMeta)return null;
 let storyId=directStoryMeta?.id||char?.storyId||char?.relatedStoryIds?.[0]||null;
 let outChar=char;
 if(char&&(!storyId||!(char.quotes?.length))){
  const rawName=char.nameJp||char.nameCn||(typeof target==='object'?target.name:'');
  const fb=findLoreFallbackChar139(rawName,idx,char.key,char.worldviewId,true);
  if(fb){
   const fbStoryId=fb.storyId||fb.relatedStoryIds?.[0]||null;
   const needStory=!storyId&&Boolean(fbStoryId);
   const needQuotes=!(char.quotes?.length)&&Boolean(fb.quotes?.length);
   if(needStory||needQuotes){
    if(needStory)storyId=fbStoryId;
    outChar={
     ...char,
     storyId:char.storyId||storyId||null,
     quotes:char.quotes?.length?char.quotes:(fb.quotes||[]),
     relatedStoryIds:[...new Set([...(char.relatedStoryIds||[]),...(storyId?[storyId]:[]),...(fb.relatedStoryIds||[])])]
    };
   }
  }
 }
 const wvId=directStoryMeta?.worldviewId||outChar?.worldviewId||'metaverse';
 const worldview=idx._wvById.get(wvId)||idx.worldviews[0];
 const storyMeta=storyId?idx._storyMetaById.get(storyId)||null:null;
 return {
  worldview,
  character:outChar,
  storyMeta,
  segaAvatarUrl:outChar?.avatarId?(typeof themeURL==='function'?themeURL(outChar.avatarId):('/theme/'+encodeURIComponent(outChar.avatarId))):null
 };
}

function renderStoryInline139(text){
 const safe=esc(String(text||''));
 return safe.replace(/\[\[rt:([^\]]+)\]\]/g,(_,rt)=>`<rp>（</rp><rt>${rt}</rt><rp>）</rp>`).replace(/([\u4e00-\u9fff\u3040-\u30ffA-Za-z0-9·•]{1,10})(<rp>（<\/rp><rt>[^<]+<\/rt><rp>）<\/rp>)/g,'<ruby>$1$2</ruby>');
}

function renderStoryParagraphs139(body){
 if(!body)return '<p class="story-empty-note139">该章节暂无正文记录。</p>';
 return String(body).split('\n').map(line=>{
  const t=line.trim();
  if(!t)return '<div class="story-para-gap139" aria-hidden="true"></div>';
  if(t==='---')return '<hr class="story-scene-break139">';
  const isDialogue=/^[「『“"]/.test(t);
  return `<p class="story-para139${isDialogue?' is-dialogue':''}">${renderStoryInline139(t)}</p>`;
 }).join('');
}

async function openStoryArchive139(initialTarget=null){
 let dlg=$('#storyArchiveDialog139');
 if(!dlg){
  dlg=document.createElement('dialog');
  dlg.id='storyArchiveDialog139';
  dlg.className='insight-dialog v105-dialog story-archive-dialog139';
  document.body.append(dlg);
 }
 if(!dlg.querySelector('.story-shell139')){
  dlg.setAttribute('aria-labelledby','storyArchiveTitle139');
  dlg.innerHTML=`
   <form method="dialog" class="dialoghead story-dialoghead139">
    <div class="story-dialog-titlewrap139">
     <h2 id="storyArchiveTitle139">角色故事</h2>
    </div>
    <button class="textbtn close" value="close">关闭</button>
   </form>
   <div class="story-shell139" id="storyShellBody139">
    <p class="note">正在载入世界观与角色故事索引…</p>
   </div>
  `;
 }
 if(typeof DialogStack!=='undefined')DialogStack.open(dlg);else if(!dlg.open)dlg.showModal();
 const seq=++storyState139.reqSeq;
 storyState139.rosterOpen=false;
 try{
  const idx=await ensureStoryIndex139();
  if(seq!==storyState139.reqSeq||!dlg.open)return;
  if(initialTarget){
   const specialWvId=idx._specialWvId||getSpecialWorldviewId139(idx);
   const rawWvOnly=typeof initialTarget==='object'?initialTarget.worldviewOnly:'';
   const resolvedWvOnly=rawWvOnly==='special'&&!idx._wvById.has('special')?specialWvId:rawWvOnly;
   if(resolvedWvOnly&&idx._wvById.has(resolvedWvOnly)){
    storyState139.worldviewId=resolvedWvOnly;
    storyState139.tabMode='worldview';
   }else{
    const resolved=resolveCharacterLoreSync139(initialTarget,idx);
    if(resolved){
     if(resolved.isSiteOriginal&&resolved.siteOriginal){
      storyState139.worldviewId=resolved.worldview?.id||specialWvId;
      storyState139.search='';
      storyState139.filterMode='all';
      storyState139.selectedCharKey=resolved.siteOriginal.id;
      storyState139.selectedStoryId=resolved.siteOriginal.storyMeta?.id||resolved.siteOriginal.id;
      storyState139.tabMode='characters';
      storyState139.episodeIdx=0;
     }else{
      storyState139.worldviewId=resolved.worldview.id;
      storyState139.search='';
      storyState139.filterMode='all';
      if(resolved.character){
       storyState139.selectedCharKey=resolved.character.key;
       storyState139.selectedStoryId=resolved.storyMeta?.id||resolved.character.storyId||'';
       storyState139.tabMode='characters';
       storyState139.episodeIdx=0;
      }else if(resolved.storyMeta){
       storyState139.selectedStoryId=resolved.storyMeta.id;
       storyState139.tabMode='characters';
       storyState139.episodeIdx=0;
      }
     }
    }
   }
  }
  await paintStoryArchive139(dlg,idx);
 }catch(err){
  const body=$('#storyShellBody139');
  if(body)body.innerHTML=`<div class="empty"><b>${esc(err?.message||'角色故事索引加载失败')}</b><button type="button" class="btn small gold" id="retryStoryIdx139">重试</button></div>`;
  const retry=$('#retryStoryIdx139');
  if(retry)retry.onclick=()=>openStoryArchive139(initialTarget);
 }
}

async function paintStoryArchive139(dlg,idx){
 const body=$('#storyShellBody139');
 if(!body||!idx)return;
 if(storyState139.tabMode!=='worldview')storyState139.tabMode='characters';
 const siteOrigList=idx.siteOriginals||[];
 const specialWvId=idx._specialWvId||getSpecialWorldviewId139(idx);
 const specialWv=idx._wvById.get(specialWvId)||null;
 const siteOrigStoryCount=siteOrigList.filter(o=>Boolean(o.storyMeta?.id)).length;
 const wv=idx._wvById.get(storyState139.worldviewId)||idx.worldviews[0];
 storyState139.worldviewId=wv.id;

 const q=storyState139.search.trim().normalize('NFKC').toLowerCase();
 const visibleSiteOrigs=(q?siteOrigList:(wv.id===specialWvId?siteOrigList:[])).filter(o=>{
  if(storyState139.filterMode==='translated'&&!o.storyMeta?.id)return false;
  if(q){
   const blob=[o.titleCn,o.nameEn,o.chapter,o.author,o.originBadge,'特别收录','站点原创'].join(' ').normalize('NFKC').toLowerCase();
   if(!blob.includes(q))return false;
  }
  return true;
 });

 const pool=(q?idx.characters:idx.characters.filter(c=>c.worldviewId===wv.id)).filter(c=>{
  if(storyState139.filterMode==='translated'&&!c.storyId)return false;
  if(q){
   const blob=[c.nameCn,c.nameJp,c.song,c.chapter,c.artist,c.label,c.ctgName,c.gameId!=null?'#'+c.gameId:''].join(' ').normalize('NFKC').toLowerCase();
   if(!blob.includes(q))return false;
  }
  return true;
 });
 const totalRosterCount=pool.length+visibleSiteOrigs.length;

 // Also include special standalone penguin chronicles when viewing 'penguin'
 const specialStories=wv.id==='penguin'&&!q
  ?(idx.stories||[]).filter(s=>s.worldviewId==='penguin')
  :[];

 const selectedInSiteOrigs=visibleSiteOrigs.some(o=>o.id===storyState139.selectedCharKey);
 const selectedInPool=pool.some(c=>c.key===storyState139.selectedCharKey);
 if(!selectedInSiteOrigs&&!selectedInPool){
  const withStory=pool.find(c=>c.storyId)||null;
  const hasValidOfficialSelection=idx._charByKey.has(storyState139.selectedCharKey);
  if(withStory&&(!q||!hasValidOfficialSelection)){
   storyState139.selectedCharKey=withStory.key;
   storyState139.selectedStoryId=withStory.storyId||'';
   storyState139.episodeIdx=0;
  }else if(visibleSiteOrigs.length&&(!q||!pool.length||!hasValidOfficialSelection)){
   storyState139.selectedCharKey=visibleSiteOrigs[0].id;
   storyState139.selectedStoryId=visibleSiteOrigs[0].storyMeta?.id||visibleSiteOrigs[0].id;
   storyState139.episodeIdx=0;
  }else if(pool.length&&(!q||!hasValidOfficialSelection)){
   storyState139.selectedCharKey=pool[0].key;
   storyState139.selectedStoryId=pool[0].storyId||'';
   storyState139.episodeIdx=0;
  }
 }

 const activeSiteOrig=storyState139.tabMode==='characters'
  ?(idx._siteOrigByKey?.get(storyState139.selectedCharKey)||(!pool.length?visibleSiteOrigs[0]||null:null))
  :null;
 const activeChar=(storyState139.tabMode==='characters'&&!activeSiteOrig)
  ?(idx._charByKey.get(storyState139.selectedCharKey)||pool[0]||null)
  :null;
 const activeFallbackLore=activeChar&&(!activeChar.storyId||!(activeChar.quotes?.length))?resolveCharacterLoreSync139(activeChar,idx):null;
 if(activeChar&&(!storyState139.selectedStoryId||!idx._storyMetaById.has(storyState139.selectedStoryId))){
  const autoStoryId=activeChar.storyId||activeChar.relatedStoryIds?.[0]||activeFallbackLore?.storyMeta?.id||'';
  storyState139.selectedStoryId=autoStoryId;
 }
 const activeStoryMeta=activeSiteOrig
  ?(activeSiteOrig.storyMeta||null)
  :(storyState139.selectedStoryId?idx._storyMetaById.get(storyState139.selectedStoryId)||null:null);

 const paintSeq=++storyState139.paintSeq;
 let fullStory=null;
 let shardError='';
 if(storyState139.tabMode==='characters'&&activeStoryMeta?.shard){
  try{
   let shardData=await ensureStoryShard139(activeStoryMeta.shard,false);
   fullStory=shardData?.stories?.[activeStoryMeta.id]||null;
   if(!fullStory){
    shardData=await ensureStoryShard139(activeStoryMeta.shard,true);
    fullStory=shardData?.stories?.[activeStoryMeta.id]||null;
    if(!fullStory)shardError='没找到这个角色的章节，点下面的按钮再试一次';
   }
  }catch(err){
   shardError=err?.message||'故事章节加载失败，请重试';
  }
 }
 if(paintSeq!==storyState139.paintSeq||!dlg.open)return;

 const wvTabsHTML=idx.worldviews.map(item=>{
  const on=!q&&item.id===wv.id;
  const extraStories=item.id===specialWvId?siteOrigStoryCount:0;
  const extraChars=item.id===specialWvId?siteOrigList.length:0;
  const totalStories=(item.storyCount||0)+extraStories;
  const totalChars=(item.characterCount||0)+extraChars;
  return `<button type="button" class="story-wv-tab139${on?' is-active':''}" data-story-wv="${esc(item.id)}" aria-pressed="${on}">
   <span>${esc(item.nameCn.split('·')[0].split('（')[0].trim())}</span>
   <small>${totalStories?`${totalStories} 篇`:`${totalChars} 名`}</small>
  </button>`;
 }).join('');

 const siteOrigRosterHTML=visibleSiteOrigs.map(so=>{
  const on=storyState139.tabMode==='characters'&&activeSiteOrig?.id===so.id;
  const aid=so.avatarIds?.[0]||'avatar-blue-whale-reference';
  const thumbSrc=typeof themeHeadURL==='function'?themeHeadURL(aid):('/theme/'+encodeURIComponent(aid)+'?head=1');
  return `<button type="button" class="story-roster-item139${on?' is-active':''} has-story" data-story-site-orig="${esc(so.id)}">
   <img class="story-roster-thumb139" src="${esc(thumbSrc)}" alt="" width="40" height="40" loading="lazy" decoding="async">
   <span class="story-roster-meta139">
    <b>${esc(so.titleCn)}</b>
    <small>${esc(so.author||'DeepChuni')} 原创${so.nameEn?' · '+esc(so.nameEn):''}</small>
   </span>
   <em class="story-ep-badge139">${so.storyMeta?.epCount||6} 章</em>
  </button>`;
 }).join('');

 const rosterHTML=siteOrigRosterHTML+pool.map(c=>{
  const on=storyState139.tabMode==='characters'&&activeChar?.key===c.key;
  const displayTitle=c.nameCn||c.nameJp;
  const subTitle=c.nameCn&&c.nameJp!==c.nameCn?c.nameJp:(c.song||c.chapter||'');
  const thumbSrc=c.avatarId?(typeof themeHeadURL==='function'?themeHeadURL(c.avatarId):('/theme/'+encodeURIComponent(c.avatarId)+'?head=1')):'/theme/mascot-0';
  return `<button type="button" class="story-roster-item139${on?' is-active':''}${c.storyId?' has-story':''}" data-story-char="${esc(c.key)}">
   <img class="story-roster-thumb139" src="${esc(thumbSrc)}" alt="" width="40" height="40" loading="lazy" decoding="async">
   <span class="story-roster-meta139">
    <b>${esc(displayTitle)}</b>
    <small>${esc(subTitle)}</small>
   </span>
   ${c.storyId?`<em class="story-ep-badge139">${c.epCount||1} 话</em>`:'<em class="story-ep-badge139 is-dossier">立绘档案</em>'}
  </button>`;
 }).join('');

 const factsOpen=storyState139.factsOpen??matchMedia('(min-width:861px)').matches;
 const factsHTML=(items,note,avatarId)=>`<div class="story-facts-row">${items.length?`<details class="story-facts"${factsOpen?' open':''}><summary>资料</summary><div class="story-profile-grid139">${items.map(([k,v])=>`<div class="story-profile-cell139"><small>${esc(k)}</small><b>${esc(v)}</b></div>`).join('')}</div>${note?`<p class="story-dossier-note139">${esc(note)}</p>`:''}</details>`:''}${avatarId?`<button type="button" class="btn small" data-select-mychara-from-story="${esc(avatarId)}">设为我的角色</button>`:''}</div>`;
 let detailPaneHTML='';
 if(storyState139.tabMode==='worldview'||(!activeSiteOrig&&!activeChar)){
  const wvExtraChars=wv.id===specialWvId?siteOrigList.length:0;
  const wvExtraStories=wv.id===specialWvId?siteOrigStoryCount:0;
  detailPaneHTML=`
   <div class="story-worldview-pane139">
    <div class="story-wv-hero139">
     <div class="story-wv-hero-meta139">
      <span class="story-wv-tag139">${esc(wv.nameJp)} · ${wv.characterCount+wvExtraChars} 名角色 · ${(wv.storyCount||0)+wvExtraStories} 篇故事</span>
      <h3>${esc(wv.nameCn)}</h3>
      <p class="story-wv-summary139">${esc(wv.summary)}</p>
      ${wv.musicStyle?`<p class="story-wv-music139"><b>曲风：</b>${esc(wv.musicStyle)}</p>`:''}
     </div>
    </div>
    ${wv.chapters?.length?`<div class="story-sec139"><h4>章节</h4><div class="story-chip-Cloud139">${wv.chapters.map(ch=>`<span class="story-chapter-chip139">${esc(ch)}</span>`).join('')}</div></div>`:''}
    ${wv.timeline?.length?`<div class="story-sec139"><h4>年表</h4><div class="story-timeline139">${wv.timeline.map(([era,phase,desc])=>`<article class="story-era-card139"><div class="story-era-head139"><b>${esc(era)}</b><span>${esc(phase)}</span></div><p>${esc(desc)}</p></article>`).join('')}</div></div>`:''}
    ${wv.glossary?.length?`<div class="story-sec139"><h4>名词</h4><div class="story-glossary-grid139">${wv.glossary.map(([term,desc])=>`<article class="story-glossary-card139"><b>${esc(term)}</b><p>${esc(desc)}</p></article>`).join('')}</div></div>`:''}
    ${specialStories.length?`<div class="story-sec139"><h4>特别篇</h4><div class="story-related-row139">${specialStories.map(sp=>`<button type="button" class="btn small gold" data-open-special-story="${esc(sp.id)}">${esc(sp.titleCn)}（${sp.epCount} 节）</button>`).join('')}</div></div>`:''}
    ${wv.id===specialWvId&&siteOrigList.length?`<div class="story-sec139"><h4>DeepChuni 原创</h4><div class="story-related-row139">${siteOrigList.map(so=>`<button type="button" class="btn small gold" data-story-site-orig="${esc(so.id)}">${esc(so.titleCn)}（${so.storyMeta?.epCount||6} 章 · ${esc(so.author||'DeepChuni')} 原创）</button>`).join('')}</div></div>`:''}
   </div>
  `;
 }else if(activeSiteOrig){
  const aid=activeSiteOrig.avatarIds?.[0]||'avatar-blue-whale-reference';
  const fullArtSrc=typeof themeURL==='function'?themeURL(aid):('/theme/'+encodeURIComponent(aid));
  const episodes=fullStory?.episodes||[];
  const epIdx=Math.max(0,Math.min(Math.max(0,episodes.length-1),storyState139.episodeIdx));
  storyState139.episodeIdx=epIdx;
  const activeEp=episodes[epIdx]||null;
  const profileItems=(fullStory?.profile||activeSiteOrig.profile||[]).filter(([k])=>k!=='名称');
  detailPaneHTML=`
   <div class="story-reader-pane139">
    <div class="story-chara-showcase139">
     <div class="story-chara-artbox139">
      <img class="story-chara-fullart139" src="${esc(fullArtSrc)}" alt="${esc(activeSiteOrig.titleCn)}" decoding="async">
     </div>
     <div class="story-chara-dossier139">
      <div class="story-chara-crumbs139">
       <button type="button" class="story-crumb-wv139" data-jump-wv-info="${esc(specialWvId)}">${esc(specialWv?.nameCn||'特别收录与联动角色')}</button>
       <span class="story-crumb-chap139">${esc(activeSiteOrig.originBadge||'DeepChuni 站点原创虚构角色（非 CHUNITHM 官方角色）')}</span>
      </div>
      <h3 class="story-chara-title139">${esc(activeSiteOrig.titleCn)}</h3>
      ${activeSiteOrig.nameEn?`<p class="story-chara-jp139">${esc(activeSiteOrig.nameEn)} · ${esc(activeSiteOrig.chapter||'DeepChuni 原创外传')} · 作者：${esc(activeSiteOrig.author||'DeepChuni')}</p>`:''}
      ${activeSiteOrig.quotes?.length?`<blockquote class="story-chara-quote139">「${esc(activeSiteOrig.quotes[0])}」</blockquote>`:''}
      ${factsHTML(profileItems,'',aid)}
     </div>
    </div>
    ${episodes.length?`
     <div class="story-episodes-box139">
      <div class="story-ep-tabs139" role="tablist" aria-label="故事章节">
       ${episodes.map((ep,i)=>`<button type="button" class="story-ep-tab139${i===epIdx?' is-active':''}" data-story-ep="${i}" role="tab" aria-selected="${i===epIdx}">${esc(ep.title)}</button>`).join('')}
      </div>
      ${activeEp?`
       <article class="story-ep-article139">
        <div class="story-ep-header139">
         <h4>${esc(activeEp.title)}</h4>
         <small class="story-translator139">作者：${esc(fullStory?.author||activeSiteOrig.author||'DeepChuni')}</small>
        </div>
        ${activeEp.quote?`<blockquote class="story-ep-leadquote139">${renderStoryInline139(activeEp.quote.replace(/^[「『]|[」』]$/g,''))}</blockquote>`:''}
        <div class="story-ep-body139">${renderStoryParagraphs139(activeEp.body)}</div>
        ${episodes.length>1?`<div class="story-ep-pager139">
         <button type="button" class="btn small" data-story-ep="${epIdx-1}" ${epIdx<=0?'disabled':''}>上一章</button>
         <span>${epIdx+1} / ${episodes.length}</span>
         <button type="button" class="btn small gold" data-story-ep="${epIdx+1}" ${epIdx>=episodes.length-1?'disabled':''}>下一章</button>
        </div>`:''}
       </article>
      `:''}
     </div>
    `:(activeStoryMeta?`
     <div class="story-no-ep139 is-error141">
      <p>${esc(shardError||'故事没加载出来，点下面的按钮再试一次。')}</p>
      <button type="button" class="btn small gold" data-retry-story-shard="${esc(activeStoryMeta.shard||'')}">重新加载故事</button>
     </div>
    `:'')}
   </div>
  `;
 }else{
  const fullArtSrc=activeChar.avatarId?(typeof themeURL==='function'?themeURL(activeChar.avatarId):('/theme/'+encodeURIComponent(activeChar.avatarId))):'/theme/mascot-0';
  const activeQuotes=activeChar.quotes?.length?activeChar.quotes:(activeFallbackLore?.character?.quotes||[]);
  const relatedIds=[...new Set([...(activeChar.relatedStoryIds||[]),...(activeFallbackLore?.character?.relatedStoryIds||[]),...(activeFallbackLore?.storyMeta?.id?[activeFallbackLore.storyMeta.id]:[]),...(wv.id==='penguin'?specialStories.map(s=>s.id):[])])];
  const relatedStories=relatedIds.map(id=>idx._storyMetaById.get(id)).filter(Boolean);
  const episodes=fullStory?.episodes||[];
  const epIdx=Math.max(0,Math.min(Math.max(0,episodes.length-1),storyState139.episodeIdx));
  storyState139.episodeIdx=epIdx;
  const activeEp=episodes[epIdx]||null;
  const profileItems=[
   ...(activeChar.song?[['关联乐曲',activeChar.song]]:[]),
   ...(activeChar.ctgName?[['登场版本 / 分类',activeChar.ctgName]]:[]),
   ...(activeChar.artist?[['担当画师',activeChar.artist]]:[]),
   ...(activeChar.release?[['实装日期',activeChar.release]]:[]),
   ...(activeChar.mapName?[['解禁地图',activeChar.mapName]]:[]),
   ...((fullStory?.profile||[]).filter(([k])=>!['名称','对应曲','对应乐曲','乐曲','对应歌曲','对应曲目'].includes(k)).slice(0,5))
  ];
  const charWv=idx._wvById.get(activeChar.worldviewId)||wv;
  detailPaneHTML=`
   <div class="story-reader-pane139">
    <div class="story-chara-showcase139">
     <div class="story-chara-artbox139">
      <img class="story-chara-fullart139" src="${esc(fullArtSrc)}" alt="${esc(activeChar.nameCn||activeChar.nameJp)}" decoding="async">
     </div>
     <div class="story-chara-dossier139">
      <div class="story-chara-crumbs139">
       <button type="button" class="story-crumb-wv139" data-jump-wv-info="${esc(charWv.id)}">${esc(charWv.nameCn)}</button>
       <span class="story-crumb-chap139">${esc(fullStory?.chapter||activeChar.chapter||activeChar.label||'')}</span>
      </div>
      <h3 class="story-chara-title139">${esc(activeChar.nameCn||activeChar.nameJp||fullStory?.titleCn||'')}</h3>
      ${(activeChar.nameCn&&activeChar.nameJp&&activeChar.nameCn!==activeChar.nameJp)?`<p class="story-chara-jp139">${esc(activeChar.nameJp)}</p>`:''}
      ${activeQuotes.length?`<blockquote class="story-chara-quote139">「${esc(activeQuotes.join(' '))}」</blockquote>`:''}
      ${factsHTML(profileItems,fullStory?.note,activeChar.avatarId)}
     </div>
    </div>
    ${relatedStories.length>1?`
     <div class="story-related-bar139" role="tablist" aria-label="关联形态与篇章">
      <span class="story-related-lbl139">关联篇章</span>
      ${relatedStories.map(rs=>`<button type="button" class="story-related-pill139${rs.id===activeStoryMeta?.id?' is-active':''}" data-story-pick-id="${esc(rs.id)}">${esc(rs.titleCn)} <small>${rs.epCount} 话</small></button>`).join('')}
     </div>
    `:''}
    ${episodes.length?`
     <div class="story-episodes-box139">
      <div class="story-ep-tabs139" role="tablist" aria-label="故事章节">
       ${episodes.map((ep,i)=>`<button type="button" class="story-ep-tab139${i===epIdx?' is-active':''}" data-story-ep="${i}" role="tab" aria-selected="${i===epIdx}">${esc(ep.title)}</button>`).join('')}
      </div>
      ${activeEp?`
       <article class="story-ep-article139">
        <div class="story-ep-header139">
         <h4>${esc(activeEp.title)}</h4>
         ${fullStory?.author?`<small class="story-translator139">作者：${esc(fullStory.author)}</small>`:(fullStory?.translator?`<small class="story-translator139">译文整理：${esc(fullStory.translator)}</small>`:'')}
        </div>
        ${activeEp.quote?`<blockquote class="story-ep-leadquote139">${renderStoryInline139(activeEp.quote)}</blockquote>`:''}
        <div class="story-ep-body139">${renderStoryParagraphs139(activeEp.body)}</div>
        ${episodes.length>1?`<div class="story-ep-pager139">
         <button type="button" class="btn small" data-story-ep="${epIdx-1}" ${epIdx<=0?'disabled':''}>上一话</button>
         <span>${epIdx+1} / ${episodes.length}</span>
         <button type="button" class="btn small gold" data-story-ep="${epIdx+1}" ${epIdx>=episodes.length-1?'disabled':''}>下一话</button>
        </div>`:''}
       </article>
      `:''}
     </div>
    `:(activeStoryMeta?`
     <div class="story-no-ep139 is-error141">
      <p>${esc(shardError||'章节没加载出来，点下面的按钮再试一次。')}</p>
      <button type="button" class="btn small gold" data-retry-story-shard="${esc(activeStoryMeta.shard||'')}">重新加载章节</button>
     </div>
    `:`
     <div class="story-no-ep139">
      <p>这个角色只有立绘和台词，还没有收录故事。</p>
     </div>
    `)}
   </div>
  `;
 }

 const rows=['.story-wv-rail139','.story-roster-list139','.story-ep-tabs139'];
 const kept=rows.map(sel=>{const row=body.querySelector(sel);return row?[row.scrollLeft,row.scrollTop]:null;});
 body.innerHTML=`
  <div class="story-wv-rail139" role="tablist" aria-label="CHUNITHM 世界观选择">${wvTabsHTML}</div>
  <div class="story-toolbar139">
   <div class="story-mode-switch139" role="group" aria-label="视图模式">
    <button type="button" class="btn small ${storyState139.tabMode==='worldview'?'gold':''}" data-story-mode="worldview">世界观</button>
    <button type="button" class="btn small ${storyState139.tabMode==='characters'?'gold':''}" data-story-mode="characters">角色 ${totalRosterCount}</button>
   </div>
   <div class="story-filter-controls139">
    <input type="search" id="storySearchInput139" value="${esc(storyState139.search)}" placeholder="搜索角色、曲名、画师" aria-label="搜索角色故事" autocomplete="off">
    <select id="storyFilterSel139" aria-label="剧情筛选">
     <option value="all" ${storyState139.filterMode==='all'?'selected':''}>全部角色</option>
     <option value="translated" ${storyState139.filterMode==='translated'?'selected':''}>只看有故事的</option>
    </select>
   </div>
  </div>
  <div class="story-main-grid139">
   <aside class="story-roster-rail139${storyState139.rosterOpen?' is-open':''}" aria-label="角色列表"${storyState139.tabMode==='worldview'?' data-aside':''}>
    <button type="button" class="story-roster-pick" id="storyRosterPick" aria-expanded="${storyState139.rosterOpen}"><b>${esc(activeSiteOrig?.titleCn||activeChar?.nameCn||activeChar?.nameJp||'选择角色')}</b><span>${storyState139.rosterOpen?'收起':'换角色'}</span></button>
    <button type="button" class="story-wv-overview-btn139${storyState139.tabMode==='worldview'?' is-active':''}" data-story-mode="worldview">
     <span>世界观总览 · ${esc(wv.nameCn.split('·')[0].trim())}</span>
     <small>背景 · 年表 · 用语</small>
    </button>
    <div class="story-roster-list139">${rosterHTML||'<p class="story-empty-roster139">没有匹配的角色</p>'}</div>
   </aside>
   <section class="story-content-col139" id="storyContentCol139">${detailPaneHTML}</section>
  </div>
 `;

 // The rows are redrawn: put them back where they were, then bring the picked entry into view.
 rows.forEach((sel,i)=>{
  const row=body.querySelector(sel),on=row?.querySelector('.is-active');if(!row)return;
  if(kept[i])[row.scrollLeft,row.scrollTop]=kept[i];
  if(!on)return;
  const r=row.getBoundingClientRect(),o=on.getBoundingClientRect();
  if(o.left<r.left||o.right>r.right)row.scrollLeft+=o.left-r.left-(r.width-o.width)/2;
  if(o.top<r.top||o.bottom>r.bottom)row.scrollTop+=o.top-r.top-(r.height-o.height)/2;
 });

 if(typeof window.alignFullBodyCharacter140==='function'){
  body.querySelectorAll('.story-chara-fullart139').forEach(img=>window.alignFullBodyCharacter140(img));
 }

 body.querySelectorAll('[data-story-wv]').forEach(btn=>{
  btn.onclick=()=>{
   storyState139.worldviewId=btn.dataset.storyWv;
   storyState139.rosterOpen=true;
   storyState139.search='';
   storyState139.selectedCharKey='';
   storyState139.selectedStoryId='';
   storyState139.episodeIdx=0;
   paintStoryArchive139(dlg,idx);
  };
 });
 body.querySelectorAll('[data-story-site-orig]').forEach(btn=>{
  btn.onclick=()=>{
   const so=idx._siteOrigByKey?.get(btn.dataset.storySiteOrig);
   if(!so)return;
   storyState139.worldviewId=specialWvId;
   storyState139.rosterOpen=false;
   storyState139.tabMode='characters';
   storyState139.selectedCharKey=so.id;
   storyState139.selectedStoryId=so.storyMeta?.id||so.id;
   storyState139.episodeIdx=0;
   paintStoryArchive139(dlg,idx);
  };
 });
 body.querySelectorAll('[data-story-mode]').forEach(btn=>{
  btn.onclick=()=>{
   storyState139.tabMode=btn.dataset.storyMode==='worldview'?'worldview':'characters';
   paintStoryArchive139(dlg,idx);
  };
 });
 body.querySelectorAll('[data-jump-wv-info]').forEach(btn=>{
  btn.onclick=()=>{
   storyState139.worldviewId=btn.dataset.jumpWvInfo;
   storyState139.tabMode='worldview';
   paintStoryArchive139(dlg,idx);
  };
 });
 body.querySelectorAll('[data-story-char]').forEach(btn=>{
  btn.onclick=()=>{
   const ch=idx._charByKey.get(btn.dataset.storyChar);
   if(!ch)return;
   const resolvedCh=!ch.storyId?resolveCharacterLoreSync139(ch,idx):null;
   storyState139.rosterOpen=false;
   storyState139.selectedCharKey=ch.key;
   storyState139.selectedStoryId=ch.storyId||ch.relatedStoryIds?.[0]||resolvedCh?.storyMeta?.id||'';
   storyState139.episodeIdx=0;
   storyState139.tabMode='characters';
   paintStoryArchive139(dlg,idx);
  };
 });
 body.querySelectorAll('[data-story-pick-id]').forEach(btn=>{
  btn.onclick=()=>{
   storyState139.selectedStoryId=btn.dataset.storyPickId;
   storyState139.episodeIdx=0;
   storyState139.tabMode='characters';
   paintStoryArchive139(dlg,idx);
  };
 });
 body.querySelectorAll('[data-open-special-story]').forEach(btn=>{
  btn.onclick=()=>{
   const sid=btn.dataset.openSpecialStory;
   const sm=idx._storyMetaById.get(sid);
   if(sm?.officialKeys?.[0])storyState139.selectedCharKey=sm.officialKeys[0];
   storyState139.selectedStoryId=sid;
   storyState139.episodeIdx=0;
   storyState139.tabMode='characters';
   storyState139.rosterOpen=false;
   paintStoryArchive139(dlg,idx);
  };
 });
 body.querySelectorAll('[data-story-ep]').forEach(btn=>{
  btn.onclick=()=>{
   if(btn.disabled)return;
   storyState139.episodeIdx=Number(btn.dataset.storyEp)||0;
   // Start reading at the title of the picked episode, with the chapter row in view above it.
   paintStoryArchive139(dlg,idx).then(()=>{
    body.querySelector('.story-episodes-box139')?.scrollIntoView({block:'start'});
   });
  };
 });
 body.querySelectorAll('[data-retry-story-shard]').forEach(btn=>{
  btn.onclick=async()=>{
   btn.disabled=true;
   try{
    const freshIdx=await ensureStoryIndex139(true);
    await paintStoryArchive139(dlg,freshIdx);
   }catch{
    btn.disabled=false;
   }
  };
 });
 body.querySelectorAll('[data-select-mychara-from-story]').forEach(btn=>{
  btn.onclick=()=>{
   const avId=btn.dataset.selectMycharaFromStory;
   dlg.close();
   if(typeof window.selectMyCharacterByAvatarId139==='function'){
    window.selectMyCharacterByAvatarId139(avId);
   }
  };
 });
 $('#storyRosterPick').onclick=()=>{
  storyState139.rosterOpen=!storyState139.rosterOpen;
  paintStoryArchive139(dlg,idx).then(()=>$('#storyRosterPick')?.focus({preventScroll:true}));
 };
 const facts=body.querySelector('.story-facts > summary');
 if(facts)facts.onclick=()=>{storyState139.factsOpen=!facts.parentElement.open;};
 const searchInp=$('#storySearchInput139'),filterSel=$('#storyFilterSel139');
 if(searchInp){
  let timer=0;
  searchInp.oninput=()=>{
   clearTimeout(timer);
   timer=setTimeout(()=>{
    const caret=searchInp.selectionStart;
    storyState139.search=searchInp.value;
    storyState139.rosterOpen=Boolean(searchInp.value.trim());
    if(storyState139.rosterOpen)storyState139.tabMode='characters';
    paintStoryArchive139(dlg,idx).then(()=>{
     const nextInp=$('#storySearchInput139');
     if(nextInp){nextInp.focus();try{nextInp.setSelectionRange(caret,caret);}catch{}}
    });
   },150);
  };
 }
 if(filterSel){
  filterSel.onchange=()=>{
   storyState139.filterMode=filterSel.value;storyState139.rosterOpen=true;
   paintStoryArchive139(dlg,idx);
  };
 }
}

if(typeof HOME_TOOL_LIST!=='undefined'&&Array.isArray(HOME_TOOL_LIST)){
 if(!HOME_TOOL_LIST.some(x=>x.id==='storyArchive')){
  const insertAt=Math.min(HOME_TOOL_LIST.length,8);
  HOME_TOOL_LIST.splice(insertAt,0,{
   id:'storyArchive',
   homeId:'homeStoryArchive139',
   shortLabel:'角色故事',
   label:'角色故事',
   icon:'',
   desc:'浏览 CHUNITHM 全 11 大世界观年表、404 篇官方角色剧情与大肥鹅原创外传',
   run:()=>openStoryArchive139()
  });
 }
}

// ============================================================================
// DeepChuni v157: ORIGINAL Song -> Corresponding Character Story Deep-Link
// ============================================================================
let storyMapsCache157=null;
let storyMapsTask157=null;

function isOriginalSong157(row){
 const g=String(row?.genre||'').trim();
 if(!g)return false;
 const u=g.toUpperCase();
 return g==='原创'||g==='原創'||u==='ORIGINAL'||g==='オリジナル';
}

function normSongKey157(raw){
 return String(raw||'')
  .normalize('NFKD')
  .replace(/[\u0300-\u036f]/g,'')
  .normalize('NFKC')
  .toLowerCase()
  .replace(/[\s・•･‧／/【】「」『』〜~☆★♡♥!！?？:：=＝\-_—―'"“”‘’<>《》〚〛,\.\[\]()（）]/g,'');
}

function songTitleKeys157(raw){
 const s=String(raw||'').trim();
 if(!s)return [];
 const keys=new Set();
 const add=v=>{const k=normSongKey157(v);if(k&&k.length>=2)keys.add(k);};
 add(s);
 // Handle bracketed stylized letters such as "Overhea[r]t" -> "Overheart" & "Overheat"
 if(/\[[^\]]{1,4}\]/.test(s))add(s.replace(/\[[^\]]{1,4}\]/g,''));
 // Strip trailing remix / version parentheticals such as "(tpz Despair Remix)" or "(ver.にこる)"
 const stripped=s.replace(/\s*(?:\([^)]*(?:remix|mix|ver\.|version|edit|short|long|full|arranged?|inst|instrumental)[^)]*\)|（[^）]*(?:remix|mix|ver\.|version|edit)[^）]*）)\s*$/i,'').trim();
 if(stripped&&stripped!==s)add(stripped);
 return [...keys];
}

function buildSongStoryIndex157(idx){
 if(idx._songStoryIndex157)return idx._songStoryIndex157;
 const map=new Map();
 const push=(key,item)=>{
  if(!key)return;
  let arr=map.get(key);
  if(!arr){arr=[];map.set(key,arr);}
  arr.push(item);
 };
 const indexSongField=(rawSong,item)=>{
  const full=String(rawSong||'').trim();
  if(!full)return;
  for(const k of songTitleKeys157(full))push(k,item);
  const parts=full.split(/\s+[／/]\s+/);
  if(parts.length>1){
   for(const part of parts)for(const k of songTitleKeys157(part))push(k,item);
  }
 };
 for(const st of (idx.stories||[])){
  if(!st.song)continue;
  indexSongField(st.song,{kind:'story',story:st});
 }
 for(const ch of (idx.characters||[])){
  if(!ch.song)continue;
  indexSongField(ch.song,{kind:'char',char:ch});
 }
 idx._songStoryIndex157=map;
 return map;
}

async function ensureMapsForStory157(){
 if(storyMapsCache157)return storyMapsCache157;
 if(!storyMapsTask157){
  const rev=typeof buildRev105==='function'?buildRev105():storyAssetRev139();
  storyMapsTask157=api('/api/maps?rev='+encodeURIComponent(rev)).then(data=>{
   const byId=new Map(),byTitle=new Map();
   for(const m of (data?.maps||[])){
    for(const a of (m.areas||[])){
     if(!a.taskSong||!a.character)continue;
     const rec={mapName:m.name||'',character:a.character};
     const sid=Number(a.taskSong.id);
     if(Number.isInteger(sid)&&sid>0){
      if(!byId.has(sid))byId.set(sid,[]);
      byId.get(sid).push(rec);
     }
     for(const k of songTitleKeys157(a.taskSong.title||a.taskSong.name||'')){
      if(!byTitle.has(k))byTitle.set(k,[]);
      byTitle.get(k).push(rec);
     }
    }
   }
   storyMapsCache157={byId,byTitle};
   return storyMapsCache157;
  }).catch(()=>{storyMapsCache157={byId:new Map(),byTitle:new Map()};return storyMapsCache157;})
   .finally(()=>{storyMapsTask157=null;});
 }
 return storyMapsTask157;
}

async function resolveSongStoryEntries157(row){
 if(!row||!isOriginalSong157(row))return [];
 const idx=await ensureStoryIndex139();
 const songIdx=buildSongStoryIndex157(idx);
 const keys=songTitleKeys157(row.title);
 const rawHits=[];
 for(const k of keys){
  const hits=songIdx.get(k);
  if(hits)rawHits.push(...hits);
 }
 // Fallback to maps.json taskSong -> character linkage for newer ORIGINAL songs not yet carrying song field in stories
 if(!rawHits.length){
  const mapsIdx=await ensureMapsForStory157();
  const sid=Number(row.id);
  const mapHits=[...(Number.isInteger(sid)?(mapsIdx.byId.get(sid)||[]):[])];
  if(!mapHits.length){
   for(const k of keys){
    const mh=mapsIdx.byTitle.get(k);
    if(mh)mapHits.push(...mh);
   }
  }
  for(const mh of mapHits)rawHits.push({kind:'map',character:mh.character,mapName:mh.mapName});
 }
 if(!rawHits.length)return [];

 const dedup=new Map();
 const addResolved=(resolved,fallbackLabel='')=>{
  if(!resolved||resolved.isSiteOriginal)return;
  const ch=resolved.character,st=resolved.storyMeta,wv=resolved.worldview;
  if(!ch&&!st)return;
  const dedupKey=ch?.key?('c:'+ch.key):(st?.id?('s:'+st.id):'');
  const epCount=Number(st?.epCount||ch?.epCount||0);
  const hasStory=Boolean(st?.id);
  const cnName=String(ch?.nameCn||st?.titleCn||'').trim();
  const jpName=String(ch?.nameJp||st?.nameJp||fallbackLabel||'').trim();
  const charName=cnName||jpName;
  const charSub=cnName&&jpName&&normStoryText139(cnName)!==normStoryText139(jpName)?jpName:'';
  const avatarId=ch?.avatarId||st?.avatarId||'';
  const avatarUrl=avatarId?(typeof themeHeadURL==='function'?themeHeadURL(avatarId):(typeof themeURL==='function'?themeURL(avatarId):'/theme/'+encodeURIComponent(avatarId))):'';
  const candidate={
   dedupKey,
   charName,
   charSub,
   avatarId,
   avatarUrl,
   worldviewId:wv?.id||'',
   worldviewName:wv?.nameCn||wv?.nameJp||'',
   storyId:st?.id||'',
   charKey:ch?.key||'',
   epCount,
   hasStory,
   target:{...(st?.id?{storyId:st.id}:{}),...(ch?.key?{key:ch.key}:{}),...(avatarId?{avatarId}:{}),name:jpName||cnName}
  };
  const prev=dedup.get(dedupKey);
  if(!prev||(candidate.hasStory&&!prev.hasStory)||(candidate.epCount>prev.epCount)||(candidate.avatarId&&!prev.avatarId)){
   dedup.set(dedupKey,candidate);
  }
 };

 const keySet=new Set(keys);
 for(const hit of rawHits){
  if(hit.kind==='story'){
   const st=hit.story;
   const prefKey=(st.officialKeys||[]).find(k=>{const c=idx._charByKey.get(k);return c?.song&&songTitleKeys157(c.song).some(sk=>keySet.has(sk));})
    ||(st.officialKeys||[]).find(k=>idx._charByKey.get(k)?.worldviewId===st.worldviewId)
    ||st.officialKeys?.[0]||'';
   const resolved=resolveCharacterLoreSync139({storyId:st.id,key:prefKey,avatarId:st.avatarId||'',name:st.nameJp||st.titleCn||''},idx);
   addResolved(resolved,st.nameJp||st.titleCn);
  }else if(hit.kind==='char'){
   const ch=hit.char;
   const sid=ch.storyId||ch.relatedStoryIds?.[0]||'';
   const resolved=resolveCharacterLoreSync139({key:ch.key,storyId:sid,avatarId:ch.avatarId||'',name:ch.nameJp||ch.nameCn||''},idx);
   addResolved(resolved,ch.nameJp||ch.nameCn);
  }else if(hit.kind==='map'){
   const mc=hit.character;
   const resolved=resolveCharacterLoreSync139({avatarId:mc.id||'',gameId:mc.gameId,name:mc.name||''},idx);
   addResolved(resolved,mc.name||'');
  }
 }

 return [...dedup.values()].sort((a,b)=>
  Number(b.hasStory)-Number(a.hasStory)||
  (b.epCount-a.epCount)||
  Number(Boolean(b.avatarId))-Number(Boolean(a.avatarId))
 );
}

function mountDetailSongStory157(box,row){
 if(!box||!row||!isOriginalSong157(row))return;
 const reqId=String(++storyState139.paintSeq);
 box.dataset.storyReq157=reqId;
 resolveSongStoryEntries157(row).then(entries=>{
  if(!box.isConnected||box.dataset.storyReq157!==reqId||!entries.length)return;
  box.querySelector('#detailStoryCard157')?.remove();
  const main=entries[0];
  const extras=entries.slice(1,5);
  const avatarHtml=main.avatarUrl
   ?`<img class="detail-story-avatar157" src="${esc(main.avatarUrl)}" width="48" height="48" decoding="async" alt="">`
   :'<span class="detail-story-avatar157 is-fallback" aria-hidden="true">故</span>';
  const metaParts=[
   main.worldviewName?`<span class="detail-story-tag157">${esc(main.worldviewName)}</span>`:'',
   main.hasStory?`<span class="detail-story-tag157 is-ep">${main.epCount?`共 ${main.epCount} 话剧情`:'已收录译文'}</span>`:'<span class="detail-story-tag157">官方角色档案</span>'
  ].filter(Boolean).join('');
  const extrasHtml=extras.length
   ?`<div class="detail-story-more157"><span>关联角色：</span>${extras.map((item,i)=>`<button type="button" class="detail-story-chip157" data-detail-story-idx="${i+1}">${esc(item.charName)}${item.hasStory&&item.epCount?` (${item.epCount}话)`:''}</button>`).join('')}</div>`
   :'';
  const card=document.createElement('section');
  card.id='detailStoryCard157';
  card.className='detail-story-card157';
  card.setAttribute('aria-label','对应角色故事');
  card.innerHTML=`
   <div class="detail-story-row157">
    ${avatarHtml}
    <div class="detail-story-copy157">
     <div class="detail-story-tags157">${metaParts}</div>
     <strong class="detail-story-name157">${esc(main.charName)}</strong>
     ${main.charSub?`<small class="detail-story-sub157">${esc(main.charSub)}</small>`:''}
    </div>
    <button type="button" class="btn small gold detail-story-jump157" data-detail-story-idx="0">${main.hasStory?'阅读角色故事 →':'查看角色档案 →'}</button>
   </div>
   ${extrasHtml}
  `;
  const img=card.querySelector('.detail-story-avatar157');
  if(img&&img.tagName==='IMG'){
   img.addEventListener('error',()=>{img.style.display='none';},{once:true});
  }
  card.querySelectorAll('[data-detail-story-idx]').forEach(btn=>{
   btn.onclick=()=>{
    const picked=entries[Number(btn.dataset.detailStoryIdx)];
    if(!picked)return;
    openStoryArchive139(picked.target);
   };
  });
  const storySlot223=box.querySelector('.dt223-story-slot');
  if(storySlot223){
   storySlot223.innerHTML='';
   storySlot223.append(card);
  }else{
   const anchor=box.querySelector('.detail-actions')||box.querySelector('.detailgrid');
   if(anchor)anchor.after(card);
   else box.prepend(card);
  }
 }).catch(()=>{});
}

window.mountDetailSongStory157=mountDetailSongStory157;

window.ensureStoryIndex139=ensureStoryIndex139;
window.resolveCharacterLoreSync139=resolveCharacterLoreSync139;
window.openStoryArchive139=openStoryArchive139;
window.isOriginalSong157=isOriginalSong157;
window.resolveSongStoryEntries157=resolveSongStoryEntries157;

document.addEventListener('click',e=>{
 const link=e.target?.closest?.('a[href="/qq-bot"]');
 if(!link||e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
 e.preventDefault();
 const th=document.documentElement?.dataset?.artTheme||'xvx';
 location.assign('/qq-bot?theme='+encodeURIComponent(th));
});
})();
