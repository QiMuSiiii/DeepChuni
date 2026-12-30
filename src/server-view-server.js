// Saving which server a player looks at, and which one a file belongs to. The choice itself is worked out in score-domain.js.
function cleanServerView(value){
 const plain=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
 const ids=v=>v===undefined||Array.isArray(v)&&v.length<=20&&v.every(id=>typeof id==='string'&&id.length>0&&id.length<=64)&&new Set(v).size===v.length;
 const setting=v=>{
  if(!plain(v)||!ids(v.order)||!ids(v.off)||!SERVER_MODES.includes(v.mode))throw new AppError('服务器设置无效');
  return {mode:v.mode,order:v.order||[],off:v.off||[],...v.quiet===true?{quiet:true}:{}};
 };
 if(!plain(value)||typeof value.view!=='string'||value.view.length>72||!plain(value.servers)||Object.keys(value.servers).length>20)throw new AppError('服务器设置无效');
 const servers={};
 for(const [key,v] of Object.entries(value.servers)){
  if(!GAME_SERVERS.includes(key)&&!/^source:[a-z0-9-]{1,64}$/.test(key))throw new AppError('服务器设置无效');
  servers[key]=setting(v);
 }
 return {view:value.view,servers,...(value.all?{all:setting(value.all)}:{}),...(GAME_SERVERS.includes(value.manual)?{manual:value.manual}:{}),...(value.asked===true?{asked:true}:{})};
}
// Before another source is bound: what is shown stays as it is, and the new source takes part by itself.
async function keepServerView(userId,env){
 const {activeSourceId,prefs}=await qq157ReadUserMeta(env.DB,userId),sig=personalSourceSig(prefs);
 if(prefs.serverView&&(prefs.serverView.sig||'')===sig)return;
 const sources=await qq157ListUserSources(env.DB,userId,activeSourceId);if(!sources.length)return;
 const state={...serverViewState(prefs,sources,activeSourceId),sig};
 await env.DB.prepare("UPDATE users SET preferences_json=json_set(COALESCE(preferences_json,'{}'),'$.serverView',json(?)) WHERE id=?").bind(JSON.stringify(state),userId).run();
}
// A file from before servers came in, or one kept apart, joins the server it is from, or leaves it again.
async function assignSourceServer(request,source,user,env){
 const server=(await body(request,1024)).server??null;
 if(server!==null&&!GAME_SERVERS.includes(server))throw new AppError('请选择服务器');
 if(!FILE_IMPORT_PROVIDERS.includes(source.provider))throw new AppError('只有文件导入的档案需要选择服务器');
 await keepServerView(user.id,env);
 // The plays that came with it are from the same server.
 await ensurePlayHistorySchema(env);
 await env.DB.batch([
  env.DB.prepare("UPDATE sources SET preferences=CASE WHEN ? IS NULL THEN json_remove(COALESCE(preferences,'{}'),'$._server') ELSE json_set(COALESCE(preferences,'{}'),'$._server',?) END WHERE id=? AND user_id=?").bind(server,server,source.id,user.id),
  env.DB.prepare("UPDATE play_imports SET server=? WHERE user_id=? AND source_id=? AND kind='file'").bind(server||'',user.id,source.id)
 ]);
 return {ok:true,server};
}
