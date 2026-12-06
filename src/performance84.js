// Capture filter controls once per synchronous render, not once per chart.
// Outside a render, the original live predicate still observes current inputs.
let renderFilter84=null,renderBounds84=null;
const liveListFilter84=listFilter,liveCategory84=matchesCategory;
listFilter=function(row){return renderFilter84?renderFilter84(row):liveListFilter84(row);};
matchesCategory=function(row,filter){
 if(!renderBounds84)return liveCategory84(row,filter);
 const [min,max]=renderBounds84;
 return baseCategoryMatches(row,filter)&&(!(min||max)||Number.isFinite(row.constant))&&(!min||row.constant>=Number(min))&&(!max||row.constant<=Number(max));
};
const renderBefore84=render;
render=function(){
 const previous=renderFilter84,bounds=renderBounds84,pool=typeof progressPool104==='undefined'?null:progressPool104;
 if(typeof progressPool104!=='undefined')progressPool104={rows:null,pool:null};
 renderFilter84=snapshotRecordPredicate();renderBounds84=[$('#minConstant')?.value,$('#maxConstant')?.value];
 try{return renderBefore84();}finally{renderFilter84=previous;renderBounds84=bounds;if(typeof progressPool104!=='undefined')progressPool104=pool;if(typeof scheduleSearchWarm104==='function')scheduleSearchWarm104();}
};
// Tab changes alternate the base and query catalogues. Retain both row sets while
// the player, manual scores, correction revision, locks and release minute match.
let rowSets84=new WeakMap(),rowOwner84=null,rowScores84=null,rowManual84=null,rowStamp84='';
const setRowsBefore84=setRows;
setRows=function(){
 const stamp=analysisContextKey();
 if(rowOwner84!==current||rowScores84!==current?.scores||rowManual84!==manualScores||rowStamp84!==stamp){rowSets84=new WeakMap();rowOwner84=current;rowScores84=current?.scores;rowManual84=manualScores;rowStamp84=stamp;}
 const cached=catalog&&rowSets84.get(catalog);
 if(cached){rows=cached.rows;b50Selection=cached.b50;bestKeys=cached.keys;officialBests=cached.official;return;}
 setRowsBefore84();if(catalog)rowSets84.set(catalog,{rows,b50:b50Selection,keys:bestKeys,official:officialBests});
};
