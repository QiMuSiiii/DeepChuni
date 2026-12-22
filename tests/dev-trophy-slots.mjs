import assert from 'node:assert/strict';
import worker from '../worker/index.js';
import {localDB} from '../scripts/local-db.mjs';

const DB=localDB();
const env={DB,DATA_KEY:'44'.repeat(32),DEV_SITE:'1',ENVIRONMENT:'test',ENABLE_DEV_CHALLENGES:'1'};
const base='https://dev-trophy-slots.test';
let cookie='';

async function req(url,method='GET',data=undefined,expectedStatus=200){
 const r=await worker.fetch(new Request(base+url,{
  method,
  headers:{Origin:base,Cookie:cookie,'Content-Type':'application/json'},
  body:data===undefined?undefined:JSON.stringify(data)
 }),env);
 const out=await r.json();
 assert.equal(r.status,expectedStatus,`[${method} ${url}] ${r.status}: ${JSON.stringify(out)}`);
 if(r.headers.has('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0];
 return out;
}

try{
 // 1. Register user and seed an OLD-style strict trigger (i.type = NEW.slot) to verify ensureCollectiblesSchema upgrades it cleanly!
 const {user}=await req('/api/auth/register','POST',{username:'dev_slots_user',password:'dev-slots-pass-1'},201);
 await DB.batch([
  DB.prepare(`CREATE TABLE IF NOT EXISTS dev_collectible_assets (id TEXT PRIMARY KEY, mime TEXT NOT NULL, thumb_mime TEXT, width INTEGER NOT NULL, height INTEGER NOT NULL, bytes INTEGER NOT NULL, created_at INTEGER NOT NULL)`),
  DB.prepare(`CREATE TABLE IF NOT EXISTS dev_collectible_items (id TEXT PRIMARY KEY, type TEXT NOT NULL, name TEXT NOT NULL, description TEXT NOT NULL DEFAULT '', asset_id TEXT, plate_tone TEXT, fx_preset TEXT NOT NULL DEFAULT 'none', rarity TEXT NOT NULL DEFAULT 'common', source_tag TEXT NOT NULL DEFAULT 'general', duplicate_refund INTEGER NOT NULL DEFAULT 0, status TEXT NOT NULL DEFAULT 'active', created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL)`),
  DB.prepare(`CREATE TABLE IF NOT EXISTS dev_user_collectibles (user_id TEXT NOT NULL, item_id TEXT NOT NULL, grant_key TEXT NOT NULL, reason TEXT NOT NULL, ref_id TEXT, acquired_at INTEGER NOT NULL, PRIMARY KEY(user_id,item_id))`),
  DB.prepare(`CREATE TABLE IF NOT EXISTS dev_user_equipment (user_id TEXT NOT NULL, slot TEXT NOT NULL, item_id TEXT NOT NULL, fx_enabled INTEGER NOT NULL DEFAULT 1, PRIMARY KEY(user_id,slot))`),
  DB.prepare(`CREATE TRIGGER IF NOT EXISTS trg_dev_user_equipment_before_insert BEFORE INSERT ON dev_user_equipment BEGIN SELECT RAISE(ABORT,'ITEM_NOT_OWNED') WHERE NOT EXISTS (SELECT 1 FROM dev_user_collectibles c JOIN dev_collectible_items i ON i.id=c.item_id WHERE c.user_id=NEW.user_id AND c.item_id=NEW.item_id AND i.type=NEW.slot); END`),
  DB.prepare(`CREATE TRIGGER IF NOT EXISTS trg_dev_user_equipment_before_update BEFORE UPDATE ON dev_user_equipment BEGIN SELECT RAISE(ABORT,'ITEM_NOT_OWNED') WHERE NOT EXISTS (SELECT 1 FROM dev_user_collectibles c JOIN dev_collectible_items i ON i.id=c.item_id WHERE c.user_id=NEW.user_id AND c.item_id=NEW.item_id AND i.type=NEW.slot); END`),
 ]);

 // Trigger schema migration via /api/collectibles/me
 await req('/api/collectibles/me');

 const now=Date.now();
 // Seed 3 owned site_trophy items, 1 unowned site_trophy, and 1 owned profile_badge
 await DB.batch([
  DB.prepare(`INSERT INTO dev_collectible_items(id,type,name,description,plate_tone,fx_preset,rarity,source_tag,status,created_at,updated_at) VALUES('t1','site_trophy','站内主称','【课题专属】挑战通关','rainbow','foil-sweep','epic','challenge_exclusive','active',?,?)`).bind(now,now),
  DB.prepare(`INSERT INTO dev_collectible_items(id,type,name,description,plate_tone,fx_preset,rarity,source_tag,status,created_at,updated_at) VALUES('t2','site_trophy','站内副称一','【隐藏彩蛋】彩蛋达成','gold','holo-prism','legendary','general','active',?,?)`).bind(now,now),
  DB.prepare(`INSERT INTO dev_collectible_items(id,type,name,description,plate_tone,fx_preset,rarity,source_tag,status,created_at,updated_at) VALUES('t3','site_trophy','站内副称二','常驻理论成就','platina','none','rare','general','active',?,?)`).bind(now,now),
  DB.prepare(`INSERT INTO dev_collectible_items(id,type,name,description,plate_tone,fx_preset,rarity,source_tag,status,created_at,updated_at) VALUES('t_unowned','site_trophy','未拥有称号','','silver','none','common','shop','active',?,?)`).bind(now,now),
  DB.prepare(`INSERT INTO dev_collectible_items(id,type,name,description,plate_tone,fx_preset,rarity,source_tag,status,created_at,updated_at) VALUES('b1','profile_badge','站内徽章','','gold','none','rare','shop','active',?,?)`).bind(now,now),
  DB.prepare(`INSERT INTO dev_user_collectibles(user_id,item_id,grant_key,reason,acquired_at) VALUES(?,'t1','g1','test',?)`).bind(user.id,now),
  DB.prepare(`INSERT INTO dev_user_collectibles(user_id,item_id,grant_key,reason,acquired_at) VALUES(?,'t2','g2','test',?)`).bind(user.id,now),
  DB.prepare(`INSERT INTO dev_user_collectibles(user_id,item_id,grant_key,reason,acquired_at) VALUES(?,'t3','g3','test',?)`).bind(user.id,now),
  DB.prepare(`INSERT INTO dev_user_collectibles(user_id,item_id,grant_key,reason,acquired_at) VALUES(?,'b1','g4','test',?)`).bind(user.id,now),
 ]);

 // 2. Equip mixed slots [null, 't2', null] -> works cleanly with upgraded SQLite triggers!
 const res1=await req('/api/collectibles/equip-trophies','POST',{slots:[null,'t2',null]});
 assert.equal(res1.equipped.site_trophy,null);
 assert.equal(res1.equipped.site_trophy_sub1?.id,'t2');
 assert.equal(res1.equipped.site_trophy_sub2,null);

 // 3. Equip all 3 distinct slots ['t1', 't2', 't3']
 const res2=await req('/api/collectibles/equip-trophies','POST',{slots:['t1','t2','t3']});
 assert.equal(res2.equipped.site_trophy?.id,'t1');
 assert.equal(res2.equipped.site_trophy_sub1?.id,'t2');
 assert.equal(res2.equipped.site_trophy_sub2?.id,'t3');

 // 4. Duplicate itemId across 2 slots must be rejected with 400
 const dupErr=await req('/api/collectibles/equip-trophies','POST',{slots:['t1','t1',null]},400);
 assert.match(dupErr.error,/不能同时佩戴/);

 // Single-slot equip duplicate must also be rejected with 400
 const singleDupErr=await req('/api/collectibles/equip','POST',{slot:'site_trophy_sub2',itemId:'t1'},400);
 assert.match(singleDupErr.error,/不能同时佩戴/);

 // 5. Unowned item or wrong type (profile_badge in site_trophy_sub1) must be rejected with 409
 await req('/api/collectibles/equip-trophies','POST',{slots:[null,'t_unowned',null]},409);
 await req('/api/collectibles/equip-trophies','POST',{slots:[null,'b1',null]},409);
 await req('/api/collectibles/equip','POST',{slot:'site_trophy_sub1',itemId:'b1'},409);

 // 6. Leaderboard publicCollectibleSlots strictly reads slot 0 (site_trophy) only!
 // Equip only sub1 ('t2'), clear slot 0 -> leaderboard must NOT display sub1 as primary site_trophy.
 await req('/api/collectibles/equip-trophies','POST',{slots:[null,'t2',null]});
 const pay={player:{name:'SlotPlayer',rating:16.8,trophy:{id:999901,name:'GameMain',color:'gold'}},scores:[{id:2652,level_index:3,score:1009000,full_combo:'alljustice'}],meta:{version:24500}};
 await DB.prepare(`INSERT INTO sources(id,user_id,provider,mode,friend_code,credentials,payload,preferences,summary_meta,synced_at) VALUES('s1',?,'lxns','oauth','11223344','',?,'{}',?,?)`)
  .bind(user.id,JSON.stringify(pay),JSON.stringify({player:pay.player,cnOp:110000,cnOpMax:120000,cnRating:16.8}),now).run();
 await DB.prepare(`UPDATE users SET active_source_id='s1' WHERE id=?`).bind(user.id).run();
 const lb1=await req('/api/leaderboard?type=op&localOnly=1');
 assert.equal(lb1.rows.length,1);
 assert.equal(lb1.rows[0].trophy,'GameMain');
 assert.equal(lb1.rows[0].equippedCollectibles?.site_trophy||null,null,'sub1 site trophy must NEVER hijack single-trophy leaderboard slot');

 // Now equip slot 0 ('t1') + sub1 ('t2') -> leaderboard sees only slot 0 ('t1')
 await req('/api/collectibles/equip-trophies','POST',{slots:['t1','t2',null]});
 await DB.prepare("DELETE FROM leaderboard_snapshots108 WHERE cache_key LIKE 'lb:%'").run();
 const lb2=await req('/api/leaderboard?type=op&localOnly=1');
 assert.equal(lb2.rows[0].equippedCollectibles?.site_trophy?.id,'t1','slot 0 site trophy shown on leaderboard');
 assert.equal('site_trophy_sub1' in (lb2.rows[0].equippedCollectibles||{}),false,'sub slots are never exposed to single-trophy leaderboard');

 // 7. Clear all 3 slots
 const resClear=await req('/api/collectibles/equip-trophies','POST',{slots:[null,null,null]});
 assert.equal(resClear.equipped.site_trophy,null);
 assert.equal(resClear.equipped.site_trophy_sub1,null);
 assert.equal(resClear.equipped.site_trophy_sub2,null);

 console.log('PASS dev-trophy-slots: 3-slot SQLite trigger upgrade, atomic batch equip, dedupe, ownership/type guard, leaderboard slot-0 isolation.');
}finally{
 DB.close();
}
