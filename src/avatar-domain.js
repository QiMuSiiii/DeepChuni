// Character catalogue filtering uses source metadata, never guessed game unlocks.
function avatarSearchText(value){return String(value??'').normalize('NFKC').toLocaleLowerCase().replace(/\s+/g,'');}
function filterAvatarLibrary(all,{search='',kind='',series='',label='',favoritesOnly=false,sort='recent'}={},favorites=new Set()){
 const terms=String(search).trim().split(/\s+/).map(avatarSearchText).filter(Boolean);
 const filtered=all.filter(a=>(!kind||a.kind===kind)&&(!series||a.series===series)&&(!label||a.label===label)&&(!favoritesOnly||favorites.has(a.id))&&terms.every(q=>avatarSearchText([a.name,a.gameId??'',a.id,a.seriesName,a.label,a.artist,...a.aliases||[]].join(' ')).includes(q)));
 const date=a=>{const p=/^(\d{4})[/-](\d{1,2})[/-](\d{1,2})$/.exec(a.release||'');return p?Number(p[1])*10000+Number(p[2])*100+Number(p[3]):0;};
 return filtered.sort((a,b)=>sort==='name'?a.name.localeCompare(b.name,'ja',{numeric:true}):sort==='id'?(a.gameId??Infinity)-(b.gameId??Infinity)||a.id.localeCompare(b.id):date(b)-date(a)||a.name.localeCompare(b.name,'ja',{numeric:true}));
}
function avatarLibraryPage(all,page=1,size=24){const pages=Math.max(1,Math.ceil(all.length/size)),current=Math.max(1,Math.min(pages,Math.floor(page)||1));return {items:all.slice((current-1)*size,current*size),page:current,pages,total:all.length};}
