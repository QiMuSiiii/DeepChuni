// Bounded IndexedDB cache for immutable catalogs, search dictionaries, and keyed player snapshots.
(function(){
 if(typeof indexedDB==='undefined'||typeof fetch!=='function')return;
 const DB_NAME='deepchuni-idb-v1',STORE='kv';
 let dbPromise=null;
 function openDB(){
  if(dbPromise)return dbPromise;
  dbPromise=new Promise((resolve,reject)=>{
   try{
    const req=indexedDB.open(DB_NAME,1);
    req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains(STORE))req.result.createObjectStore(STORE);};
    req.onsuccess=()=>resolve(req.result);
    req.onerror=()=>reject(req.error);
   }catch(e){reject(e);}
  }).catch(()=>{dbPromise=null;return null;});
  return dbPromise;
 }
 async function idbGet(key){
  try{
   const db=await openDB();if(!db)return null;
   return await new Promise(resolve=>{const tx=db.transaction(STORE,'readonly'),r=tx.objectStore(STORE).get(key);r.onsuccess=()=>resolve(r.result||null);r.onerror=()=>resolve(null);});
  }catch{return null;}
 }
 async function idbSet(key,val){
  try{
   const db=await openDB();if(!db)return;
   await new Promise(resolve=>{const tx=db.transaction(STORE,'readwrite');tx.objectStore(STORE).put(val,key);tx.oncomplete=()=>resolve();tx.onerror=()=>resolve();});
  }catch{}
 }
 window.idbCache105={
  get:idbGet,
  set:idbSet,
  async cachedSource(sourceMeta,fetcher){
   if(!sourceMeta?.id)return fetcher();
   const k=`source:${sourceMeta.id}:${sourceMeta.syncedAt||0}:${sourceMeta.sourceTag||'cn_arcade'}:${sourceMeta.scoreRevision??0}:${sourceMeta.prefSig||''}`;
   const hit=await idbGet(k);
   if(hit&&hit.data&&Date.now()-(hit.at||0)<86400000*7){
    return hit.data;
   }
   const fresh=await fetcher();
   const storeKey=fresh?.prefSig?`source:${sourceMeta.id}:${sourceMeta.syncedAt||0}:${sourceMeta.sourceTag||'cn_arcade'}:${fresh.scoreRevision??sourceMeta.scoreRevision??0}:${fresh.prefSig}`:k;
   if(fresh?.prefSig)sourceMeta.prefSig=fresh.prefSig;
   if(fresh?.scoreRevision!=null)sourceMeta.scoreRevision=fresh.scoreRevision;
   await idbSet(storeKey,{at:Date.now(),data:fresh});
   return fresh;
  },
  async invalidateSource(sourceId){
   try{
    const db=await openDB();if(!db)return;
    await new Promise(resolve=>{
     const tx=db.transaction(STORE,'readwrite'),st=tx.objectStore(STORE),req=st.getAllKeys();
     req.onsuccess=()=>{for(const k of req.result||[])if(typeof k==='string'&&k.startsWith('source:'+sourceId+':'))st.delete(k);};
     tx.oncomplete=()=>resolve();tx.onerror=()=>resolve();
    });
   }catch{}
  },
  async clearAllSources(){
   try{
    const db=await openDB();if(!db)return;
    await new Promise(resolve=>{
     const tx=db.transaction(STORE,'readwrite'),st=tx.objectStore(STORE),req=st.getAllKeys();
     req.onsuccess=()=>{for(const k of req.result||[])if(typeof k==='string'&&k.startsWith('source:'))st.delete(k);};
     tx.oncomplete=()=>resolve();tx.onerror=()=>resolve();
    });
   }catch{}
  }
 };
})();
