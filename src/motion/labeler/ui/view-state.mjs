import {MEASURES_PER_COL_OPTIONS, LAYOUT_CONST} from '../core/multicolumn-layout.mjs';
import {clamp} from '../core/interp.mjs';

export function isEditingText(target){
  return !!(target?.isContentEditable||target?.closest?.('input,textarea,select,[contenteditable]'));
}
export const VIEW_KEY='deepchuni-labeler-view-v1';
export const DEFAULT_VIEW_STATE=Object.freeze({
  viewMode:'multi',measuresPerCol:4,zoom:1,fitMode:true,singleScale:.19,
  hiSpeed:8,stageMarks:true,stageHud:true,stageScene:true,tapAirSameHand:true,volume:.8,muted:false,audioOffsetMs:0,
  wristCollapsed:false,wristHeight:224,asideWidth:388,overlay:false,scrollByChart:Object.freeze({})
});

function sanitize(data){
  const v={...DEFAULT_VIEW_STATE,scrollByChart:{}};
  if(!data||typeof data!=='object')return v;
  if(['multi','single','stage3d'].includes(data.viewMode))v.viewMode=data.viewMode;
  if(MEASURES_PER_COL_OPTIONS.includes(data.measuresPerCol))v.measuresPerCol=data.measuresPerCol;
  for(const k of ['fitMode','wristCollapsed','overlay','muted','stageMarks','stageHud','stageScene','tapAirSameHand'])if(typeof data[k]==='boolean')v[k]=data[k];
  for(const [k,min,max] of [['zoom',LAYOUT_CONST.MIN_ZOOM,LAYOUT_CONST.MAX_ZOOM],['singleScale',.045,1.5],
    ['hiSpeed',4,14],['volume',0,1],['audioOffsetMs',-500,500],['wristHeight',150,480],['asideWidth',310,500]]){
    if(Number.isFinite(data[k]))v[k]=clamp(data[k],min,max);
  }
  v.hiSpeed=Math.round(v.hiSpeed*4)/4;
  if(data.scrollByChart&&typeof data.scrollByChart==='object'){
    for(const [key,pos] of Object.entries(data.scrollByChart)){
      if(!/^[a-zA-Z0-9_-]{1,80}$/.test(key)||key==='__proto__'||!Number.isFinite(pos?.scrollX)||!Number.isFinite(pos?.scrollY))continue;
      rememberScroll(v,key,pos);
    }
  }
  return v;
}

export function rememberScroll(view,key,{scrollX,scrollY}){
  const cache=view.scrollByChart;
  delete cache[key];
  cache[key]={scrollX:Math.max(0,scrollX),scrollY:Math.max(0,scrollY)};
  const keys=Object.keys(cache);
  if(keys.length>30)delete cache[keys[0]];
}

let memory,timer;
export function loadViewState(){
  try{
    const storage=globalThis.localStorage;
    return sanitize(storage?JSON.parse(storage.getItem(VIEW_KEY)):memory);
  }catch(error){return sanitize(error instanceof SyntaxError?null:memory)}
}
export function saveViewState(view,debounce=false){
  clearTimeout(timer);
  if(debounce){
    timer=setTimeout(()=>saveViewState(view),180);
    return;
  }
  memory=sanitize(view);
  try{globalThis.localStorage?.setItem(VIEW_KEY,JSON.stringify(memory))}catch{/* Private browsing or quota exceeded. */}
}
