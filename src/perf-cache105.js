// IndexedDB cache for catalogs, dictionaries and player snapshots.
// Static data has one entry per request path: `api:<path>` holds the body, `api-meta:<path>` its ETag, the state it
// was last confirmed for, and when it was used. Until v375 the app revision was part of the key (`static:…`), so
// every release stored another copy.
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
   await new Promise(resolve=>{const tx=db.transaction(STORE,'readwrite');tx.objectStore(STORE).put(val,key);tx.oncomplete=tx.onerror=tx.onabort=()=>resolve();});
  }catch{}
 }
 // One transaction for body and metadata, so that tabs never see a mix of two versions.
 async function staticTx(mode,run){
  try{
   const db=await openDB();if(!db)return null;
   return await new Promise(resolve=>{let result=null;const tx=db.transaction(STORE,mode);tx.oncomplete=()=>resolve(result);tx.onerror=tx.onabort=()=>resolve(null);run(tx.objectStore(STORE),value=>{result=value;});});
  }catch{return null;}
 }
 const STATIC_UNUSED_MS=30*86400000,prefixRange=prefix=>IDBKeyRange.bound(prefix,prefix+'\uffff');
 window.idbCache105={
  get:idbGet,
  set:idbSet,
  async readStatic(path){
   let meta,data;
   await staticTx('readonly',store=>{store.get('api-meta:'+path).onsuccess=e=>{meta=e.target.result;};store.get('api:'+path).onsuccess=e=>{data=e.target.result;};});
   return meta&&data?{meta,data}:null;
  },
  writeStatic:(path,meta,data)=>staticTx('readwrite',store=>{store.put(data,'api:'+path);store.put(meta,'api-meta:'+path);}),
  // The stored body still has this ETag: update its metadata, unless another tab has replaced it meanwhile.
  confirmStatic:(path,meta)=>staticTx('readwrite',store=>{store.get('api-meta:'+path).onsuccess=e=>{if(e.target.result?.etag===meta.etag)store.put(meta,'api-meta:'+path);};}),
  // Player snapshots (`source:…`) are not touched here.
  pruneStatic:(now=Date.now())=>staticTx('readwrite',store=>{
   store.delete(prefixRange('static:'));
   store.openCursor(prefixRange('api-meta:')).onsuccess=e=>{
    const cursor=e.target.result;if(!cursor)return;
    if(!(now-cursor.value?.usedAt<STATIC_UNUSED_MS)){store.delete('api:'+cursor.key.slice(9));cursor.delete();}
    cursor.continue();
   };
  }),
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
   // Snapshots of this source from earlier syncs can never match again.
   const prefix=`source:${sourceMeta.id}:`,syncedAt=Number(sourceMeta.syncedAt||0);
   await staticTx('readwrite',store=>{
    store.put({at:Date.now(),data:fresh},storeKey);
    store.getAllKeys(prefixRange(prefix)).onsuccess=e=>{for(const old of e.target.result)if(Number(old.slice(prefix.length).split(':')[0])<syncedAt)store.delete(old);};
   });
   return fresh;
  },
  async invalidateSource(sourceId){
   try{
    const db=await openDB();if(!db)return;
    await new Promise(resolve=>{
     const tx=db.transaction(STORE,'readwrite'),st=tx.objectStore(STORE),req=st.getAllKeys();
     req.onsuccess=()=>{for(const k of req.result||[])if(typeof k==='string'&&k.startsWith('source:'+sourceId+':'))st.delete(k);};
     tx.oncomplete=tx.onerror=tx.onabort=()=>resolve();
    });
   }catch{}
  },
  async clearAllSources(){
   try{
    const db=await openDB();if(!db)return;
    await new Promise(resolve=>{
     const tx=db.transaction(STORE,'readwrite'),st=tx.objectStore(STORE),req=st.getAllKeys();
     req.onsuccess=()=>{for(const k of req.result||[])if(typeof k==='string'&&k.startsWith('source:'))st.delete(k);};
     tx.oncomplete=tx.onerror=tx.onabort=()=>resolve();
    });
   }catch{}
  }
 };
 // Older tabs may still write `static:` entries, so check on every visit, once the page has settled.
 window.addEventListener('load',()=>setTimeout(()=>{const run=()=>window.idbCache105.pruneStatic();typeof requestIdleCallback==='function'?requestIdleCallback(run,{timeout:5000}):run();},4000),{once:true});
})();
