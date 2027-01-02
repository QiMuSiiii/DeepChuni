// Runs in the page: shows these sources, put together in this order, by the settings of the server they belong to or, when
// there are several, of 综合. One id alone is that source by itself. 'manual' stands for the entered scores.
export const showSources=(page,order,mode='best')=>page.evaluate(([order,mode])=>{
 const groups=serverGroups(cloudSources),homes=[...new Set(order.filter(id=>id!=='manual').map(serverOfSource))],view=homes.length>1?'all':homes[0]||personalChoice().view;
 const pool=[...(view==='all'?cloudSources.map(s=>s.id):groups[view]),'manual'],set={mode,order,off:pool.filter(id=>!order.includes(id))},state=serverState();
 if(view==='all')state.all=set;else state.servers[view]=set;
 return saveServerView({...state,view});
},[order,mode]);
