import {DatabaseSync} from 'node:sqlite';
import {readFileSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
export function localDB(filename=':memory:'){
 if(filename!==':memory:')mkdirSync(resolve(filename,'..'),{recursive:true});
 const db=new DatabaseSync(filename);db.exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;');
 if(filename!==':memory:')db.exec('PRAGMA journal_mode=WAL;');
 db.exec('CREATE TABLE IF NOT EXISTS local_migrations(name TEXT PRIMARY KEY)');
 const journal=JSON.parse(readFileSync(new URL('../drizzle/meta/_journal.json',import.meta.url)));
 for(const {tag} of journal.entries){if(!db.prepare('SELECT 1 FROM local_migrations WHERE name=?').get(tag)){const sqlText=readFileSync(new URL('../drizzle/'+tag+'.sql',import.meta.url),'utf8');for(const chunk of sqlText.split('--> statement-breakpoint')){if(!chunk.trim())continue;try{db.exec(chunk);}catch(e){if(!/duplicate column name/i.test(String(e?.message||'')))throw e;}}db.prepare('INSERT INTO local_migrations(name) VALUES(?)').run(tag)}}
 const wrap=(sql,args=[])=>({bind:(...v)=>wrap(sql,v),first:async()=>db.prepare(sql).get(...args)||null,all:async()=>({results:db.prepare(sql).all(...args)}),run:async()=>({meta:{changes:Number(db.prepare(sql).run(...args).changes)}}),_sql:sql,_args:args});
 let lock=Promise.resolve();
 return {prepare:sql=>wrap(sql),batch:operations=>{const run=lock.then(async()=>{db.exec('BEGIN IMMEDIATE');try{const out=[];for(const operation of operations)out.push(await operation.run());db.exec('COMMIT');return out}catch(e){try{db.exec('ROLLBACK');}catch{}throw e}});lock=run.catch(()=>{});return run;},close:()=>db.close()};
}
