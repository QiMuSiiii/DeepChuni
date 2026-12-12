// Shared by the local sync client, browser shortcut and saved-page import.
function netReader225() {
  const kinds = ['basic','advanced','expert','master','ultima','worldsEnd'];
  const all = (node, selector) => Array.from(node.querySelectorAll(selector));
  const text = node => node?.textContent?.trim() || '';
  const images = node => node ? all(node,'img').map(img => img.getAttribute('src') || '') : [];
  const number = value => /^\d+$/.test(value || '') ? Number(value) : null;
  const identifier = (node, selector) => number(node.querySelector(selector)?.value);
  function imageDigits(node) {
    return images(node).map(src=>{
      const fname=String(src).split('/').pop().split('?')[0];
      const digit=(/_0?(\d|comma|dot|period)\.(?:png|webp)$/i.exec(fname)||[])[1]
        ||(/^0?(\d|comma|dot|period)\.(?:png|webp)$/i.exec(fname)||[])[1];
      return digit == null ? '' : (/\d/.test(digit) ? digit : '.');
    }).join('');
  }
  const numericText = node => imageDigits(node) || text(node).replace(/[^\d.]/g,'');
  const blocked = node => Boolean(node.closest('.locked,.unowned,.not_owned,.not_get,.not_acquired,[data-owned="false"]'));
  const empty = () => ({player:{},scores:[],recents:[],characters:[],trophies:[],collections:{},penguin:{parts:{},layers:{},fingerprints:{}},html:{},pages:[]});
  const penguinSlotNames = ['wear','head','face','skin','item','front','back'];
  const penguinCN6Order = ['face','head','wear','item','back','front'];
  function detectPenguinSlot(hint) {
    const h = String(hint || '').toLowerCase();
    if (/avatar_title_wear|\/wear\b|\bwear\b|ウェア|服装|服饰|衣服/.test(h)) return 'wear';
    if (/avatar_title_head|\/head\b|\bhead\b|ヘッド|头饰|头部/.test(h)) return 'head';
    if (/avatar_title_face|facecover|\/face\b|\bface\b|フェイス|面孔|脸部|面部/.test(h)) return 'face';
    if (/avatar_title_skin|\/skin\b|\bskin\b|スキン|鞋套|肤色|身体/.test(h)) return 'skin';
    if (/avatar_title_item|\/item\b|\bitem\b|アイテム|手持|道具/.test(h)) return 'item';
    if (/avatar_title_front|\/front\b|\bfront\b|フロント|前面饰物|前面|前景/.test(h)) return 'front';
    if (/avatar_title_back|\/back\b|\bback\b|バック|背部饰物|背部|背景/.test(h)) return 'back';
    return '';
  }
  function penguinAvatar(doc, result, report) {
    const pg = result.penguin ||= {parts:{},layers:{}};
    const blocks = all(doc, '.avatar_parts_block');
    for (let i = 0; i < blocks.length; i++) {
      const blk = blocks[i];
      const titleEl = blk.querySelector('.avatar_parts_title');
      const formEl = blk.closest('form') || blk.querySelector('form');
      const hint = [titleEl?.textContent || '', ...images(titleEl), formEl?.getAttribute('action') || ''].join(' ');
      let slot = detectPenguinSlot(hint);
      if (!slot && blocks.length === 6) slot = penguinCN6Order[i] || '';
      if (!slot && blocks.length === 7) slot = penguinSlotNames[i] || '';
      if (!slot) continue;
      const name = text(blk.querySelector('.avatar_parts_name'));
      const id = identifier(formEl || blk, 'input[name=avatar],input[name=parts],input[name=idx]');
      const iconUrl = blk.querySelector('.avatar_img_side img')?.getAttribute('src') || '';
      if (name || id != null || iconUrl) {
        pg.parts[slot] = {...(id != null ? {id} : {}), ...(name ? {name} : {}), ...(iconUrl ? {iconUrl} : {})};
        if (report) { report.rows++; report.read++; }
      }
    }
    const layerMap = [
      ['back', '.avatar_back img'],
      ['skin', '.avatar_skin img'],
      ['wear', '.avatar_wear img'],
      ['face', '.avatar_faceCover img'],
      ['head', '.avatar_head img'],
      ['itemR', '.avatar_item_r img'],
      ['itemL', '.avatar_item_l img'],
      ['front', '.avatar_front img']
    ];
    for (const [k, sel] of layerMap) {
      const u = doc.querySelector(sel)?.getAttribute('src') || '';
      if (u) pg.layers[k] = u;
    }
  }
  function trophy(node) {
    const label = node.querySelector('.player_honor_text_view,.player_honor_text,.honor_text,.honor_get_text,.trophy_text,.trophy_name,.honor_name,[class*="honor_text"],[class*="trophy_text"]');
    const noiseRe = /^(?:変更|变更|設定|设定|装備中|装备中|佩戴中|使用中|セット中|メイン|メイン設定中|称号|未設定|未设定)$/;
    let name = text(label);
    if (!name || noiseRe.test(name)) name = '';
    if (!name) {
      const img = node.querySelector('img[alt],img[title]');
      const cand = (img?.getAttribute('alt') || img?.getAttribute('title') || node.getAttribute('title') || '').trim();
      if (cand && !noiseRe.test(cand)) name = cand;
    }
    const styles = [node.getAttribute('style')||'', ...all(node,'[style]').map(n=>n.getAttribute('style')||'')];
    const srcs = [...images(node), ...styles.flatMap(s=>[...s.matchAll(/url\(\s*['"]?([^'")\s]+)['"]?\s*\)/gi)].map(m=>m[1]))];
    const imgFile = srcs.map(s=>String(s).split('?')[0].split('/').pop().toLowerCase()).find(f=>f && !/^(?:honor_bg_|icon_|btn_)/.test(f) && !/arrow|frame_/.test(f)) || '';
    const imgIdM = imgFile.match(/(?:honor_image|trophy_image|trophy|honor)[_-]0*(\d{2,6})\.(?:png|webp|jpg)/i);
    const id = identifier(node.closest('form') || node,'input[name=trophy],input[name=honor],input[name=idx]') || (imgIdM ? Number(imgIdM[1]) : null);
    const frame = [node.className,...all(node,'[class]').map(n=>n.className),...srcs,...styles].join(' ');
    let color = /rainbow|虹/.test(frame)?'rainbow':/platina|platinum/.test(frame)?'platina':/gold/.test(frame)?'gold':/silver/.test(frame)?'silver':/ultima/.test(frame)?'ultima':/honor_image/.test(frame)?'image':'normal';
    if (color === 'normal' && imgFile) color = 'image';
    return name || id || imgFile ? {id,name,color,_imgKey:imgFile||undefined} : null;
  }
  function player(doc, result) {
    const p=result.player;
    const nameEl=doc.querySelector('.player_name_in')||doc.querySelector('.player_name');
    if(nameEl){
      const clone=nameEl.cloneNode(true);
      clone.querySelectorAll('.player_lv,.player_lv_num,.player_reborn,.player_reborn_num').forEach(el=>el.remove());
      const name=text(clone).replace(/^(?:Lv\.?\s*\d+\s*|\d+\s+)/i,'').trim();
      if(name)p.name=name;
    }
    const ratingBlock=doc.querySelector('.player_rating_num_block')||doc.querySelector('.player_rating');
    let rating=ratingBlock?Number(numericText(ratingBlock)):NaN;
    if(!(rating>0&&rating<30)&&ratingBlock){
      const digits=[...ratingBlock.innerHTML.matchAll(/rating_[a-z0-9]+_0?([0-9]|comma|period|dot)\.(?:png|webp)/gi)]
        .map(m=>/comma|period|dot/i.test(m[1])?'.':m[1]).join('');
      const raw=Number(digits);
      if(Number.isFinite(raw)&&raw>0)rating=raw>=100?raw/100:raw;
    }
    if(!(rating>0&&rating<30)&&ratingBlock){
      const m=text(ratingBlock).match(/\b([12]?\d\.\d{2})\b/);
      if(m)rating=Number(m[1]);
    }
    if(rating>0 && rating<30)p.rating=Number(rating.toFixed(2));
    const lvEl=doc.querySelector('.player_lv_num,.player_lv');
    if(lvEl){
      const lvDigits=numericText(lvEl).replace(/[^\d]/g,'');
      const lv=number(lvDigits);
      if(lv!=null&&lv>=1&&lv<=999)p.level=lv;
    }
    const rebEl=doc.querySelector('.player_reborn_num,.player_reborn');
    if(rebEl){
      const rbDigits=numericText(rebEl).replace(/[^\d]/g,'');
      const rb=number(rbDigits);
      if(rb!=null&&rb>=0&&rb<=99){p.reborn_count=rb;p.reincarnation=rb;}
    }
    for (const honor of all(doc,'.player_honor_short,.honor_block,.player_honor_box,[class*="player_honor_short"],[class*="honor_block_"]')) {
      const t = trophy(honor);
      if (!t) continue;
      if (t._imgKey && !p._equippedTrophyImgKey) p._equippedTrophyImgKey = t._imgKey;
      if ((t.name || t.id != null) && (!p.trophy || !p.trophy.name)) {
        p.trophy = { id: t.id, name: t.name, color: t.color };
        if (p.trophy.name) break;
      }
    }
    const fcNodes=all(doc,'.user_data_friend_code [style*="none"],.friend_code [style*="none"],.user_data_friend_code,.friend_code,[class*="friend_code"]');
    for(const fc of fcNodes){
      const m=text(fc).replace(/\s+/g,'').match(/(\d{10,20})/);
      if(m){p.friend_code=m[1];break;}
    }
    if(!p.friend_code){
      const bodyTxt=doc.body?.textContent||'';
      const fm=bodyTxt.match(/(?:好友(?:代码|码)|フレンドコード)[^\d]{0,16}(\d{10,20})/i);
      if(fm)p.friend_code=fm[1];
    }
    const allStyles=all(doc,'[style]').map(n=>n.getAttribute('style')||'').join(' ');
    const src=images(doc).join(' ')+' '+allStyles;
    const base=Number(/classemblem_base_0?([1-6])/i.exec(src)?.[1]||0);
    const medal=Number(/classemblem_(?:medal|top)_0?([1-6])/i.exec(src)?.[1]||0);
    if(base||medal)p.class_emblem={base,medal};
    const board=/(?:possession|player_bg|frame_bg|rating_possession)_(rainbow|platina|platinum|gold|silver)/i.exec((doc.body?.innerHTML||'')+' '+allStyles)?.[1];
    if(board)p.rating_possession=board.toLowerCase()==='platinum'?'platina':board.toLowerCase();
    const charaBox=doc.querySelector('.player_chara,.player_chara_image,.character_image_box');
    if(charaBox){
      const img=charaBox.querySelector('img');
      const imgSrc=img?.getAttribute('src')||'';
      const idM=imgSrc.match(/(\d{3,6})/);
      const cName=text(doc.querySelector('.player_chara_name,.character_image_box_name'))||img?.getAttribute('alt')?.trim()||'';
      if(cName||idM){
        p.equippedCharacterHint={name:cName,imgId:idM?Number(idM[1]):null};
      }
    }
  }
  function scores(doc, result, kind, report) {
    const fail=(reason,extra)=>{report.errors++;if(report.errorItems)report.errorItems.push({reason,...extra});};
    const titles=all(doc,'.music_title,.musiclist_worldsend_title');
    for(const titleEl of titles){
      if(titleEl.parentElement.closest('.music_title,.musiclist_worldsend_title'))continue;
      const card=titleEl.closest('form,.musiclist_box') || titleEl.parentElement;
      const title=text(titleEl);
      const holder=card.closest('[class*="bg_"]') || card.querySelector('[class*="bg_"]');
      const diff=/bg_(basic|advanced|expert|master|ultima|worlds?_?end)/i.exec(holder?.className||'')?.[1];
      const index=diff ? (/world/i.test(diff)?5:kinds.indexOf(diff.toLowerCase())) : kinds.indexOf(kind);
      report.rows++;
      if(index<0){fail('difficulty',{title,index});continue;}
      const area=card.querySelector('.play_musicdata_score_text')||card.querySelector('.play_musicdata_highscore');
      const candidates=area ? [...all(area,'span,b,strong'),area] : all(card,'.text_b');
      const scoreText=candidates.map(n=>numericText(n).replace(/[,\s，]/g,'')).find(s=>/^\d{1,7}$/.test(s));
      if(scoreText==null){
        if(area && /[1-9]/.test(text(area)))fail('score-text',{title,area:text(area).slice(0,80),html:card.outerHTML.slice(0,1400)});
        continue;
      }
      // A real played record can legitimately be 0. Keep it as a played chart
      // instead of treating it as a parse failure or silently dropping it.
      const score=Number(scoreText);
      if(score>1010000 || !title){fail(score>1010000?'score-range':'title',{title,scoreText,score});continue;}
      const icons=images(card).join(' ').toLowerCase();
      const full_combo=score===1010000||/alljusticecritical|icon_ajc/.test(icons)?'alljusticecritical':
        /alljustice/.test(icons)?'alljustice':/fullcombo/.test(icons)?'fullcombo':null;
      const full_chain=/fullchain[23]|fullchain_gold/.test(icons)?'fullchain2':/fullchain/.test(icons)?'fullchain':null;
      const clear=/(catastrophy|absolute|brave|hard|failed|clear)\.png/i.exec(icons)?.[1];
      result.scores.push({id:identifier(card,'input[name=idx]'),title,score,level_index:index,full_combo,full_chain,clear});
      report.read++;
    }
  }
  function characters(doc,result,report) {
    const selector='.character_name_block,.list_chara_name,.character_name,.chara_name,.character_image_box_name,.character_list_name';
    const names=all(doc,selector);
    for(const node of names){
      if(blocked(node)||node.parentElement.closest(selector))continue;
      const card=node.closest('.box01.w420,.character_box,.list_chara_box,.character_list_box,form')||node.parentElement;
      const rank=card.querySelector('.character_list_rank_num,.character_lv_box_num,.character_rank_num,.character_rank,.chara_rank,.list_chara_rank,.character_lv');
      const value=Number(numericText(rank)||/(?:RANK|Lv\.?|等级)\s*[:：]?\s*(\d{1,3})/i.exec(text(card))?.[1]);
      const level=value>=1&&value<=200 ? value : null;
      const name=text(node);
      const id=identifier(card,'input[name=chara],input[name=character],input[name=idx]') || number(card.dataset.charaId);
      const equipped=node.matches('.character_image_box_name') || /is-equipped|character_current|icon_set_on|装备中|セット中/i.test(card.className+' '+text(card)+' '+images(card).join(' '));
      const entry={id,name,level,equipped};
      report.rows++;
      if(!name&&!id){report.errors++;continue;}
      if(equipped)result.player.character=entry;
      result.characters.push(entry);
      report.read++;
      if(level==null)report.missingRanks++;
    }
  }
  function read(doc,kind,result) {
    const report={kind,rows:0,read:0,errors:0,missingRanks:0,errorItems:[]};
    if(kind==='home'||kind==='player'||kind==='friend'){
      player(doc,result);
      penguinAvatar(doc,result,null);
      const hasHomeInfo=Boolean(result.player.name||result.player.rating||result.player.level||result.player.trophy||doc.querySelector('.player_name,.player_name_in,.player_rating_num_block,.player_data_right,.user_data_friend_code'));
      report.read=Number(kind==='friend'?!!result.player.friend_code:hasHomeInfo);
      report.rows=report.read;
    }else if(kind==='avatarCustom'||kind==='customise'){
      penguinAvatar(doc,result,report);
    }else if(kind==='playlog'){
      const cards=all(doc,'.frame02').filter(c=>c.querySelector('.play_musicdata_title'));
      const diffMap={basic:0,advanced:1,expert:2,master:3,ultima:4,ultimate:4,worldsend:5,worlds_end:5};
      for(const card of cards){
        if(result.recents.length>=50)break;
        report.rows++;
        const title=text(card.querySelector('.play_musicdata_title'));
        const scoreEl=card.querySelector('.play_musicdata_score_text');
        const scoreStr=scoreEl?numericText(scoreEl).replace(/[^\d]/g,''):'';
        const score=scoreStr?Number(scoreStr):NaN;
        const diffSrc=images(card).find(s=>/musiclevel_/i.test(s))||'';
        const diffM=/musiclevel_(basic|advanced|expert|master|ultima|ultimate|worlds?_?end)\.(?:png|webp)/i.exec(diffSrc);
        const index=diffM?diffMap[diffM[1].toLowerCase().replace('_','')]:-1;
        if(!title||!Number.isFinite(score)||score<0||score>1010000||index<0){report.errors++;continue;}
        const play_time=text(card.querySelector('.play_datalist_date'))||null;
        const trackStr=text(card.querySelector('.play_track_text')).replace(/[^\d]/g,'');
        const track=trackStr?Number(trackStr):null;
        const icons=images(card).join(' ').toLowerCase();
        const full_combo=score===1010000||/alljusticecritical|icon_ajc/.test(icons)?'alljusticecritical':
          /alljustice/.test(icons)?'alljustice':/fullcombo/.test(icons)?'fullcombo':null;
        const full_chain=/fullchain[23]|fullchain_gold/.test(icons)?'fullchain2':/fullchain/.test(icons)?'fullchain':null;
        const clear=/(catastrophy|absolute|brave|hard|failed|clear)\.png/i.exec(icons)?.[1]||null;
        result.recents.push({id:identifier(card,'input[name=idx]'),title,score,level_index:index,full_combo,full_chain,clear,play_time,...(track?{track}:{})});
        report.read++;
      }
    }else if(kinds.includes(kind)||kind==='music')scores(doc,result,kind,report);
    else if(kind==='characters'||kind==='equipped')characters(doc,result,report);
    else if(kind==='trophies'){
      const selector='.player_honor_short,.honor_block,[class*="honor_get_block"],.trophy_block,.collection_trophy_block,.trophy_list_box,.honor_list_box';
      for(const node of all(doc,selector)){
        if(blocked(node)||node.parentElement.closest(selector))continue;
        report.rows++;
        const item=trophy(node);
        if(item){
          const scope=node.closest('.box01,.trophy_list_box,.honor_list_box,.honor_get_block,form')||node;
          const meta=(scope.className+' '+text(scope)+' '+images(scope).join(' ')).toLowerCase();
          const isEq=(item._imgKey && result.player._equippedTrophyImgKey && item._imgKey===result.player._equippedTrophyImgKey) || node.matches('.player_honor_short') || /is-equipped|icon_set_on|btn_set_on|honor_set_on|trophy_current|honor_current|装备中|佩戴中|使用中|セット中/.test(meta);
          if(isEq && (item.name || item.id!=null) && (!result.player.trophy || !result.player.trophy.name || (result.player.trophy.id==null && item.id!=null))){
            result.player.trophy={id:item.id,name:item.name,color:item.color};
          }
          if(item.name || item.id!=null){
            result.trophies.push({id:item.id,name:item.name,color:item.color});
            report.read++;
          }
        }
        else report.errors++;
      }
    }else{
      const items=result.collections[kind] ||= [];
      for(const form of all(doc,'form')){
        if(blocked(form))continue;
        const id=identifier(form,'input[name=idx],input[name=plate],input[name=icon],input[name=voice]');
        const name=text(form.querySelector('[class*="_name"],[class*="_title"]'))||form.querySelector('img[alt]')?.alt||'';
        if(!id&&!name)continue;
        items.push({id,name});
        report.rows++;
        report.read++;
      }
    }
    return report;
  }
  const parse = html => new DOMParser().parseFromString(html,'text/html');
  // Only list views and the difficulty query forms are read. Equipment changes are never submitted.
  async function collect(onStage, timeout=35000, diagnostic=false, initialHomeHtml='') {
    const root=location.pathname.match(/^.*?\/mobile\//)?.[0];
    if(!root)throw Error('请在 CHUNITHM-NET 的我的记录页面使用。');
    const result=empty();
    const target=path=>new URL(root+path,location.origin);
    const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
    if(initialHomeHtml){
      try{player(parse(initialHomeHtml),result);}catch{}
    }
    async function page(kind,url,body){
      await sleep(250);
      const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),timeout);
      try{
        const res=await fetch(url,{method:body?'POST':'GET',body,credentials:'same-origin',cache:'no-store',headers:{Accept:'text/html, application/x-deepchuni;q=0.1'},signal:abort.signal});
        if(res.status===401||res.status===403||res.status===429)throw Error(kind+' HTTP '+res.status+'，请检查官方页面访问状态。');
        if(!res.ok || !res.headers.get('content-type')?.includes('html'))return {status:res.status};
        const final=new URL(res.url);
        if(final.origin!==location.origin||/\/(?:login|error|auth|logout)(?:\/|$)/i.test(final.pathname))return {status:res.status};
        const doc=parse(await res.text());
        return {doc,status:res.status,url:final};
      }catch(e){
        if(e.name==='TypeError'||e.name==='AbortError')return {status:0};
        throw e;
      }finally{clearTimeout(timer);}
    }
    function reportPage(kind,p){
      const r=p.doc?read(p.doc,kind,result):{kind,rows:0,read:0,errors:1,missingRanks:0};
      r.status=p.status;
      if(diagnostic&&p.doc){
        const counts={};
        // Count structural markers only. Never record text, URLs, input values or identifiers.
        for(const el of all(p.doc,'[class]'))for(const cls of el.classList){
          if(/^(?:character|chara|honor|trophy|nameplate|mapicon|map_icon|voice|collection|music|play_musicdata|player|user_data|paging|page|list|rank|item|common)_[a-z_]{1,40}$/i.test(cls))counts[cls]=(counts[cls]||0)+1;
        }
        r.fields=counts;
        r.forms=p.doc.forms.length;
      }
      result.pages.push(r);
      return r;
    }
    async function list(kind,path,body){
      onStage(kind);
      let p=await page(kind,target(path),body);
      const first=p.doc, visited=new Set();
      while(true){
        const r=reportPage(kind,p);
        if(!p.doc)break;
        visited.add(p.url.href);
        const next=all(p.doc,'a[href]').find(a=>a.rel==='next'||/^(?:下一页|下一頁|次へ|次のページ|next|[>›»])$/i.test(text(a)));
        if(!next)break;
        const u=new URL(next.getAttribute('href'),p.url);
        if(u.origin!==location.origin||u.pathname!==p.url.pathname||visited.has(u.href)||visited.size>=100){r.errors++;break;}
        p=await page(kind,u);
      }
      return first;
    }
    await list('home','home/');
    const pdDoc=await list('player','home/playerData/');
    if(pdDoc?.documentElement?.outerHTML){
      result.html.playerData=pdDoc.documentElement.outerHTML.replace(/<(script|style|noscript)[\s\S]*?<\/\1>/gi,'').slice(0,262144);
    }
    if(!result.player.friend_code)await list('friend','friend/userFriendCode/');
    const genre=await page('music',target('record/musicGenre/'));
    let forms=genre.doc;
    for(const kind of kinds.slice(0,5)){
      const action='send'+kind[0].toUpperCase()+kind.slice(1);
      const form=forms?.querySelector('form[action*="'+action+'"]');
      const cookieToken=(document.cookie.match(/(?:^|;\s*)_t=([^;]+)/)||[])[1]||'';
      const inputToken=form?.querySelector('input[name=token],input[name=_t],input[name=csrf]')?.value
        ||forms?.querySelector('input[name=token],input[name=_t],input[name=csrf]')?.value;
      const token=inputToken||decodeURIComponent(cookieToken);
      const body=new URLSearchParams({genre:'99'});
      if(token)body.set('token',token);
      // CHUNITHM-NET applies the difficulty filter with the send* POST, then
      // renders the actual score list on the matching GET page.
      const switched=await page(kind,target('record/musicGenre/'+action),body);
      if(switched.doc?.querySelector('input[name=token]'))forms=switched.doc;
      const doc=await list(kind,'record/musicGenre/'+kind);
      if(doc?.querySelector('input[name=token]'))forms=doc;
    }
    await list('worldsEnd','record/worldsEndList/');
    const playlogDoc=await list('playlog','record/playlog/');
    if(playlogDoc?.documentElement?.outerHTML){
      result.html.playlog=playlogDoc.documentElement.outerHTML.replace(/<(script|style|noscript)[\s\S]*?<\/\1>/gi,'').slice(0,262144);
    }
    const collection=await list('equipped','collection/');
    await list('characters','collection/characterList/');
    await list('trophies','collection/trophy/');
    await list('plates','collection/nameplate/');
    await list('icons','collection/mapIcon/');
    if(collection&&all(collection,'a[href]').some(a=>/\/collection\/systemVoice\/?$/i.test(a.getAttribute('href')))){
      await list('voices','collection/systemVoice/');
    }
    const avatarPaths=[];
    if(collection){
      for(const el of all(collection,'a[href],form[action]')){
        const raw=el.getAttribute('href')||el.getAttribute('action')||'';
        if(/avatar|customis|customiz/i.test(raw)&&raw.includes('/mobile/')){
          const p=raw.replace(/^.*?\/mobile\//,'').replace(/^\//,'');
          if(p&&!avatarPaths.includes(p))avatarPaths.push(p);
        }
      }
    }
    for(const fb of ['collection/avatarCustomise/','collection/avatarCustom/','collection/customise/','collection/avatar/']){
      if(!avatarPaths.includes(fb))avatarPaths.push(fb);
    }
    for(const ap of avatarPaths){
      await list('avatarCustom',ap);
      if(Object.keys(result.penguin.parts||{}).length>0)break;
    }
    // Compute language-independent 8x8 Box-Average RGBA fingerprints for each detected avatar layer
    try{
      const layers=result.penguin?.layers||{};
      const slotUrl={back:layers.back,skin:layers.skin,wear:layers.wear,face:layers.face,head:layers.head,item:layers.itemR||layers.itemL,front:layers.front};
      const fpOut=(result.penguin.fingerprints||={});
      await Promise.all(Object.entries(slotUrl).map(async([sk,rawU])=>{
        if(!rawU)return;
        try{
          const u=new URL(rawU,location.href).href;
          const img=await new Promise(res=>{const im=new Image();im.crossOrigin='anonymous';im.onload=()=>res(im);im.onerror=()=>res(null);im.src=u;});
          if(!img||!img.naturalWidth||!img.naturalHeight)return;
          const w=img.naturalWidth,h=img.naturalHeight;
          const cv=document.createElement('canvas');cv.width=w;cv.height=h;
          const ctx=cv.getContext('2d');if(!ctx)return;
          ctx.drawImage(img,0,0,w,h);
          const px=ctx.getImageData(0,0,w,h).data;
          const out=new Uint8Array(128);
          for(let gy=0;gy<8;gy++){
            const y0=Math.floor((gy*h)/8),y1=Math.max(y0+1,Math.floor(((gy+1)*h)/8));
            for(let gx=0;gx<8;gx++){
              const x0=Math.floor((gx*w)/8),x1=Math.max(x0+1,Math.floor(((gx+1)*w)/8));
              let sr=0,sg=0,sb=0,sa=0,cnt=0;
              for(let y=y0;y<y1;y++){
                const ro=y*w*4;
                for(let x=x0;x<x1;x++){
                  const idx=ro+x*4,a=px[idx+3];
                  sr+=Math.floor((px[idx]*a)/255);sg+=Math.floor((px[idx+1]*a)/255);sb+=Math.floor((px[idx+2]*a)/255);sa+=a;cnt++;
                }
              }
              const cell=gy*8+gx;
              out[cell*2]=(Math.min(15,Math.floor(sr/cnt)>>4)<<4)|Math.min(15,Math.floor(sg/cnt)>>4);
              out[cell*2+1]=(Math.min(15,Math.floor(sb/cnt)>>4)<<4)|Math.min(15,Math.floor(sa/cnt)>>4);
            }
          }
          let bin='';for(let i=0;i<128;i++)bin+=String.fromCharCode(out[i]);
          fpOut[sk]=btoa(bin);
        }catch{}
      }));
    }catch{}
    return result;
  }
  return {read,parse,empty,collect,kinds};
}
