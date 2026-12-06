// UI rows are immutable snapshots. Data refresh / setRows invalidates this index.
// Arbitrary caller-owned arrays are deliberately not retained across calls.
const opDerivedCache104=new WeakMap();
let progressPool104=null;
function getRowsDerived104(all){
 const source=Array.isArray(all)?all:[],active=typeof rows!=='undefined'&&source===rows;
 let entry=active?opDerivedCache104.get(source):null;
 if(entry&&entry.length===source.length)return entry;
 const progressRows=playerOPProgressRows(source),repBySong=new Map(),countedKeys=new Set();
 for(const row of progressRows){repBySong.set(String(row.id),row);countedKeys.add(chartKey(row));}
 let full=null;
 entry={length:source.length,progressRows,repBySong,countedKeys,get fullOP(){return full||(full=calculateOP(source,true));}};
 if(active)opDerivedCache104.set(source,entry);return entry;
}
