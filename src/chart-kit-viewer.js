// Loaded with the arcade chunk. The SDK and song catalogue are independently lazy.
const openKitViewer=(()=>{
 const guestKey='chuni-chart-viewer';
 // Legacy sdvx.in WE numbers are independent of the kit music IDs.
 const legacyWe={"100":"8109_05","101":"8107_05","102":"8338_05","103":"8106_05","104":"8105_05","105":"8108_05",
  "106":"8114_05","107":"8112_05","108":"8111_05","109":"8113_05","110":"8115_05","111":"8116_05",
  "112":"8119_05","113":"8118_05","114":"8120_05","115":"8117_05","116":"8121_05","117":"8123_05",
  "118":"8124_05","119":"8127_05","120":"8125_05","121":"8126_05","122":"8128_05","123":"8129_05",
  "124":"8134_05","125":"8133_05","126":"8135_05","127":"8130_05","128":"8132_05","129":"8131_05",
  "130":"8136_05","131":"8137_05","132":"8139_05","133":"8140_05","134":"8138_05","135":"8148_05",
  "136":"8141_05","137":"8142_05","138":"8143_05","139":"8145_05","140":"8144_05","141":"8147_05",
  "142":"8146_05","143":"8151_05","144":"8152_05","145":"8153_05","146":"8149_05","147":"8150_05",
  "148":"8156_05","149":"8155_05","150":"8158_05","151":"8157_05","152":"8154_05","153":"8159_05",
  "154":"8164_05","155":"8161_05","156":"8163_05","157":"8162_05","158":"8160_05","159":"8166_05",
  "160":"8167_05","161":"8165_05","162":"8170_05","163":"8168_05","164":"8171_05","165":"8169_05",
  "166":"8175_05","167":"8172_05","168":"8174_05","169":"8173_05","170":"8179_05","171":"8178_05",
  "172":"8176_05","173":"8177_05","174":"8181_05","175":"8180_05","176":"8182_05","177":"8184_05",
  "178":"8183_05","179":"8185_05","180":"8188_05","181":"8189_05","182":"8186_05","183":"8187_05",
  "187":"8195_05","188":"8196_05","189":"8197_05","190":"8194_05","191":"8201_05","192":"8200_05",
  "193":"8199_05","194":"8198_05","195":"8203_05","196":"8204_05","197":"8202_05","198":"8205_05",
  "199":"8206_05","200":"8207_05","201":"8212_05","202":"8229_05","203":"8232_05","204":"8230_05",
  "205":"8231_05","206":"8223_05","207":"8221_05","208":"8222_05","209":"8226_05","210":"8224_05",
  "211":"8225_05","212":"8227_05","213":"8228_05","214":"8218_05","215":"8220_05","216":"8217_05",
  "217":"8219_05","218":"8214_05","219":"8216_05","220":"8215_05","221":"8213_05","222":"8235_05",
  "223":"8234_05","224":"8233_05","225":"8236_05","226":"8237_05","227":"8238_05","228":"8241_05",
  "229":"8240_05","230":"8242_05","231":"8239_05","232":"8251_05","233":"8250_05","234":"8252_05",
  "241":"8255_05","242":"8254_05","243":"8253_05","244":"8257_05","245":"8256_05","246":"8258_05",
  "247":"8259_05","248":"8260_05","249":"8263_05","250":"8262_05","251":"8261_05","252":"8264_05",
  "253":"8265_05","254":"8266_05","255":"8267_05","256":"8268_05","257":"8269_05","258":"8279_05",
  "259":"8280_05","260":"8278_05","261":"8282_05","262":"8281_05","263":"8277_05","264":"8275_05",
  "265":"8276_05","266":"8274_05","267":"8273_05","268":"8272_05","269":"8270_05","270":"8271_05",
  "271":"8285_05","272":"8284_05","273":"8283_05","274":"8288_05","275":"8286_05","276":"8287_05",
  "277":"8290_05","278":"8289_05","279":"8291_05","280":"8294_05","281":"8293_05","282":"8292_05",
  "283":"8296_05","284":"8295_05","285":"8297_05","286":"8302_05","287":"8300_05","288":"8299_05",
  "289":"8301_05","290":"8304_05","291":"8303_05","292":"8307_05","293":"8314_05","294":"8308_05",
  "295":"8310_05","296":"8312_05","297":"8313_05","298":"8311_05","299":"8316_05","300":"8315_05",
  "301":"8317_05","302":"8320_05","303":"8318_05","304":"8319_05","305":"8324_05","306":"8323_05",
  "307":"8322_05","308":"8321_05","309":"8328_05","310":"8327_05","311":"8325_05","313":"8331_05",
  "314":"8332_05","315":"8330_05","082":"8329_05","024":"8309_05","012":"8306_05","093":"8110_05",
  "083":"8084_05","074":"8091_05","071":"8090_05","052":"8053_05","048":"8049_05","027":"8026_05",
  "026":"8020_05","014":"8024_05","008":"8000_05","096":"8098_05","049":"8051_05","003":"8022_05",
  "069":"8070_05","085":"8087_05","079":"8081_05","086":"8080_05","095":"8099_05","016":"8029_05",
  "090":"8093_05","039":"8034_05","070":"8073_05","078":"8079_05","067":"8072_05","092":"8095_05",
  "058":"8058_05","043":"8046_05","099":"8103_05","091":"8094_05","041":"8045_05","080":"8086_05",
  "084":"8082_05","097":"8100_05","094":"8097_05","061":"8067_05","062":"8064_05","068":"8069_05",
  "087":"8089_05","037":"8033_05","060":"8063_05","054":"8057_05","063":"8066_05","064":"8065_05",
  "045":"8048_05","089":"8092_05","057":"8059_05","073":"8074_05","042":"8043_05","098":"8101_05",
  "053":"8055_05","075":"8075_05","044":"8047_05","018":"8005_05","006":"8031_05","025":"8027_05",
  "072":"8076_05","076":"8077_05","038":"8040_05","059":"8062_05","066":"8068_05","040":"8044_05",
  "035":"8036_05","034":"8035_05","031":"8039_05","081":"8083_05","056":"8060_05","065":"8071_05",
  "051":"8056_05","088":"8088_05","032":"8037_05","050":"8054_05","046":"8050_05","036":"8038_05",
  "055":"8061_05","030":"8041_05","033":"8042_05","047":"8052_05","022":"8011_05","001":"8007_05",
  "002":"8002_05","011":"8017_05","020":"8004_05","005":"8006_05","004":"8012_05","028":"8032_05",
  "007":"8018_05","013":"8001_05","017":"8003_05","023":"8010_05","019":"8019_05","029":"8023_05",
  "009":"8016_05","021":"8015_05","010":"8030_05","077":"8078_05","015":"8025_05"};
 let dispose=null,writes=Promise.resolve();
 function guestSettings(){
  try{return JSON.parse(localStorage.getItem(guestKey));}catch{return null;}
 }
 function save(owner,chartViewer){
  if(siteUser?.id!==owner)return;
  if(!owner){
   try{localStorage.setItem(guestKey,JSON.stringify(chartViewer));}catch{toast('浏览器未能保存谱面设置');}
   return;
  }
  siteUser.preferences={...siteUser.preferences,chartViewer};
  writes=writes.then(async()=>{
   if(siteUser?.id===owner)await api('/api/account/preferences',{method:'PUT',body:JSON.stringify({chartViewer,chartViewerOwner:owner}),keepalive:true});
  }).catch(()=>{if(siteUser?.id===owner)toast('谱面设置未同步，请稍后重试');});
 }
 async function search(query,songs,directory,signal){
  if(!query.trim())return songs.map(s=>s.id);
  window.warmPinyin198();
  await window.searchDataPending198;
  if(signal?.aborted)return [];
  const rows=songs.map(song=>{
   const id=Number(song.id),local=directory.get(id);
   return {id,title:song.title,artist:song.artist,aliases:local?.aliases,pinyin:local?.pinyin,
    difficulties:Object.values(local?.diffs||{})};
  });
  return rankMusicSearch104(rows,query,{withMeta:true}).map(({item,hit})=>{
   if(hit.via==='designer'){
    const match=item.difficulties.find(d=>scoreMusicSearch104({...item,note_designer:d.note_designer,difficulties:null},query).via==='designer');
    if(match)return {id:item.id,difficulty:match.difficulty,detail:'谱师 · '+match.note_designer};
   }
   return hit.via==='alias'?{id:item.id,detail:'别名 · '+hit.detail}:item.id;
  });
 }
 return async function(host,payload,version,score,story,legacy,store){
  dispose?.();
  const original=payload;
  const shared=payload?.studyHash?store.decode(payload.studyHash):null;
  if(!version||(payload?.studyHash&&!shared)||String(shared?.weId??payload?.weId)==='000')return legacy(host,payload);
  if(shared)payload=shared;
  const target=shared?{revision:shared.revision,mirror:shared.mirror,ms:shared.bookmarks[0]?.ms}:{};
  const dialog=host.closest('dialog'),core=window.DeepChuniArcade151;
  const owner=siteUser?.id,baseUrl='/chart-kit/'+version;
  let viewer,study,closed=false,current=payload;
  const close=()=>{
   dialog.removeEventListener('close',close);
   closed=true;
   study?.destroy();
   viewer?.destroy();
   host.replaceChildren();
   host.className='arcade-body151 cv152-dialog-body';
   dispose=null;
  };
  dispose=close;
  dialog.addEventListener('close',close);
  host.className='kit-viewer';
  host.innerHTML='<div class="kit-info"><div class="kit-song">正在加载谱面…</div><button type="button" class="btn small" data-study disabled>书签</button><button type="button" class="btn small" data-legacy>旧版</button></div><div class="kit-stage"></div>';
  const info=host.querySelector('.kit-song');
  host.querySelector('[data-legacy]').onclick=()=>{
   const same=shared&&store.key(shared.songId,shared.diff,shared.weId)===store.key(current.songId,current.diff,current.weId);
   close();
   legacy(host,same?original:current);
  };
  try{
   const {ChartViewer}=await import(baseUrl+'/sdk/viewer.js');
   if(closed)return;
   const directory=new Map(core.getSongDirectory().map(song=>[song.id,song]));
   const jacketUrl=song=>'/jacket/'+Number(song.charts?.[0]?.difficulty===5&&song.music||song.id);
   viewer=new ChartViewer(host.querySelector('.kit-stage'),{
    baseUrl,keyUrl:'/api/chart-key',musicUrl:song=>/^\d{4}$/.test(song.music)?'/chart-kit/music/'+song.music+'.mp3':null,locale:'zh-CN',showTitle:false,
    credit:'Generated by deepchuni.xyz',jacketUrl,
    theme:{accent:'#38c9f4',radius:7,fontFamily:getComputedStyle(host).fontFamily},
    text:{compare:'对比',songQuery:'曲名、别名、拼音、曲师、谱师'},
    songList:{jacketUrl,search:(query,songs,signal)=>search(query,songs,directory,signal)},
    settings:(owner?siteUser?.preferences?.chartViewer:guestSettings())??{measuresPerColumn:4},
    onSettings:settings=>save(owner,settings),
    onChange({song,chart,revision,mirror}){
     const id=Number(song.id),local=directory.get(id);
     current={songId:id,diff:chart.difficulty};
     if(chart.difficulty===5)current.weId=Object.keys(legacyWe).find(k=>legacyWe[k]===chart.id);
     study.update({...current,mirror,revision:revision.revision});
     info.innerHTML='<img alt="" width="40" height="40"><div class="kit-caption"><strong></strong><span class="kit-revision"></span>'+score(local?.diffs[chart.difficulty]?.row,true,true)+'</div><span class="kit-story"></span>';
     info.firstChild.onerror=event=>{event.target.style.visibility='hidden';};
     info.firstChild.src=jacketUrl(song);
     const title=info.querySelector('strong');
     title.title=song.title;
     title.textContent=core.DIFF_SHORT[chart.difficulty]+' · '+song.title;
     const date=revision.date;
     const when=revision.precision==='version'?'上线时':date?' · '+(revision.precision==='not_after'?'不晚于 ':'')+date:'';
     info.querySelector('.kit-revision').textContent=revision.version+when;
     story(info.lastChild,local);
    }
   });
   study=kitStudy(host.querySelector('[data-study]'),viewer,store,shared);
   if(payload?.weId){
    const id=legacyWe[payload.weId];
    if(!id){close();legacy(host,original);return;}
    await viewer.open({...target,id});
   }else if(payload?.songId!=null){
    await viewer.open({...target,musicId:Number(payload.songId),difficulty:Number(payload.diff??3)});
   }else{
    info.textContent='请选择歌曲';
    viewer.openSongList();
   }
   if(shared?.bookmarks.length&&shared.bookmarks[0].ms==null){
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
     if(!closed&&dialog.open)host.querySelector('[data-study]')?.click();
    }));
   }
   if(!closed&&!info.querySelector('img')&&(payload?.weId||payload?.songId!=null))info.textContent='未能打开谱面';
  }catch{
   if(!closed)info.textContent='谱面加载失败，请重试或使用旧版';
  }
 };
})();
