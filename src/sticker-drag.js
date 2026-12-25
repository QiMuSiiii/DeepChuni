// Moving, scaling and turning stickers by hand, for the card and the annual report.
// A sticker may hang over the edge or be larger than the picture. Some of it always stays inside, whatever its angle, so it can be taken hold of again.
function stickerWithin(x,y,w,h,angle,W,H){
 const a=angle*Math.PI/180,cos=Math.cos(a),sin=Math.sin(a),hw=w/2,hh=h/2,keep=Math.min(Math.min(W,H)*.08,hw,hh),clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
 const corners=[[-1,-1],[1,-1],[1,1],[-1,1]],turn=(u,v)=>[u*cos-v*sin,u*sin+v*cos],back=(dx,dy)=>[dx*cos+dy*sin,dy*cos-dx*sin];
 // Corners of the sticker on the picture, and corners of the area well inside the picture as seen from the sticker.
 const own=corners.map(([i,j])=>{const [dx,dy]=turn(i*hw,j*hh);return [x+dx,y+dy];}),area=corners.map(([i,j])=>back((i<0?keep:W-keep)-x,(j<0?keep:H-keep)-y));
 const beside=(list,k,min,max)=>list.every(p=>p[k]<min)||list.every(p=>p[k]>max);
 let shift=[0,0];
 // When the two do not touch, the shortest way back starts at one of these corners.
 if(beside(own,0,keep,W-keep)||beside(own,1,keep,H-keep)||beside(area,0,-hw,hw)||beside(area,1,-hh,hh))
  shift=[...own.map(([px,py])=>[clamp(px,keep,W-keep)-px,clamp(py,keep,H-keep)-py]),...area.map(([u,v])=>turn(u-clamp(u,-hw,hw),v-clamp(v,-hh,hh)))].sort((a,b)=>Math.hypot(...a)-Math.hypot(...b))[0];
 return [x+shift[0],y+shift[1]];
}
// Whole degrees within ±180 that snap to a quarter turn when they come close to one.
function stickerAngle(angle){
 const quarter=Math.round(angle/90)*90;if(Math.abs(angle-quarter)<4)angle=quarter;
 return Math.round(((angle+180)%360+360)%360-180);
}
// Where the two grips go, in screen pixels: just outside the right corners of the sticker, at most `edge` from the edge of the picture and never on each other.
function stickerGrips(x,y,w,h,angle,W,H,edge){
 const a=angle*Math.PI/180,cos=Math.cos(a),sin=Math.sin(a),hw=Math.max(18,w/2)+8,hh=Math.max(18,h/2)+8,clamp=(v,max)=>Math.min(max-edge,Math.max(edge,v));
 const at=v=>[clamp(x+hw*cos-v*sin,W),clamp(y+hw*sin+v*cos,H)],turn=at(hh),remove=at(-hh);
 if(Math.hypot(turn[0]-remove[0],turn[1]-remove[1])<30)remove[1]=turn[1]+(turn[1]>H/2?-30:30);
 return {turn,remove};
}
// What the pointers did since they went down. With `centre` the one pointer holds the grip; two pointers scale and turn as well as move.
function stickerGesture(was,now,centre){
 const pair=centre?[[centre,was[0]],[centre,now[0]]]:now.length>1?[was,now]:null,shift=k=>centre?0:now.reduce((sum,p,i)=>sum+p[k]-was[i][k],0)/now.length;
 const [a,b]=(pair||[]).map(([p,q])=>({size:Math.hypot(q.x-p.x,q.y-p.y)||1,angle:Math.atan2(q.y-p.y,q.x-p.x)}));
 return {dx:shift('x'),dy:shift('y'),scale:pair?b.size/a.size:1,angle:pair?(b.angle-a.angle)*180/Math.PI:0,turned:Boolean(pair)};
}
