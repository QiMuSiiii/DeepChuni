import {sections,verified} from '../core/schema.mjs';
import {surface} from './chart-canvas.mjs';
import {sharedNote} from './site.mjs';
export function timecode(ms){
  const t=Math.round(ms);
  return [Math.floor(t/60000),Math.floor(t/1000)%60].map(a=>String(a).padStart(2,'0')).join(':')+'.'+String(t%1000).padStart(3,'0');
}
const $=id=>document.getElementById(id);
export function progressPanel(s,api){
  let progress=false;
  function heat(){
    if(!s.doc)return;
    const {c,w,h}=surface($('heat')),count=Math.max(1,Math.floor(w/4));
    const bins=Array.from({length:count},()=>[0,0,0]),ratio=count/s.doc.chart.durationMs;
    for(const n of s.doc.notes){
      const pair=bins[Math.min(count-1,Math.floor(n.ms*ratio))];pair[0]++;pair[1]+=+verified(n);
      if(sharedNote(s,n))pair[2]++;
    }
    const peak=Math.max(1,...bins.map(b=>b[0]));
    bins.forEach(([total,v,shared],i)=>{
      const height=total?(h-5)*Math.sqrt(total/peak):1;
      c.fillStyle=!v?(shared?'#9371dc':'#9aafc4'):v===total?'#149787':'#4b91b6';
      c.fillRect(i*w/count,h-height,w/count-1,height);
    });
    for(const issue of s.issues)if(issue.severity!=='info'){
      c.fillStyle=issue.severity==='error'?'#ff667c':'#ffbb62';
      c.fillRect(issue.ms*ratio*w/count,0,2,3);
    }
  }
  function render(){
    if(!s.doc)return;
    const t=s.doc.stats;
    const shared=s.sharedNotes?.size?s.doc.notes.reduce((sum,n)=>sum+Number(sharedNote(s,n)),0):0;
    $('count').textContent=(s.sharedNotes?'我已核验 ':'已核验 ')+t.verifiedCount+' / '+t.totalNotes+'  ('+(100*t.verifiedRatio).toFixed(1)+'%)';
    $('reviewCounts').textContent=$('count').title='手改 '+t.humanEditedCount+' · '+(s.sharedNotes?'沿用并核验 ':'已核验预填 ')+t.humanConfirmedCount+
      (shared?' · 共享手法 '+shared:'')+' · 待核验预填 '+(t.totalNotes-t.humanEditedCount-t.humanConfirmedCount-shared);
    $('done').value=t.verifiedRatio;
    $('totals').innerHTML='<span class="error">错 '+t.errorCount+'</span>　<span class="warn">警 '+t.warnCount+'</span>';
    $('problems').textContent='问题提示 '+t.errorCount+' / '+t.warnCount;
    $('errorCount').textContent=t.errorCount||'';
    $('problems').classList.toggle('active',!progress);$('sections').classList.toggle('active',progress);
    $('length').hidden=!progress;$('severity').hidden=progress;
    const list=$('list'),scroll=list.scrollTop;
    list.onscroll=null;list.replaceChildren();
    if(progress){
      for(const part of sections(s.pc,s.doc.notes,+$('length').value)){
        const row=document.createElement('div');row.className='entry section-row';
        row.innerHTML='<button>'+part.label+' ↗</button><progress max="'+(part.noteCount||1)+'" value="'+part.verifiedCount+'"></progress><span>'+part.verifiedCount+' / '+part.noteCount+'</span><button>核验本段</button>';
        row.firstChild.onclick=()=>api.seek(part.startMs);
        row.lastChild.onclick=()=>api.verifyRange(part.startMeasure,part.endMeasure);
        row.lastChild.disabled=part.completed;
        list.append(row);
      }
    }else{
      const level=$('severity').value;
      const items=level?s.issues.filter(q=>q.severity===level):s.issues;
      let cursor=0;
      function appendRows(size){
        const end=Math.min(items.length,cursor+size);
        for(;cursor<end;cursor++){
          const issue=items[cursor];
          const row=document.createElement('button');row.className='entry';
        row.innerHTML='<b class="'+issue.severity+'">'+({error:'错误',warn:'警告',info:'信息'})[issue.severity]+'</b><time>'+timecode(issue.ms)+'</time><span class="grow">'+(issue.hand??'')+' '+issue.message+'</span><span class="code">'+issue.code+'</span>';
          row.onclick=()=>api.gotoIssue(issue);list.append(row);
        }
      }
      appendRows(Math.max(60,Math.ceil(scroll/25)+15));
      list.onscroll=()=>{if(list.scrollTop+list.clientHeight+150>=list.scrollHeight)appendRows(60)};
    }
    list.scrollTop=scroll;heat();
  }
  $('length').onchange=$('severity').onchange=render;
  $('sections').onclick=()=>{progress=true;render()};
  $('totals').onclick=$('problems').onclick=()=>{progress=false;render()};
  return {render,heat};
}
