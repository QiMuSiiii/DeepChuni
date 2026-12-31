
// Split FLICK stream: one continuous wrist per band. Remove the second
// impact and share reversals between the arms. Also return matched events
// to the supervision builder without requiring a chart ID.
export const sideOf=n=>(n.l+n.r+1)<16?'L':'R';
const meanOf=n=>(n.l+n.r+1)*.5;
const clamp=(u,l,r)=>Math.min(r,Math.max(l,u));
export function splitFlicks(notes){
 const lines=[];
 let chain=[],last=-1,until=0;
 const submit=()=>{
  if(chain.length>=4&&chain[3].ms-chain[0].ms<=348)lines.push(chain);
  chain=[];
 };
 for(const n of notes){
  if(n.kind==='hold'||n.kind==='slide'||n.kind==='airhold'||n.kind==='airslide')until=Math.max(until,n.endMs);
  if(n.kind!=='flick'||n.ms<until-.1||n.r+1-n.l<3.8||n.r+1-n.l>10.1||Math.abs(meanOf(n)-8)<1.6){
   if(n.kind!=='mine')submit();continue;
  }
  const prev=chain.at(-1),q=chain.at(-2);
  if(prev&&(n.ms-prev.ms>124||n.ms-prev.ms<8||sideOf(n)===sideOf(prev)||Math.abs(meanOf(prev)-meanOf(n))<3.4||
     q&&(Math.min(q.r,n.r)+1-Math.max(n.l,q.l)<3.1||Math.abs(meanOf(q)-meanOf(n))>2)))submit();
  chain.push(n);
 }
 submit();
 return lines;
}
