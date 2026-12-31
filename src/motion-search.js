// The annotation iframe delegates search to the exact same matcher as the
// host catalog. Resolve aliases and credits from the current catalog at query time.
window.deepChuniMotionSearch=async function(query,tracks){
 if(!query.trim())return tracks.map(t=>t.chartKey);
 window.warmPinyin198();
 await window.searchDataPending198;
 const directory=new Map(window.DeepChuniArcade151.getSongDirectory().map(song=>[song.id,song]));
 const rows=tracks.map(item=>{
  const id=Number(item.id),song=directory.get(id);
  return {id,title:item.title,artist:item.artist||song?.artist,chartKey:item.chartKey,
   aliases:song?.aliases??[],pinyin:song?.pinyin??[],difficulty:item.d,
   note_designer:song?.diffs?.[item.d]?.note_designer||item.designer||''};
 });
 return rankMusicSearch104(rows,query).map(t=>t.chartKey);
};
