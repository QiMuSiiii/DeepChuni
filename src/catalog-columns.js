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
function packCatalog(data){
 const charts=data.songs.flatMap(s=>s.difficulties||[]);
 return {...data,
  songs:packRows(data.songs.map(s=>s.difficulties?{...s,difficulties:s.difficulties.length}:s)),
  charts:packRows(charts.map(d=>d.notes?{...d,notes:1}:d)),
  notes:packRows(charts.filter(d=>d.notes).map(d=>d.notes))};
}
// Also takes a catalog that is not packed: the test site mirrors the public answer, and stored copies can be older.
function unpackCatalog(data){
 if(!data?.charts?.c)return data;
 const {charts:packedCharts,notes:packedNotes,...rest}=data,charts=unpackRows(packedCharts),notes=unpackRows(packedNotes),songs=unpackRows(data.songs);
 let note=0,at=0;
 for(const d of charts)if(d.notes)d.notes=notes[note++];
 for(const s of songs)if(s.difficulties!==undefined)s.difficulties=charts.slice(at,at+=s.difficulties);
 return {...rest,songs};
}
