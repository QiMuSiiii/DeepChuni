// Long lists of records in columns: they repeat every field name thousands of times, and one list per field is a third
// smaller after compression and faster to read. Shared by the server (`cols=1`) and the site.
const isRecord=v=>Boolean(v)&&typeof v==='object'&&!Array.isArray(v);
function packRows(list){
 const c={};
 // A field that holds records itself becomes columns too.
 const pack=v=>v.length&&v.every(isRecord)?{rows:packRows(v)}:v;
 for(const key of new Set(list.flatMap(o=>Object.keys(o)))){
  const v=[],at=[],holes=[];
  list.forEach((o,i)=>{if(o[key]===undefined)holes.push(i);else{at.push(i);v.push(o[key]);}});
  // A field that some rows do not have keeps the shorter list of positions.
  const col=pack(v);
  c[key]=!holes.length?col:at.length<holes.length?{at,v:col}:{holes,v:col};
 }
 return {n:list.length,c};
}
function unpackRows({n,c}){
 const list=Array.from({length:n},()=>({}));
 for(const [key,col] of Object.entries(c)){
  const {at,holes,v:some}=Array.isArray(col)?{}:col,packed=some||col,v=packed.rows?unpackRows(packed.rows):packed;
  if(at)at.forEach((i,k)=>{list[i][key]=v[k];});
  else{const skip=new Set(holes);let k=0;for(let i=0;i<n;i++)if(!skip.has(i))list[i][key]=v[k++];}
 }
 return list;
}
// `songs` becomes one object with all columns. A chart whose notes moved to their own columns keeps `true`, a song keeps
// the number of its charts; anything else in these two fields stays as it is.
function packCatalog(data){
 const charts=data.songs.flatMap(s=>Array.isArray(s.difficulties)?s.difficulties:[]);
 return {...data,songs:{
  list:packRows(data.songs.map(s=>Array.isArray(s.difficulties)?{...s,difficulties:s.difficulties.length}:s)),
  charts:packRows(charts.map(d=>isRecord(d.notes)?{...d,notes:true}:d)),
  notes:packRows(charts.map(d=>d.notes).filter(isRecord))}};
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
