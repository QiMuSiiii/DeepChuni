// The catalog in columns: the songs and charts repeat every field name thousands of times, and one list per field is
// 40% smaller after compression and faster to read. Shared by the server (`cols=1`) and the site.
function packRows(list){
 const c={};
 for(const key of new Set(list.flatMap(o=>Object.keys(o)))){
  const v=[],at=[],holes=[];
  list.forEach((o,i)=>{if(o[key]===undefined)holes.push(i);else{at.push(i);v.push(o[key]);}});
  // A field that some rows do not have keeps the shorter list of positions.
  c[key]=!holes.length?v:at.length<holes.length?{at,v}:{holes,v};
 }
 return {n:list.length,c};
}
function unpackRows({n,c}){
 const list=Array.from({length:n},()=>({}));
 for(const [key,col] of Object.entries(c)){
  if(Array.isArray(col))for(let i=0;i<n;i++)list[i][key]=col[i];
  else if(col.at)col.at.forEach((i,k)=>{list[i][key]=col.v[k];});
  else{const holes=new Set(col.holes);let k=0;for(let i=0;i<n;i++)if(!holes.has(i))list[i][key]=col.v[k++];}
 }
 return list;
}
// `songs` becomes one object with all columns. A chart whose notes moved to their own columns keeps `true`, a song keeps
// the number of its charts; anything else in these two fields stays as it is.
function packCatalog(data){
 const isNotes=n=>Boolean(n)&&typeof n==='object'&&!Array.isArray(n),charts=data.songs.flatMap(s=>Array.isArray(s.difficulties)?s.difficulties:[]);
 return {...data,songs:{
  list:packRows(data.songs.map(s=>Array.isArray(s.difficulties)?{...s,difficulties:s.difficulties.length}:s)),
  charts:packRows(charts.map(d=>isNotes(d.notes)?{...d,notes:true}:d)),
  notes:packRows(charts.map(d=>d.notes).filter(isNotes))}};
}
// Also takes a catalog that is not packed: the test site mirrors the public answer, and an older server sends it.
function unpackCatalog(data){
 if(!data?.songs?.list)return data;
 const songs=unpackRows(data.songs.list),charts=unpackRows(data.songs.charts),notes=unpackRows(data.songs.notes);
 let note=0,at=0;
 for(const d of charts)if(d.notes===true)d.notes=notes[note++];
 for(const s of songs)if(typeof s.difficulties==='number')s.difficulties=charts.slice(at,at+=s.difficulties);
 return {...data,songs};
}
