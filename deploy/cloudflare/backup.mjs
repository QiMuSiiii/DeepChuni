const q=s=>'"'+s.replaceAll('"','""')+'"';
// D1 returns a BLOB as an array of its bytes.
const lit=v=>v==null?'NULL':typeof v==='number'?String(v):typeof v==='object'?"X'"+Buffer.from(v).toString('hex')+"'":"'"+String(v).replaceAll("'","''")+"'";
export async function cloudBackupFiles(env){
 const {results:schema}=await env.DB.prepare("SELECT type,name,sql FROM sqlite_master WHERE sql IS NOT NULL AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%' ORDER BY rowid").all();
 const lines=['PRAGMA foreign_keys=OFF;','BEGIN TRANSACTION;'];const counts={};
 for(const x of schema)if(x.type==='table')lines.push(x.sql+';');
 for(const x of schema){if(x.type!=='table')continue;let offset=0;counts[x.name]=0;const size=x.name==='sources'?3:x.name==='sample_charts'?5000:500;
  while(true){const {results:rows}=await env.DB.prepare('SELECT * FROM '+q(x.name)+' ORDER BY rowid LIMIT ? OFFSET ?').bind(size,offset).all();
   for(const row of rows)lines.push('INSERT INTO '+q(x.name)+'('+Object.keys(row).map(q).join(',')+') VALUES('+Object.values(row).map(lit).join(',')+');');
   counts[x.name]+=rows.length;offset+=rows.length;if(rows.length<size)break;
  }
 }
 for(const x of schema)if(x.type!=='table')lines.push(x.sql+';');lines.push('COMMIT;');
 return [{name:'chuni.sql',data:Buffer.from(lines.join('\n'))},{name:'encryption.key',data:Buffer.from(env.DATA_KEY)},
 {name:'manifest.json',data:Buffer.from(JSON.stringify({format:'SQLite SQL dump',exportedAt:new Date().toISOString(),counts,media:{store:env.SOCIAL_IMAGES?'private R2':'not bound',bucket:'deepchuni-social-images',prefix:'social100/',objectsIncluded:false,metadataIncluded:true}},null,2))},
 {name:'RESTORE.txt',data:Buffer.from('Restore chuni.sql to an empty SQLite database or Cloudflare D1. Preserve encryption.key as DATA_KEY. This archive contains private account data; keep it private.\nUploaded image metadata is included in SQL, but image bytes are stored separately in private R2 (deepchuni-social-images, social100/ prefix). Preserve or separately back up that bucket and rebind it as SOCIAL_IMAGES. Each image ID uses social100/{id}/full and social100/{id}/thumb. Do not enable public bucket access. Restoring SQL alone does not restore deleted R2 objects.')}];
}
