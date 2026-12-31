import {airborne,groundLong} from './schema.mjs';

// The projected click supplies candidates from other times. A selection via
// the note list or an offset badge still needs the co-located starting heads.
export function overlappingLongIndices(notes,selected){
  const seeds=[...selected].map(i=>notes[i]).filter(Boolean);
  if(!seeds.length||seeds.some(n=>n.ms!==seeds[0].ms))return [];
  const group=notes.filter(n=>n.ms===seeds[0].ms&&(groundLong(n)||
    (n.kind==='airhold'||n.kind==='airslide')&&n.endMs>n.ms)&&
    seeds.some(o=>n.l<=o.r&&n.r>=o.l));
  return group.map(n=>n.eventIndex);
}

// Group by chart geometry, never by rounded pixels or proximity in time.
export const groundKey=p=>airborne(p)||p.kind==='mine'?null:p.ms+'/'+p.l+'/'+p.r;
export function groundStacks(items,noteOf=item=>item){
  const groups=new Map(),stacks=[];
  for(const item of items){
    const key=groundKey(noteOf(item));
    if(key==null)continue;
    const group=groups.get(key);
    if(!group)groups.set(key,[item]);
    else if(group.push(item)===2)stacks.push(group);
  }
  return stacks;
}

// Only the editor groups AIR heads. The motion planner still uses groundStacks.
const airHead=n=>n.kind==='air'||n.kind==='airhold';
const headNote=q=>q.n?.kind?q.n:q.p;
const target=n=>n.airAction?.targetX??n.targetX??(n.l+n.r+1)/2;
export function sameStack(a,b){
  if(a.ms!==b.ms)return false;
  if(airHead(a))return airHead(b)&&(
    (a.l!=null&&a.r!=null&&a.l===b.l&&a.r===b.r)||target(a)===target(b));
  const key=groundKey(a);
  return key!=null&&key===groundKey(b);
}

export function stackHeads(heads){
  const stacks=groundStacks(heads,q=>q.p);
  const airByTime=new Map();
  for(const q of heads){
    if(!airHead(q.p))continue;
    const groups=airByTime.get(q.p.ms)??[];
    const group=groups.find(a=>sameStack(headNote(a[0]),headNote(q)));
    if(!group)groups.push([q]);
    else if(group.push(q)===2)stacks.push(group);
    airByTime.set(q.p.ms,groups);
  }
  for(const stack of stacks)for(const q of stack)q.stack=stack;
  return stacks;
}

export function nextHead(head,after){
  if(!head?.stack||after==null)return head;
  const a=head.stack,i=a.findIndex(q=>q.n.eventIndex===after);
  return i<0?head:a[(i+a.length-1)%a.length];
}

export function labelAt(heads,x,y){
  return heads.findLast(q=>{
    const b=q.badgeBox;
    return b&&x>=b.left&&x<=b.right&&y>=b.top&&y<=b.bottom;
  });
}
