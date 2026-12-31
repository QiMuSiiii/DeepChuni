// The annotation iframe delegates search to the exact same matcher as the
// host catalog. Resolve aliases and credits from the current catalog at query time.
const motionSearchRows=new WeakMap();
window.deepChuniMotionSearch=async function(query,tracks){
 if(!query.trim())return tracks.map(t=>t.chartKey);
 window.warmPinyin198();
 await window.searchDataPending198;
 const songs=window.DeepChuniArcade151.getSongDirectory();
 let index=motionSearchRows.get(tracks);
 // getSongDirectory returns a new list when aliases, scores or the catalog change.
 // Stable row identities let the host search engine reuse its prepared fields.
 if(!index||index.songs!==songs){
  const directory=new Map(songs.map(song=>[song.id,song]));
  const rows=tracks.map(item=>{
   const id=Number(item.id),song=directory.get(id);
   return {id,title:item.title,artist:item.artist||song?.artist,chartKey:item.chartKey,
    aliases:song?.aliases??[],pinyin:song?.pinyin??[],difficulty:item.d,
    note_designer:song?.diffs?.[item.d]?.note_designer||item.designer||''};
  });
  index={songs,rows};motionSearchRows.set(tracks,index);
 }
 return rankMusicSearch104(index.rows,query).map(t=>t.chartKey);
};
