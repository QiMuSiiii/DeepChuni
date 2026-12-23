// Lossless size reductions for the first-load app.js. compose.mjs applies them; tests/client-compaction.mjs
// proves that neither one changes the program or the data. It lives in src/ because the renderer image
// (services/render-node/Dockerfile) runs compose.mjs with only src/ beside it.

// Drops lines that hold only a // comment. It does not parse the code, so a line like that inside a template
// literal would be dropped too; the test compares the tokens of every page script to rule that out.
export function dropCommentLines(code){
 return code.split('\n').filter(line=>!/^\s*\/\/[^`]*$/.test(line)).join('\n');
}

// The fitted table repeats every "song:level" key in `m` and `src`. Columns with song ids as steps and the
// site / external values as offsets from the mixed one compress to about half.
export function packFittedTable({m,src,...rest}){
 const keys=Object.keys(m),id=[],level=[],hyb=[],site=[],ext=[],from=[];
 let song=0;
 if(keys.join()!==Object.keys(src).join())throw new Error('Fitted table: m and src must list the same charts in the same order');
 for(const key of keys){
  const [songId,levelIndex]=key.split(':').map(Number),values=m[key];
  if(key!==songId+':'+levelIndex||!(levelIndex>=0&&levelIndex<=9)||values?.length!==3||!values.every(Number.isInteger)||!(src[key]>=0&&src[key]<=9))throw new Error('Fitted table: unexpected entry '+key);
  id.push(songId-song);song=songId;level.push(levelIndex);
  hyb.push(values[2]);site.push(values[0]-values[2]);ext.push(values[1]-values[2]);from.push(src[key]);
 }
 return {...rest,rows:[id,level.join(''),hyb,site,ext,from.join('')]};
}
// Runs in the browser: compose.mjs inlines its source, so it must not use anything from this module.
export function unpackFittedTable({rows:[id,level,hyb,site,ext,from],...rest}){
 const m={},src={};
 let song=0;
 id.forEach((step,i)=>{
  const key=(song+=step)+':'+level[i];
  m[key]=[hyb[i]+site[i],hyb[i]+ext[i],hyb[i]];
  src[key]=Number(from[i]);
 });
 return {...rest,m,src};
}
export const fittedTableSource=table=>'const FITTED_CONSTANTS188=('+unpackFittedTable+')('+JSON.stringify(packFittedTable(table))+');';
