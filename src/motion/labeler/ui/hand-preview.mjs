import {surface,line,dot,colors} from './chart-canvas.mjs';
import {onDeck} from '../../air-physics/air-sensor-refined.mjs';
import {readSensors} from '../core/arcade-sensors.mjs';

const sides=['L','R'],dark='#091b31';
const fill=(c,x,y,w,h,r,color)=>{
  c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
};

// Render the same two-row occupancy that the judgment service reads. A palm
// spans several pads, and both hands can touch the same pad when crossing.
export function drawDeck(c,w,h,pose,mines,now,warning){
  const sensors=readSensors(pose),gap=8,unit=(w-gap*2)/16;
  const numbers=h>=78,top=numbers?16:5,depth=(h-top)*.53;
  const X=x=>gap+x*unit,Y=v=>top+v*depth;
  const project=q=>[X(q.x),Y(q.deckV??q.y/3)-Math.min(h*.22,q.z*2)];
  c.save();c.lineCap='round';c.lineJoin='round';c.textAlign='center';
  c.fillStyle=dark;c.fillRect(0,0,w,h);
  c.font='600 11px "Segoe UI",sans-serif';
  for(let x=0;x<16;x++){
    const l=X(x),cw=unit-1.5;
    if(numbers){
      c.fillStyle=(sensors.padMask>>>(2*x))&3?'#fff':'#a4b7ce';
      c.fillText(x+1,l+cw/2,8);
    }
    for(let j=0;j<2;j++){
      const bit=1<<(2*x+j),y=Y(j/2),ch=depth/2-1;
      fill(c,l,y,cw,ch,2,x%8<4?'#233e5b':'#1a324e');
      const both=sensors.L.padMask&sensors.R.padMask&bit;
      for(const side of sides)if(sensors[side].padMask&bit){
        const ww=both?cw/2:cw,offset=both&&side==='R'?ww:0;
        const ink=colors[side];
        fill(c,l+offset,y,ww,ch,2,ink+'7a');
        c.fillStyle=ink;c.fillRect(l+offset,y+(j?ch-2:0),ww,2);
      }
    }
  }
  line(c,X(8)-.75,Y(0),X(8)-.75,Y(1),'#7893ae',1);
  for(const m of mines)if(Math.abs(m.ms-now)<=72)
    fill(c,X(m.l),Y(0),unit*(m.r-m.l+1),depth,2,'#ff4a5a80');

  // Draw the full skeleton first, then all contact tips. The other hand
  // cannot hide a finger that is actually down. Do not smooth or retime IK.
  const tips=[];
  for(const side of sides){
    const a=pose[side],ink=colors[side],palm=project(a.palm),wrist=project(a.wrist);
    line(c,...palm,...wrist,ink+'55',unit*.85);
    dot(c,...palm,5,ink);
    for(const f of a.fingers){
      const down=onDeck(f),color=ink+(down?'ff':'92');
      let last=palm;
      for(const q of [f.mcp,f.pip,f.dip,f.tip]){
        const next=project(q);
        line(c,...last,...next,dark,down?6:4);
        line(c,...last,...next,color,down?3.6:2.2);
        dot(c,...next,down?2.6:1.9,color);last=next;
      }
      tips.push({f,down,ink,x:last[0],y:last[1]});
    }
    const [x,y]=wrist;
    dot(c,x,y,8,dark);dot(c,x,y,7,ink);
    c.font='bold 10px "Segoe UI",sans-serif';c.fillStyle=dark;c.fillText(side,x,y);
  }
  for(const active of [false,true]){
    c.font='bold '+(active?12:10)+'px "Segoe UI",sans-serif';
    for(const {f,down,ink,x,y} of tips){
      if(down!==active)continue;
      const radius=down?7.8:5.5;
      dot(c,x,y,radius+1.5,down&&warning?'#ff536b':dark);
      dot(c,x,y,radius,down?ink:'#16314b');
      c.fillStyle=down?dark:ink;c.fillText(f.num,x,y);
    }
  }
  c.restore();
  return sensors;
}
export function handPreview(el,s){
  const status=document.querySelectorAll('#poses span'),cross=document.querySelector('#cross');
  const pads=Array.from(document.querySelectorAll('#contactReadout .pads'));
  for(const row of pads)for(const [i,name] of ['拇指','食指','中指','无名指','小指'].entries()){
    const cell=document.createElement('span');
    cell.textContent=(i+1)+' '+name;
    row.append(cell);
  }
  for(const node of status)node.replaceChildren(document.createTextNode(''),...Array.from({length:6},()=>document.createElement('i')));
  return ()=>{
    const {c,w,h}=surface(el);if(!s.synth||!h||w<64)return;
    const p=s.synth.evalPoseAt(s.now);
    const warning=s.issues.some(i=>i.ms-5<=s.now&&s.now<=i.endMs+5&&['HAND_COLLISION','MINE_HIT'].includes(i.code));
    const sensors=drawDeck(c,w,h,p,s.mines,s.now,warning);
    for(const [j,side] of sides.entries()){
      const a=p[side],{irMask,x,z}=sensors[side],node=status[j];
      const fingers=a.fingers.filter(onDeck).map(f=>f.num).join('');
      if(pads[j])for(let i=1;i<=5;i++)pads[j].children[i].classList.toggle('touch',fingers.includes(String(i)));
      const action=a.activeSummaryCn.replace(/^[左右]手/,'');
      const label=(j?'右':'左')+' '+action+(fingers?' '+fingers:'')+' · '+z.toFixed(1)+'cm';
      if(node.firstChild.nodeValue!==label)node.firstChild.nodeValue=label;
      node.title=side+' · 腕位 '+x.toFixed(1)+' 格 · '+action+' · IR '+irMask.toString(2).padStart(6,'0');
      for(let i=0;i<6;i++)node.children[i].classList.toggle('lit',!!(irMask&(1<<i)));
    }
    const text=warning?'⚠ 触板冲突':p.wristCrossed?'腕序交叉':'';
    if(cross.textContent!==text)cross.textContent=text;
  };
}
