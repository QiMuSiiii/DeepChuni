import {dt,onDeck} from '../../air-physics/air-sensor-refined.mjs';
import {mineRadiusMs} from './arcade-spec.mjs';
import {createSensorStream,spanMask} from './arcade-sensors.mjs';

// Keep the existing safety margins for review. A hard hit must also match
// the scoring window and occupied slider cells, including palm coverage.
const reviewMs=72,edge=.06;

export function mineDiagnostics(pc,synth){
  const mines=(pc.judgments??pc.notes).filter(n=>n.kind==='mine'||n.kind==='damage');
  if(!mines.length)return [];
  const {frame,maxFrame}=createSensorStream(synth);
  const issues=[];
  for(const mine of mines){
    const right=mine.r+1,mask=spanMask(mine.l,right);
    if(!mask)continue;
    const adjacent=spanMask(mine.l-edge,right+edge);
    const first=Math.max(0,Math.floor((mine.ms-reviewMs)/dt));
    const last=Math.min(maxFrame,Math.ceil((mine.ms+reviewMs)/dt));
    let best;
    for(let k=first;k<=last;k++){
      const ms=k*dt,offset=Math.abs(ms-mine.ms);
      if(offset>reviewMs)continue;
      const sample=frame(k);
      if(!(sample.padMask&adjacent))continue;
      const hit=offset<=mineRadiusMs+1e-7&&!!(sample.padMask&mask);
      if(!hit&&best&&offset>=Math.abs(best.ms-mine.ms))continue;
      const pose=synth.evalPoseAt(ms);
      const hands=[],ids=new Set([mine.noteId??mine.id]);
      for(const h of ['L','R']){
        const overlap=sample[h].padMask&mask;
        const down=pose[h].fingers.filter(onDeck);
        const close=down.filter(f=>f.tip.x>=mine.l-edge&&f.tip.x<=right+edge);
        if(!overlap&&(hit||!close.length))continue;
        hands.push(h);
        // An open palm may span the mine with no fingertip on that cell.
        for(const f of close.length?close:down)if(Number.isInteger(f.noteId))ids.add(f.noteId);
      }
      if(!hands.length)continue;
      best={code:hit?'MINE_HIT':'MINE_NEAR',severity:hit?'error':'warn',ms,endMs:ms,
        hand:hands.length===2?'BOTH':hands[0],noteIds:[...ids]};
      // One event per mine. The first hit is the same sample used by
      // judgment.mjs and supersedes any approaching warning for this mine.
      if(hit)break;
    }
    if(best)issues.push(best);
  }
  return issues;
}
