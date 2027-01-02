// Activity & Shop economy. All changes to a balance originate from an immutable ledger row.
const DEV_ECONOMY_READY=new WeakSet();
const DEV_SITE_TROPHY_SLOTS=['site_trophy','site_trophy_sub1','site_trophy_sub2'];
const DEV_EQUIP_SLOTS=[...DEV_SITE_TROPHY_SLOTS,'avatar','avatar_frame','profile_badge'];
const DEV_ITEM_TYPES=['site_trophy','avatar','avatar_frame','profile_badge','profile_card_bg','card_sticker'];
const DEV_FX=['none','foil-sweep','gilded-bevel','holo-prism','star-glint','course-crest'];
const DEV_TONES=['normal','copper','silver','gold','platina','rainbow','ultima'];
const XMAS_PLATE_TONE_RE=/^xmas-(prism-snow|rosegold-bell|mithril-pine|crimson-holly|aurora-sleigh)-[1-6]$/;
const SHOP_PLATE_TONE_RE=/^shop-(?:cg|gm)-(?:0[1-9]|[12][0-9]|30)$/;
const isValidPlateTone=tone=>typeof tone==='string'&&(DEV_TONES.includes(tone)||XMAS_PLATE_TONE_RE.test(tone)||SHOP_PLATE_TONE_RE.test(tone));
const DEV_RARITIES=['common','rare','epic','legendary','limited'];
const DEV_ITEM_SOURCES=['challenge_exclusive','shop','event','general'];
// Coins for one check-in: a random whole number in this range, with the line shown for each amount.
const DAILY_CHECKIN_MIN=2,DAILY_CHECKIN_MAX=6;
// Every CHECKIN_STREAK_DAYS consecutive days add a fixed bonus; missing a day starts again from one.
const CHECKIN_STREAK_DAYS=7,CHECKIN_STREAK_BONUS=6;
const DAILY_CHECKIN_LUCK={2:'手气一般',3:'小有收获',4:'手气不错',5:'手气很好',6:'手气爆棚，抽到最多啦'};
const PRESET_XMAS_TIERS=[
 {fx:'foil-sweep',rarity:'common',label:'1档 · S 浅色霜华'},
 {fx:'gilded-bevel',rarity:'common',label:'2档 · SS 本色釉彩'},
 {fx:'gilded-bevel',rarity:'rare',label:'3档 · SSS 深色鎏影'},
 {fx:'foil-sweep',rarity:'rare',label:'4档 · SSS+ 鎏金御境'},
 {fx:'star-glint',rarity:'epic',label:'5档 · 2 AJ 珠光贝母'},
 {fx:'holo-prism',rarity:'legendary',label:'6档 · 全 AJ 殿堂虹彩'}
];
const PRESET_XMAS_TROPHIES=[
 ['prism-snow','星穹雪晶',['初雪降落时','橱窗里的雪花球','冰晶折射的圣夜','星穹降雪时刻','琉璃雪殿的回响','圣夜星穹·万晶同辉']],
 ['rosegold-bell','瑰金圣钟',['晚风里的铃铛','金色丝带系礼盒','烛火映照圣堂','瑰金星盘报佳音','子夜十二声圣钟','伯利恒星·圣颂终章']],
 ['mithril-pine','秘银冬松',['踏雪入冬林','松枝上的银霜','寒夜极渊松影','秘银雪脊行者','冻星划破极夜','冬至秘银·霜刃绝巅']],
 ['crimson-holly','绯曜碎晶',['炉火边的新乐谱','绯红冬青绕门环','炽夜红绒华尔兹','绯曜碎晶狂想曲','红莲圣夜终幕前','绯曜圣夜·烬火称王']],
 ['aurora-sleigh','极光圣翼',['极夜初现微光','驯鹿踏过星轨','极光漫过雪原','圣夜流光之翼','全息极夜协奏曲','极光圣翼·圣夜传说']]
].flatMap(([styleId,styleName,names],sIdx)=>names.map((name,tIdx)=>{
 const tier=tIdx+1,meta=PRESET_XMAS_TIERS[tIdx],ts=1735000000000+(30-(sIdx*6+tIdx));
 const xmasKey=`xmas-${styleId}-${tier}`;
 return {
  id:xmasKey,
  name,
  description:`【圣诞限定·${styleName}】${meta.label}`,
  plateTone:xmasKey,
  fxPreset:meta.fx,
  rarity:meta.rarity,
  ts
 };
}));

export function isActivityEconomyEnabled(env){
 return String(env?.ACTIVITY_ECONOMY??'').trim()!=='0';
}

export function isDevEconomyEnabled(env){
 const modes=[env?.ENVIRONMENT,env?.NODE_ENV].map(v=>String(v||'').trim().toLowerCase());
 if(modes.includes('test')&&env?.ENABLE_DEV_CHALLENGES==='1')return true;
 return !modes.includes('production')&&env?.DEV_SITE==='1';
}

async function ensureCollectiblesSchema(env){
 if(!isActivityEconomyEnabled(env))return;
 const db=requireDB(env);
 if(DEV_ECONOMY_READY.has(db))return;
 const statements=[
  `CREATE TABLE IF NOT EXISTS dev_economy_config (
   id INTEGER PRIMARY KEY CHECK(id=1), currency_name TEXT NOT NULL)`,
  "INSERT OR IGNORE INTO dev_economy_config VALUES(1,'企鹅币')",
  `CREATE TABLE IF NOT EXISTS dev_collectible_assets (
   id TEXT PRIMARY KEY, mime TEXT NOT NULL, thumb_mime TEXT, width INTEGER NOT NULL,
   height INTEGER NOT NULL, bytes INTEGER NOT NULL, created_at INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS dev_collectible_items (
   id TEXT PRIMARY KEY, type TEXT NOT NULL, name TEXT NOT NULL, description TEXT NOT NULL DEFAULT '',
   asset_id TEXT REFERENCES dev_collectible_assets(id), plate_tone TEXT, fx_preset TEXT NOT NULL DEFAULT 'none',
   rarity TEXT NOT NULL DEFAULT 'common', source_tag TEXT NOT NULL DEFAULT 'general',
   duplicate_refund INTEGER NOT NULL DEFAULT 0 CHECK(duplicate_refund>=0), status TEXT NOT NULL DEFAULT 'active',
   created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS dev_user_collectibles (
   user_id TEXT NOT NULL, item_id TEXT NOT NULL REFERENCES dev_collectible_items(id),
   grant_key TEXT NOT NULL, reason TEXT NOT NULL, ref_id TEXT, acquired_at INTEGER NOT NULL,
   PRIMARY KEY(user_id,item_id))`,
  `CREATE TABLE IF NOT EXISTS dev_user_equipment (
   user_id TEXT NOT NULL, slot TEXT NOT NULL, item_id TEXT NOT NULL, fx_enabled INTEGER NOT NULL DEFAULT 1,
   PRIMARY KEY(user_id,slot), FOREIGN KEY(user_id,item_id) REFERENCES dev_user_collectibles(user_id,item_id))`,
  `CREATE TABLE IF NOT EXISTS dev_currency_accounts (
   user_id TEXT PRIMARY KEY, balance INTEGER NOT NULL DEFAULT 0 CHECK(balance >= 0))`,
  `CREATE TABLE IF NOT EXISTS dev_currency_ledger (
   id INTEGER PRIMARY KEY, user_id TEXT NOT NULL, delta INTEGER NOT NULL, reason TEXT NOT NULL,
   ref_id TEXT, idem_key TEXT NOT NULL UNIQUE, created_at INTEGER NOT NULL, operation_id TEXT)`,
  'CREATE INDEX IF NOT EXISTS idx_dev_ledger_user ON dev_currency_ledger(user_id,id DESC)',
  'CREATE INDEX IF NOT EXISTS idx_dev_ledger_op ON dev_currency_ledger(operation_id)',
  'CREATE INDEX IF NOT EXISTS idx_dev_ledger_reason_ref ON dev_currency_ledger(reason,ref_id)',
  `CREATE TABLE IF NOT EXISTS dev_shop_listings (
   id TEXT PRIMARY KEY, item_id TEXT NOT NULL REFERENCES dev_collectible_items(id),
   price INTEGER NOT NULL CHECK(price>=0), stock INTEGER CHECK(stock IS NULL OR stock >= 0),
   starts_at INTEGER, ends_at INTEGER, active INTEGER NOT NULL DEFAULT 1, sort_order INTEGER NOT NULL DEFAULT 0,
   created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS dev_shop_orders (
   id TEXT PRIMARY KEY, request_key TEXT NOT NULL UNIQUE, user_id TEXT NOT NULL,
   listing_id TEXT NOT NULL REFERENCES dev_shop_listings(id), item_id TEXT NOT NULL REFERENCES dev_collectible_items(id),
   price INTEGER NOT NULL, created_at INTEGER NOT NULL, UNIQUE(user_id, listing_id))`,
  'CREATE INDEX IF NOT EXISTS idx_dev_orders_listing ON dev_shop_orders(listing_id)',
  `CREATE TRIGGER IF NOT EXISTS trg_dev_currency_ledger_after_insert AFTER INSERT ON dev_currency_ledger BEGIN
   SELECT RAISE(ABORT,'INSUFFICIENT_BALANCE') WHERE
    COALESCE((SELECT balance FROM dev_currency_accounts WHERE user_id=NEW.user_id),0)+NEW.delta<0;
   INSERT INTO dev_currency_accounts(user_id,balance) VALUES(NEW.user_id,0) ON CONFLICT(user_id) DO NOTHING;
   UPDATE dev_currency_accounts SET balance=balance+NEW.delta WHERE user_id=NEW.user_id;
  END`,
  ...['update','delete'].map(action=>`CREATE TRIGGER IF NOT EXISTS trg_dev_currency_ledger_no_${action}
   BEFORE ${action} ON dev_currency_ledger BEGIN SELECT RAISE(ABORT,'LEDGER_IMMUTABLE'); END`),
  `CREATE TRIGGER IF NOT EXISTS trg_dev_shop_orders_before_insert BEFORE INSERT ON dev_shop_orders BEGIN
   SELECT RAISE(ABORT,'LISTING_INACTIVE') WHERE NOT EXISTS (
    SELECT 1 FROM dev_shop_listings l JOIN dev_collectible_items i ON i.id=l.item_id
    WHERE l.id=NEW.listing_id AND l.item_id=NEW.item_id AND l.price=NEW.price AND l.active=1 AND i.status='active'
     AND (l.starts_at IS NULL OR l.starts_at<=NEW.created_at) AND (l.ends_at IS NULL OR l.ends_at>=NEW.created_at));
   SELECT RAISE(ABORT,'ALREADY_OWNED') WHERE EXISTS (
    SELECT 1 FROM dev_user_collectibles WHERE user_id=NEW.user_id AND item_id=NEW.item_id);
   SELECT RAISE(ABORT,'OUT_OF_STOCK') WHERE EXISTS (
    SELECT 1 FROM dev_shop_listings WHERE id=NEW.listing_id AND stock<=0);
  END`,
  // Also covers existing databases whose order trigger only decrements stock.
  `CREATE TRIGGER IF NOT EXISTS trg_dev_stock_revision AFTER UPDATE OF stock ON dev_shop_listings
   WHEN NEW.stock IS NOT OLD.stock AND NEW.updated_at<=OLD.updated_at BEGIN
    UPDATE dev_shop_listings SET updated_at=OLD.updated_at+1 WHERE id=NEW.id;
   END`,
  `CREATE TRIGGER IF NOT EXISTS trg_dev_shop_orders_after_insert AFTER INSERT ON dev_shop_orders BEGIN
   UPDATE dev_shop_listings SET stock=stock-1 WHERE id=NEW.listing_id AND stock IS NOT NULL;
  END`,
  ...['insert','update'].flatMap(action=>[
   `DROP TRIGGER IF EXISTS trg_dev_user_equipment_before_${action}`,
   `CREATE TRIGGER trg_dev_user_equipment_before_${action}
   BEFORE ${action} ON dev_user_equipment BEGIN
    SELECT RAISE(ABORT,'ITEM_NOT_OWNED') WHERE NOT EXISTS (
     SELECT 1 FROM dev_user_collectibles c JOIN dev_collectible_items i ON i.id=c.item_id
     WHERE c.user_id=NEW.user_id AND c.item_id=NEW.item_id
      AND i.status='active'
      AND i.type=CASE WHEN NEW.slot IN ('site_trophy','site_trophy_sub1','site_trophy_sub2') THEN 'site_trophy' ELSE NEW.slot END);
   END`
  ])
 ];
 await db.batch(statements.map(sql=>db.prepare(sql)));
 // Pre-seed the 30 Xmas studio trophies into the admin vault only (never listed in shop, challenges, or user inventory).
 await db.batch(PRESET_XMAS_TROPHIES.map(item=>db.prepare(
  `INSERT OR IGNORE INTO dev_collectible_items(id,type,name,description,asset_id,plate_tone,fx_preset,rarity,source_tag,duplicate_refund,status,created_at,updated_at)
   VALUES(?,'site_trophy',?,?,NULL,?,?,?,'challenge_exclusive',0,'active',?,?)`
 ).bind(item.id,item.name,item.description,item.plateTone,item.fxPreset,item.rarity,item.ts,item.ts)));
 DEV_ECONOMY_READY.add(db);
}

function devEconomyInt(value,min=0,max=100000000){
 if(!['number','string'].includes(typeof value)||String(value).trim()===''||!Number.isSafeInteger(+value)||+value<min||+value>max)
  throw new AppError('数值无效或超出范围',400);
 return +value;
}

const DEV_ITEM_SQL='SELECT i.*,a.mime FROM dev_collectible_items i LEFT JOIN dev_collectible_assets a ON a.id=i.asset_id';
function devCollectibleItem(r){
 const assetUrl=r.asset_id?'/api/collectibles/asset/'+r.asset_id:null;
 return {id:r.id,type:r.type,name:r.name,description:r.description,assetId:r.asset_id,assetUrl,
  thumbUrl:assetUrl?assetUrl+'?thumb=1':null,mime:r.mime??null,plateTone:r.plate_tone,fxPreset:r.fx_preset,
  rarity:r.rarity,sourceTag:r.source_tag,duplicateRefund:r.duplicate_refund,status:r.status,createdAt:r.created_at,updatedAt:r.updated_at};
}

async function devVaultItems(env,ids=null){
 if(!isActivityEconomyEnabled(env)||ids?.length===0)return [];
 await ensureCollectiblesSchema(env);
 const query=ids?env.DB.prepare(DEV_ITEM_SQL+' WHERE i.id IN (SELECT value FROM json_each(?))').bind(JSON.stringify(ids))
  :env.DB.prepare(DEV_ITEM_SQL+' ORDER BY i.created_at DESC');
 return (await query.all()).results.map(devCollectibleItem);
}

async function hydrateEquippedCollectibles(userIds,env){
 const map=new Map();
 if(!isActivityEconomyEnabled(env))return map;
 for(const id of userIds)if(id)map.set(id,Object.fromEntries(DEV_EQUIP_SLOTS.map(slot=>[slot,null])));
 if(!map.size)return map;
 await ensureCollectiblesSchema(env);
 const rows=await env.DB.prepare(`SELECT e.user_id,e.slot,e.fx_enabled,i.*,a.mime FROM dev_user_equipment e
  JOIN dev_collectible_items i ON i.id=e.item_id LEFT JOIN dev_collectible_assets a ON a.id=i.asset_id
  WHERE e.user_id IN (SELECT value FROM json_each(?))`).bind(JSON.stringify([...map.keys()])).all();
 for(const r of rows.results){
  const {id,type,name,assetUrl,plateTone,fxPreset,rarity}=devCollectibleItem(r);
  map.get(r.user_id)[r.slot]={id,type,name,assetUrl,plateTone,fxPreset,rarity,fxEnabled:!!r.fx_enabled};
 }
 return map;
}

async function getUserDevEconomy(userId,env){
 if(!isActivityEconomyEnabled(env))return null;
 await ensureCollectiblesSchema(env);
 const [summary,map]=await Promise.all([
  env.DB.prepare(`SELECT currency_name AS currencyName,
   COALESCE((SELECT balance FROM dev_currency_accounts WHERE user_id=?),0) AS balance,
   (SELECT COUNT(*) FROM dev_user_collectibles WHERE user_id=?) AS ownedCount
   FROM dev_economy_config WHERE id=1`).bind(userId??null,userId??null).first(),
  hydrateEquippedCollectibles([userId],env)
 ]);
 return {...summary,equipped:map.get(userId)||{}};
}

function devEconomyDay(now=Date.now()){
 return new Date(now+28800000).toISOString().slice(0,10);
}

function rollDailyCheckinReward(){
 const roll=crypto.getRandomValues(new Uint32Array(1))[0]/4294967296;
 return DAILY_CHECKIN_MIN+Math.floor(roll*(DAILY_CHECKIN_MAX-DAILY_CHECKIN_MIN+1));
}

// Number of consecutive check-in days ending on a given day. Takes (user id, day); walks back one unique-key lookup per day.
const CHECKIN_STREAK_SQL=`(WITH RECURSIVE p(uid,day) AS (SELECT ?,?),run(day) AS (
  SELECT day FROM p WHERE EXISTS(SELECT 1 FROM dev_currency_ledger WHERE idem_key='daily:'||p.uid||':'||p.day||':daily_checkin')
  UNION ALL SELECT date(run.day,'-1 day') FROM run,p WHERE EXISTS(SELECT 1 FROM dev_currency_ledger
   WHERE idem_key='daily:'||p.uid||':'||date(run.day,'-1 day')||':daily_checkin')) SELECT COUNT(*) FROM run)`;

// reward is what this player received today (null before checking in); rewardMin and rewardMax are the possible range.
// bonus is today's streak bonus (0 if none); streak still counts up to yesterday until today's check-in.
async function getDailyCheckinStatus(env,userId,now=Date.now()){
 const dayKey=devEconomyDay(now),rules={rewardMin:DAILY_CHECKIN_MIN,rewardMax:DAILY_CHECKIN_MAX,streakDays:CHECKIN_STREAK_DAYS,streakBonus:CHECKIN_STREAK_BONUS};
 if(!isActivityEconomyEnabled(env)||!userId)return {dayKey,checkedIn:false,reward:null,bonus:0,streak:0,...rules,checkedInAt:null};
 await ensureCollectiblesSchema(env);
 const idemKey='daily:'+userId+':'+dayKey+':daily_checkin';
 const row=await env.DB.prepare('SELECT delta,created_at FROM dev_currency_ledger WHERE idem_key=? LIMIT 1').bind(idemKey).first();
 const run=await env.DB.prepare(`SELECT ${CHECKIN_STREAK_SQL} AS streak,(SELECT delta FROM dev_currency_ledger WHERE idem_key=?) AS bonus`)
  .bind(userId,row?dayKey:devEconomyDay(now-86400000),'daily:'+userId+':'+dayKey+':daily_streak').first();
 return {dayKey,checkedIn:Boolean(row),reward:row?.delta??null,bonus:run.bonus??0,streak:run.streak,...rules,checkedInAt:row?.created_at??null};
}

async function claimDailyCheckin(env,userId,now=Date.now()){
 if(!isActivityEconomyEnabled(env))throw new AppError('接口不存在',404,'NOT_FOUND');
 if(!userId)throw new AppError('请先登录后再签到',401,'AUTH_REQUIRED');
 await ensureCollectiblesSchema(env);
 const dayKey=devEconomyDay(now);
 const idemKey='daily:'+userId+':'+dayKey+':daily_checkin';
 const [res]=await env.DB.batch([
  env.DB.prepare(`INSERT INTO dev_currency_ledger(user_id,delta,reason,ref_id,idem_key,created_at)
   VALUES(?,?,'daily_checkin',?,?,?) ON CONFLICT(idem_key) DO NOTHING`)
   .bind(userId,rollDailyCheckinReward(),dayKey,idemKey,now),
  env.DB.prepare(`INSERT INTO dev_currency_ledger(user_id,delta,reason,ref_id,idem_key,created_at)
   SELECT ?,?,'daily_streak',?,?,? WHERE ${CHECKIN_STREAK_SQL}%?=0 ON CONFLICT(idem_key) DO NOTHING`)
   .bind(userId,CHECKIN_STREAK_BONUS,dayKey,'daily:'+userId+':'+dayKey+':daily_streak',now,userId,dayKey,CHECKIN_STREAK_DAYS)
 ]);
 const claimed=Boolean(res.meta.changes);
 const [{currencyName,balance},status]=await Promise.all([
  getUserDevEconomy(userId,env),
  getDailyCheckinStatus(env,userId,now)
 ]);
 return {
  ok:true,
  claimed,
  alreadyCheckedIn:!claimed,
  ...status,
  awarded:claimed?status.reward:0,
  luck:claimed?DAILY_CHECKIN_LUCK[status.reward]:'',
  balance,
  currencyName
 };
}

// Position of the player's check-in among all check-ins of that day, in ledger order (rows are never deleted).
async function getDailyCheckinRank(env,userId,dayKey){
 const row=await env.DB.prepare(`SELECT COUNT(*) AS rank FROM dev_currency_ledger WHERE reason='daily_checkin' AND ref_id=?
  AND id<=(SELECT id FROM dev_currency_ledger WHERE idem_key=?)`)
  .bind(dayKey,'daily:'+userId+':'+dayKey+':daily_checkin').first();
 return Number(row?.rank)||0;
}

async function awardDailyChartleCoin(env,userId,dayKey){
 const amount=15;
 const res=await env.DB.prepare(`INSERT INTO dev_currency_ledger(user_id,delta,reason,ref_id,idem_key,created_at)
  VALUES(?,?,'daily_chartle',?,?,?) ON CONFLICT(idem_key) DO NOTHING`)
  .bind(userId,amount,dayKey,'daily:'+userId+':'+dayKey+':daily_chartle',Date.now()).run();
 return res.meta.changes?amount:0;
}

// A challenge supplies its own batch. Its fresh grant UUID guards every reward statement,
// so replaying a migrated or concurrent tier can update the wall but cannot mint rewards.
async function grantCollectiblesAndCurrency(env,{userId,grantKey,reason,refId=null,collectibleIds=[],currencyAmount=0},batch=null){
 if(!isActivityEconomyEnabled(env))return null;
 await ensureCollectiblesSchema(env);
 const db=env.DB,now=Date.now(),operationId=crypto.randomUUID(),ops=batch?.ops||[];
 const guard=batch?'EXISTS(SELECT 1 FROM dev_challenge_tier_grants WHERE id=?)':'1';
 const params=batch?[batch.grantId]:[];
 const ids=[...new Set(collectibleIds)],raw=JSON.stringify(ids);
 const ownedIndex=ops.length;
 if(ids.length){
  ops.push(db.prepare(`INSERT INTO dev_user_collectibles(user_id,item_id,grant_key,reason,ref_id,acquired_at)
   SELECT ?,value,?,?,?,? FROM json_each(?) WHERE ${guard}
   ON CONFLICT(user_id,item_id) DO NOTHING`).bind(userId,grantKey,reason,refId,now,raw,...params));
  ops.push(db.prepare(`INSERT INTO dev_currency_ledger(user_id,delta,reason,ref_id,idem_key,created_at,operation_id)
   SELECT ?,i.duplicate_refund,'duplicate_refund',?,?||i.id,?,? FROM dev_collectible_items i
   JOIN dev_user_collectibles c ON c.item_id=i.id AND c.user_id=?
   WHERE i.id IN (SELECT value FROM json_each(?)) AND c.grant_key<>? AND i.duplicate_refund>0 AND ${guard}
   ON CONFLICT(idem_key) DO NOTHING`).bind(userId,refId,'refund:'+grantKey+':',now,operationId,userId,raw,grantKey,...params));
 }
 if(currencyAmount>0)ops.push(db.prepare(`INSERT INTO dev_currency_ledger(user_id,delta,reason,ref_id,idem_key,created_at,operation_id)
  SELECT ?,?,?,?,?,?,? WHERE ${guard} ON CONFLICT(idem_key) DO NOTHING`)
  .bind(userId,devEconomyInt(currencyAmount),reason,refId,'reward:'+grantKey,now,operationId,...params));
 if(batch)return;
 const res=ops.length?await db.batch(ops):[];
 const [owned,totals]=await Promise.all([
  db.prepare(`SELECT i.*,a.mime,c.grant_key FROM dev_user_collectibles c JOIN dev_collectible_items i ON i.id=c.item_id
   LEFT JOIN dev_collectible_assets a ON a.id=i.asset_id WHERE user_id=? AND c.item_id IN (SELECT value FROM json_each(?))`).bind(userId,raw).all(),
  db.prepare(`SELECT COALESCE(SUM(delta),0) AS currencyDelta,COALESCE(SUM(CASE WHEN reason='duplicate_refund' THEN delta END),0) AS refundedCurrency,
   COALESCE((SELECT balance FROM dev_currency_accounts WHERE user_id=?),0) AS balance FROM dev_currency_ledger WHERE operation_id=?`).bind(userId,operationId).first()
 ]);
 const fresh=r=>res[ownedIndex]?.meta.changes&&r.grant_key===grantKey;
 return {grantedCollectibles:owned.results.filter(fresh).map(devCollectibleItem),alreadyOwnedIds:owned.results.filter(r=>!fresh(r)).map(r=>r.id),...totals};
}

const DEV_ASSET_LIMIT=2621440;
function validateCollectibleImage(data,declared=''){
 if(data.byteLength>DEV_ASSET_LIMIT)throw new AppError('图片不能超过 2.5 MB',413);
 const fail=()=>{throw new AppError('图片格式、尺寸或动画帧数无效',400);};
 const view=new DataView(data.buffer,data.byteOffset,data.byteLength);
 const tag=(pos,n)=>String.fromCharCode(...data.subarray(pos,pos+n));
 const u16=pos=>view.getUint16(pos,true);
 const u24=pos=>u16(pos)+(data[pos+2]<<16);
 let width,height,mime;
 if(data.length>=33&&tag(0,8)==='\x89PNG\r\n\x1a\n'&&view.getUint32(8)===13&&tag(12,4)==='IHDR'){
  mime='image/png';
  width=view.getUint32(16);
  height=view.getUint32(20);
  const depths={0:[1,2,4,8,16],2:[8,16],3:[1,2,4,8],4:[8,16],6:[8,16]};
  if(!depths[data[25]]?.includes(data[24])||data[26]||data[27]||data[28]>1)fail();
  let palette=false,imageBytes=0,ended=false,afterData=false;
  for(let p=33;p<data.length;){
   if(p+12>data.length)fail();
   const size=view.getUint32(p),type=tag(p+4,4);
   p+=12+size; // length, type, payload, CRC
   if(p>data.length||!/^[A-Za-z]{4}$/.test(type))fail();
   if(type==='IDAT'){
    if(afterData||data[25]===3&&!palette)fail();
    imageBytes+=size;
   }else if(type==='IEND'){
    if(size||p!==data.length)fail();
    ended=true;
   }else if(type==='PLTE'){
    if(palette||imageBytes||!size||size%3||size>768||[0,4].includes(data[25]))fail();
    palette=true;
   }else{
    if(/^[A-Z]/.test(type))fail();
    if(imageBytes)afterData=true;
   }
  }
  if(!ended||imageBytes<6)fail();
 }else if(data.length>=25&&tag(0,4)==='RIFF'&&tag(8,4)==='WEBP'){
  mime='image/webp';
  if(view.getUint32(4,true)+8!==data.length)fail();
  let animated=false,animationHeader=false,frames=0;
  function webpChunks(start,end,frame=null){
   let image=false;
   for(let p=start;p<end;){
    if(p+8>end)fail();
    const type=tag(p,4),size=view.getUint32(p+4,true),body=p+8;
    p=body+size+(size&1);
    if(p>end||(size&1)&&data[p-1]!==0)fail();
    if(type==='VP8X'){
     if(body!==20||size!==10||data[body]&0xc1||u24(body+1))fail();
     animated=!!(data[body]&2);
     width=u24(body+4)+1;
     height=u24(body+7)+1;
    }else if(type==='ANIM'){
     if(frame||!animated||animationHeader||size!==6)fail();
     animationHeader=true;
    }else if(type==='ANMF'){
     if(frame||!animationHeader||size<24||++frames>60)fail();
     const w=u24(body+6)+1,h=u24(body+9)+1;
     if(2*u24(body)+w>width||2*u24(body+3)+h>height)fail();
     webpChunks(body+16,body+size,{w,h});
    }else if(type==='VP8L'||type==='VP8 '){
     if(image||animated&&!frame)fail();
     let w,h;
     if(type==='VP8L'){
      if(size<=5||data[body]!==0x2f)fail();
      const bits=view.getUint32(body+1,true);
      if(bits>>>29)fail();
      w=(bits&16383)+1;
      h=((bits>>>14)&16383)+1;
     }else{
      if(size<=10||data[body]&1||tag(body+3,3)!=='\x9d\x01\x2a')fail();
      w=u16(body+6)&16383;
      h=u16(body+8)&16383;
     }
     if(frame?(w!==frame.w||h!==frame.h):width!=null&&(w!==width||h!==height))fail();
     if(!frame){width=w;height=h;}
     image=true;
    }else if(body===20)fail();
   }
   if(animated&&!frame ? frames===0 : !image)fail();
  }
  webpChunks(12,data.length);
 }else if(data.length>=14&&['GIF87a','GIF89a'].includes(tag(0,6))){
  mime='image/gif';
  width=u16(6);
  height=u16(8);
  const palette=flags=>(flags&128)?3*(2<<(flags&7)):0;
  let pos=13+palette(data[10]),frames=0;
  const skipBlocks=()=>{
   while(pos<data.length){
    const n=data[pos++];
    if(!n)return;
    pos+=n;
   }
   fail();
  };
  while(pos<data.length&&data[pos]!==0x3b){
   const marker=data[pos++];
   if(marker===0x21){
    pos++; // Extension label, then length-prefixed blocks (including graphic control).
   }else if(marker===0x2c){
    if(pos+10>data.length||++frames>60||width*height*frames>40000000)fail();
    const w=u16(pos+4),h=u16(pos+6);
    if(!w||!h||u16(pos)+w>width||u16(pos+2)+h>height)fail();
    pos+=9+palette(data[pos+8]);
    if(data[pos]<2||data[pos]>8||!data[pos+1])fail();
    pos++;
   }else fail();
   skipBlocks();
  }
  if(!frames||pos!==data.length-1||data[pos]!==0x3b)fail();
 }else fail();
 if(!width||!height||width>1600||height>1600||declared&&declared!=='application/octet-stream'&&declared!==mime)fail();
 return {data,mime,width,height,bytes:data.byteLength};
}

async function readCollectibleUpload(request){
 const type=(request.headers.get('Content-Type')||'').split(';')[0].toLowerCase();
 const decode=value=>{
  const match=typeof value==='string'&&/^data:(image\/(?:png|webp|gif));base64,/i.exec(value);
  if(!match)throw new AppError('请上传 PNG、WebP 或 GIF 图片');
  let bytes;
  try{bytes=Uint8Array.from(atob(value.slice(match[0].length)),c=>c.charCodeAt(0));}
  catch{throw new AppError('无效的图片编码');}
  return validateCollectibleImage(bytes,match[1].toLowerCase());
 };
 if(type==='application/json'){
  const b=await body(request,7000000);
  return [decode(b.dataUrl),b.thumbDataUrl?decode(b.thumbDataUrl):null];
 }
 const multipart=type==='multipart/form-data',limit=multipart?2*DEV_ASSET_LIMIT+16384:DEV_ASSET_LIMIT;
 if(!request.body)throw new AppError('缺少图片');
 let size=0;
 const reader=request.body.getReader(),chunks=[];
 while(true){
  const {value,done}=await reader.read();
  if(done)break;
  size+=value.byteLength;
  if(size>limit){await reader.cancel();throw new AppError('上传文件过大',413);}
  chunks.push(value);
 }
 const blob=new Blob(chunks,{type});
 const parse=async file=>{
  if(!file?.arrayBuffer)throw new AppError('缺少图片文件');
  return validateCollectibleImage(new Uint8Array(await file.arrayBuffer()),file.type);
 };
 if(!multipart)return [await parse(blob),null];
 let form;
 try{form=await new Response(blob,{headers:{'Content-Type':request.headers.get('Content-Type')}}).formData();}
 catch{throw new AppError('无效的上传表单');}
 const thumb=form.get('thumb')||form.get('thumbnail');
 return [await parse(form.get('file')||form.get('full')||form.get('image')),thumb?await parse(thumb):null];
}

function collectibleAssetKey(id,thumb=false){
 return 'collectible-asset/'+id+(thumb?'/thumb':'/full');
}

async function cleanupCollectibleAssets(env,assetId=null){
 if(!isActivityEconomyEnabled(env)||!env.SOCIAL_IMAGES)return;
 const rows=await env.DB.prepare(`DELETE FROM dev_collectible_assets WHERE id IN (
  SELECT a.id FROM dev_collectible_assets a WHERE ${assetId?'a.id=?':'a.created_at<?'}
  AND NOT EXISTS(SELECT 1 FROM dev_collectible_items i WHERE i.asset_id=a.id) LIMIT 20) RETURNING id`)
  .bind(assetId||Date.now()-86400000).all();
 for(const {id} of rows.results)await Promise.allSettled([false,true].map(t=>env.SOCIAL_IMAGES.delete(collectibleAssetKey(id,t))));
}

async function uploadCollectibleAsset(request,env){
 const bucket=env.SOCIAL_IMAGES;
 if(!bucket){
  console.error('collectibles.asset_save_failed',{stage:'storage_unavailable'});
  throw new AppError('图片存储暂未就绪',503,'ASSET_SAVE_FAILED');
 }
 const [full,thumb]=await readCollectibleUpload(request);
 const assetId=crypto.randomUUID(),assetUrl='/api/collectibles/asset/'+assetId;
 const {mime,width,height,bytes}=full;
 let stage='storage';
 try{
  for(const img of [full,thumb])if(img)await bucket.put(collectibleAssetKey(assetId,img===thumb),img.data,{httpMetadata:{contentType:img.mime}});
  stage='metadata';
  await env.DB.prepare('INSERT INTO dev_collectible_assets(id,mime,thumb_mime,width,height,bytes,created_at) VALUES(?,?,?,?,?,?,?)')
   .bind(assetId,mime,thumb?.mime||null,width,height,bytes,Date.now()).run();
 }catch{
  console.error('collectibles.asset_save_failed',{stage,assetId});
  await Promise.allSettled([false,true].map(async t=>bucket.delete(collectibleAssetKey(assetId,t))));
  throw new AppError('图片保存失败',502,'ASSET_SAVE_FAILED');
 }
 await cleanupCollectibleAssets(env).catch(()=>{});
 return json({ok:true,assetId,assetUrl,thumbUrl:assetUrl+'?thumb=1',mime,width,height,bytes},201);
}

async function serveCollectibleAsset(env,id,url){
 const row=await env.DB.prepare('SELECT mime,thumb_mime FROM dev_collectible_assets WHERE id=?').bind(id).first();
 const thumb=Boolean(row?.thumb_mime&&url.searchParams.get('thumb')==='1');
 const mime=thumb?row.thumb_mime:row?.mime;
 if(!['image/png','image/webp','image/gif'].includes(mime))throw new AppError('图片不存在',404);
 const obj=await env.SOCIAL_IMAGES?.get(collectibleAssetKey(id,thumb));
 if(!obj)throw new AppError('图片不存在',404);
 return new Response(obj.body??await obj.arrayBuffer(),{headers:{'Content-Type':mime,'Content-Security-Policy':"default-src 'none'; sandbox",
  'Cache-Control':'public, max-age=31536000, immutable','X-Content-Type-Options':'nosniff'}});
}

// Only emit the series of visible items to players. Preset keys and empty
// series stay in the admin console. A NULL membership overrides auto-detection.
async function attachCollectibleSeries(db,items){
 let rows;
 try{
  rows=(await db.prepare(`SELECT id,name,preset_keys,NULL AS item_id FROM collectible_series
   UNION ALL SELECT series_id,NULL,NULL,item_id FROM collectible_series_members
   WHERE item_id IN (SELECT value FROM json_each(?))`).bind(JSON.stringify(items.map(i=>i.id))).all()).results;
 }catch(err){
  // During a rolling upgrade the old shop must remain usable before migration 0026.
  if(/no such table: (?:main\.)?collectible_series(?:_members)?\b/i.test(err.message))return null;
  throw err;
 }
 const byKey=new Map(),byItem=new Map(),series=[];
 for(const {id,name,preset_keys,item_id} of rows){
  if(item_id!=null){byItem.set(item_id,id);continue;}
  for(const key of JSON.parse(preset_keys))byKey.set(key,id);
  series.push({id,name});
 }
 const names=new Map(series.map(s=>[s.id,s.name]));
 for(const item of items){
  const tone=item.type==='site_trophy'?byKey.get('tone:'+item.plateTone):null;
  const id=byItem.has(item.id)?byItem.get(item.id):tone||byKey.get(item.type+':'+item.name);
  item.seriesId=id||null;
  item.seriesName=names.get(id)||null;
 }
 return series;
}

async function checkedSeriesId(db,id){
 if(id===null)return null;
 if(typeof id!=='string'||!await db.prepare('SELECT 1 FROM collectible_series WHERE id=?').bind(id).first())
  throw new AppError('系列不存在，请刷新重试',409);
 return id;
}

function assignSeriesStatement(db,ids,seriesId,sourceTag=null){
 // Reject a stale selection as a whole. The source guard also skips a retag
 // when the preceding update in the same batch needs exclusive confirmation.
 return db.prepare(`WITH requested AS (SELECT value AS id FROM json_each(?))
  INSERT INTO collectible_series_members(item_id,series_id)
  SELECT id,? FROM dev_collectible_items WHERE id IN (SELECT id FROM requested)
   AND NOT EXISTS (SELECT 1 FROM requested r LEFT JOIN dev_collectible_items i ON i.id=r.id WHERE i.id IS NULL)
   AND (? IS NULL OR source_tag=?)
  ON CONFLICT(item_id) DO UPDATE SET series_id=excluded.series_id`)
  .bind(JSON.stringify(ids),seriesId,sourceTag,sourceTag);
}

async function adminSeriesRoute(db,request,path){
 const method=request.method;
 if(path==='/collectibles/series/assign'&&method==='PUT'){
  const {itemIds,seriesId}=await body(request);
  if(!Array.isArray(itemIds)||!itemIds.length||itemIds.length>1000||itemIds.some(id=>typeof id!=='string'||!id||id.length>128))
   throw new AppError('请选择 1 到 1000 件藏品');
  const ids=[...new Set(itemIds)];
  const target=await checkedSeriesId(db,seriesId);
  const result=await assignSeriesStatement(db,ids,target).run();
  if(!result.meta.changes)throw new AppError('藏品已变更，请刷新后重新选择',409);
  return json({ok:true,count:result.meta.changes});
 }
 const m=/^\/collectibles\/series(?:\/([\w-]+))?$/.exec(path);
 if(!m||!(m[1]?['PUT','DELETE'].includes(method):method==='POST'))throw new AppError('接口不存在',404);
 const id=m[1]||crypto.randomUUID();
 if(method==='DELETE'){
  const deleted=await db.prepare('DELETE FROM collectible_series WHERE id=?').bind(id).run();
  if(!deleted.meta.changes)throw new AppError('系列不存在',404);
  return json({ok:true});
 }
 const raw=(await body(request)).name;
 const name=typeof raw==='string'?raw.normalize('NFKC').trim().replace(/\s+/g,' '):'';
 if(!name||name.length>32||/[\x00-\x1f\x7f]/.test(name)||['全部系列','未分系列','自动识别'].includes(name))
  throw new AppError('请使用 1 到 32 个字符的系列名称，避开系统选项');
 const saved=method==='POST'
  ?await db.prepare('INSERT OR IGNORE INTO collectible_series(id,name) VALUES(?,?)').bind(id,name).run()
  :await db.prepare('UPDATE OR IGNORE collectible_series SET name=? WHERE id=?').bind(name,id).run();
 if(!saved.meta.changes)throw new AppError('系列已重名或不存在，请检查后重试',409);
 return json({ok:true,series:{id,name}},method==='POST'?201:200);
}

async function devShopListings(env,userId,admin=false){
 const now=Date.now();
 const rows=await env.DB.prepare(`SELECT l.*,EXISTS(SELECT 1 FROM dev_user_collectibles c WHERE c.item_id=l.item_id AND c.user_id=?) AS owned,
  (SELECT COUNT(*) FROM dev_shop_orders o WHERE o.listing_id=l.id) AS sold_count
  FROM dev_shop_listings l JOIN dev_collectible_items i ON i.id=l.item_id
  ${admin?'':"WHERE l.active=1 AND i.status='active' AND (l.starts_at IS NULL OR l.starts_at<=?) AND (l.ends_at IS NULL OR l.ends_at>=?)"}
  ORDER BY l.sort_order,l.created_at DESC`).bind(userId??null,...(admin?[]:[now,now])).all();
 const items=new Map((await devVaultItems(env,rows.results.map(r=>r.item_id))).map(i=>[i.id,i]));
 if(!admin&&items.size)await attachCollectibleSeries(env.DB,[...items.values()]);
 return rows.results.map(r=>({id:r.id,itemId:r.item_id,item:items.get(r.item_id),price:r.price,stock:r.stock,
  updatedAt:r.updated_at,soldCount:r.sold_count,owned:!!r.owned,startsAt:r.starts_at,endsAt:r.ends_at,active:!!r.active,sortOrder:r.sort_order}));
}

async function buyDevListing(env,userId,b){
 const db=env.DB,listingId=String(b.listingId||''),requestKey=b.requestKey??crypto.randomUUID();
 if(typeof requestKey!=='string'||!requestKey.trim()||requestKey.length>128)throw new AppError('无效的请求标识');
 const findOrder=()=>db.prepare('SELECT * FROM dev_shop_orders WHERE request_key=?').bind(requestKey).first();
 let order=await findOrder();
 if(!order){
  const listing=await db.prepare('SELECT item_id,price FROM dev_shop_listings WHERE id=?').bind(listingId).first();
  if(!listing)throw new AppError('商品已下架',409,'LISTING_INACTIVE');
  const id=crypto.randomUUID(),now=Date.now();
  try{
   await db.batch([
    db.prepare('INSERT INTO dev_shop_orders(id,request_key,user_id,listing_id,item_id,price,created_at) VALUES(?,?,?,?,?,?,?)')
     .bind(id,requestKey,userId,listingId,listing.item_id,listing.price,now),
    db.prepare("INSERT INTO dev_currency_ledger(user_id,delta,reason,ref_id,idem_key,created_at) VALUES(?,?,'shop',?,?,?)")
     .bind(userId,-listing.price,id,'shop:'+id,now),
    db.prepare("INSERT INTO dev_user_collectibles(user_id,item_id,grant_key,reason,ref_id,acquired_at) VALUES(?,?,?,'shop',?,?)")
     .bind(userId,listing.item_id,'shop:'+id,id,now)
   ]);
  }catch(err){
   order=await findOrder();
   if(!order)throw err;
  }
  order??=await findOrder();
 }
 if(order.user_id!==userId||order.listing_id!==listingId)throw new AppError('请求标识已使用',409,'REQUEST_KEY_CONFLICT');
 const {balance,equipped}=await getUserDevEconomy(userId,env);
 const [item]=await devVaultItems(env,[order.item_id]);
 return json({ok:true,order:{id:order.id,listingId,itemId:item.id,requestKey,price:order.price,createdAt:order.created_at},balance,item,equipped});
}

async function devLedger(env,userId=null){
 const query=env.DB.prepare(`SELECT l.id,l.user_id AS userId,u.username,u.display_name AS displayName,l.delta,l.reason,l.ref_id AS refId,l.created_at AS createdAt
  FROM dev_currency_ledger l LEFT JOIN users u ON u.id=l.user_id ${userId?'WHERE l.user_id=?':''} ORDER BY l.id DESC LIMIT 100`);
 return (await (userId?query.bind(userId):query).all()).results;
}

async function devPlayerVault(env,userId){
 const [summary,dailyCheckin]=await Promise.all([
  getUserDevEconomy(userId,env),
  getDailyCheckinStatus(env,userId)
 ]);
 if(!userId)return json({ok:true,guest:true,...summary,dailyCheckin,items:[],ledger:[]});
 const [owned,ledger]=await Promise.all([
  env.DB.prepare(`SELECT i.*,a.mime,c.reason,c.ref_id,c.acquired_at FROM dev_user_collectibles c
   JOIN dev_collectible_items i ON i.id=c.item_id LEFT JOIN dev_collectible_assets a ON a.id=i.asset_id
   WHERE c.user_id=? ORDER BY c.acquired_at DESC`).bind(userId).all(),devLedger(env,userId)
 ]);
 const items=owned.results.map(r=>({...devCollectibleItem(r),acquiredAt:r.acquired_at,reason:r.reason,refId:r.ref_id}));
 if(items.length)await attachCollectibleSeries(env.DB,items);
 return json({ok:true,...summary,dailyCheckin,items,ledger});
}

async function devAdminItem(env,method,id,b){
 const db=env.DB,now=Date.now();
 const [existing]=id?await devVaultItems(env,[id]):[];
 if(id&&!existing)throw new AppError('藏品不存在',404);
 if(method==='DELETE'){
  await ensureChallengesSchema(env);
  const removed=await db.prepare(`DELETE FROM dev_collectible_items WHERE id=?
   AND NOT EXISTS(SELECT 1 FROM dev_user_collectibles WHERE item_id=?)
   AND NOT EXISTS(SELECT 1 FROM dev_shop_listings WHERE item_id=?)
   AND NOT EXISTS(SELECT 1 FROM dev_challenges ch,json_each(ch.tiers_json) t,json_each(t.value,'$.collectibleIds') c WHERE c.value=?)
   AND NOT EXISTS(SELECT 1 FROM dev_challenge_tier_grants g,json_each(g.reward_snapshot_json,'$.collectibleIds') c WHERE c.value=?)`)
   .bind(id,id,id,id,id).run();
  if(!removed.meta.changes){
   await db.prepare("UPDATE dev_collectible_items SET status='archived',updated_at=? WHERE id=?").bind(now,id).run();
   return json({ok:true,mode:'archived'});
  }
  if(existing.assetId)await cleanupCollectibleAssets(env,existing.assetId);
  return json({ok:true,mode:'deleted'});
 }
 const item={fxPreset:'none',rarity:'common',sourceTag:'general',duplicateRefund:0,status:'active',...existing,...b};
 const {type,rarity,sourceTag,fxPreset,status}=item;
 const name=challengeCleanText(item.name,64),description=challengeCleanText(item.description,600,true);
 const assetId=item.assetId||null,plateTone=item.plateTone||null,refund=devEconomyInt(item.duplicateRefund);
 if(!name||!DEV_ITEM_TYPES.includes(type)||!DEV_RARITIES.includes(rarity)||!DEV_ITEM_SOURCES.includes(sourceTag)
  ||!DEV_FX.includes(fxPreset)||plateTone&&!isValidPlateTone(plateTone)||!['active','archived'].includes(status))
  throw new AppError('请检查藏品名称、类型与外观设置');
 if(!assetId&&!['site_trophy','profile_badge'].includes(type))throw new AppError('该类型须上传图片');
 if(assetId&&!await db.prepare('SELECT 1 FROM dev_collectible_assets WHERE id=?').bind(assetId).first())throw new AppError('图片不存在');
 if(existing&&type!==existing.type&&await db.prepare('SELECT 1 FROM dev_user_collectibles WHERE item_id=?').bind(id).first())
  throw new AppError('已发放的藏品不能变更类型',409);
 const args=[type,name,description,assetId,plateTone,fxPreset,rarity,sourceTag,refund,status,now];
 const setSeries=Object.hasOwn(b,'seriesId');
 const seriesId=setSeries?await checkedSeriesId(db,b.seriesId):null;
 const writes=[];
 const creating=!id;
 if(id){
  const retag=sourceTag==='challenge_exclusive'&&b.confirmExclusiveOverride!==true;
  const update=db.prepare(`UPDATE dev_collectible_items SET type=?,name=?,description=?,asset_id=?,plate_tone=?,fx_preset=?,
   rarity=?,source_tag=?,duplicate_refund=?,status=?,updated_at=? WHERE id=?
   AND (?=0 OR source_tag='challenge_exclusive' OR NOT EXISTS(SELECT 1 FROM dev_shop_listings WHERE item_id=? AND active=1))`)
   .bind(...args,id,+retag,id);
  if(retag&&b.deactivateConflictingListings===true)
   writes.push(db.prepare('UPDATE dev_shop_listings SET active=0,updated_at=max(updated_at+1,?) WHERE item_id=? AND active=1').bind(now,id));
  writes.push(update);
 }else{
  id=crypto.randomUUID();
  writes.push(db.prepare(`INSERT INTO dev_collectible_items(type,name,description,asset_id,plate_tone,fx_preset,
   rarity,source_tag,duplicate_refund,status,updated_at,id,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)`).bind(...args,id,now));
 }
 const itemIndex=writes.length-1;
 if(setSeries)writes.push(assignSeriesStatement(db,[id],seriesId,sourceTag));
 const result=(await db.batch(writes))[itemIndex];
 if(!creating&&!result.meta.changes)throw new AppError('该藏品仍在售，是否保留上架并改为课题限定？',409,'EXCLUSIVE_CONFIRM_REQUIRED');
 const saved=await devVaultItems(env,[id]);
 await attachCollectibleSeries(db,saved);
 return json({ok:true,item:saved[0]},existing?200:201);
}

async function devAdminListing(env,method,id,b){
 const db=env.DB,now=Date.now();
 const existing=id?await db.prepare('SELECT * FROM dev_shop_listings WHERE id=?').bind(id).first():null;
 if(id&&!existing)throw new AppError('商品不存在',404);
 if(method==='DELETE'){
  const removed=await db.prepare('DELETE FROM dev_shop_listings WHERE id=? AND NOT EXISTS(SELECT 1 FROM dev_shop_orders WHERE listing_id=?)').bind(id,id).run();
  if(!removed.meta.changes)await db.prepare('UPDATE dev_shop_listings SET active=0,updated_at=max(updated_at+1,?) WHERE id=?').bind(now,id).run();
  return json({ok:true,mode:removed.meta.changes?'deleted':'archived'});
 }
 const itemId=b.itemId??existing?.item_id;
 const [item]=await devVaultItems(env,[itemId]);
 const active=b.active??(existing?!!existing.active:true);
 if(typeof active!=='boolean'||!item||active&&item.status!=='active')throw new AppError('商品或上架状态无效');
 const requireGeneral=active&&b.confirmExclusiveOverride!==true;
 const confirmExclusive=()=>new AppError('该藏品为课题限定，请确认上架',409,'EXCLUSIVE_CONFIRM_REQUIRED');
 if(requireGeneral&&item.sourceTag==='challenge_exclusive')throw confirmExclusive();
 const optional=(v,max=Number.MAX_SAFE_INTEGER)=>v==null||v===''?null:devEconomyInt(v,0,max);
 const setStock=b.stock!==undefined,stock=optional(b.stock,100000000);
 const startsAt=optional(b.startsAt===undefined?existing?.starts_at:b.startsAt);
 const endsAt=optional(b.endsAt===undefined?existing?.ends_at:b.endsAt);
 if(startsAt!=null&&endsAt!=null&&endsAt<=startsAt)throw new AppError('结束时间须晚于开始时间');
 const price=devEconomyInt(b.price??existing?.price),sort=devEconomyInt(b.sortOrder??existing?.sort_order??0,-99999);
 // Re-check exclusivity in the write itself in case a concurrent retag won.
 const allowed=`EXISTS(SELECT 1 FROM dev_collectible_items WHERE id=? AND (?=0 OR status='active')
  AND (?=0 OR source_tag!='challenge_exclusive'))`;
 const itemArgs=[itemId,+active,+requireGeneral];
 if(id){
  const revision=setStock?devEconomyInt(b.expectedRevision??b.updatedAt??existing.updated_at,0,Number.MAX_SAFE_INTEGER):null;
  const updated=await db.prepare(`UPDATE dev_shop_listings SET item_id=?,price=?,stock=CASE WHEN ? THEN ? ELSE stock END,
   starts_at=?,ends_at=?,active=?,sort_order=?,updated_at=max(updated_at+1,?)
   WHERE id=? AND (? IS NULL OR updated_at=?) AND (item_id=? OR NOT EXISTS(SELECT 1 FROM dev_shop_orders WHERE listing_id=?))
   AND ${allowed}`).bind(itemId,price,+setStock,stock,startsAt,endsAt,+active,sort,now,id,revision,revision,itemId,id,...itemArgs).run();
  if(!updated.meta.changes){
   if(requireGeneral&&(await devVaultItems(env,[itemId]))[0]?.sourceTag==='challenge_exclusive')throw confirmExclusive();
   throw new AppError('商品或库存已变更，已有订单的商品不能更换藏品，请刷新后重试',409,'LISTING_CHANGED');
  }
 }else{
  id=crypto.randomUUID();
  const inserted=await db.prepare(`INSERT INTO dev_shop_listings(item_id,price,stock,starts_at,ends_at,active,sort_order,updated_at,id,created_at)
   SELECT ?,?,?,?,?,?,?,?,?,? WHERE ${allowed}`).bind(itemId,price,stock,startsAt,endsAt,+active,sort,now,id,now,...itemArgs).run();
  if(!inserted.meta.changes){
   if(requireGeneral&&(await devVaultItems(env,[itemId]))[0]?.sourceTag==='challenge_exclusive')throw confirmExclusive();
   throw new AppError('藏品已变更，请刷新后重试',409,'LISTING_CHANGED');
  }
 }
 return json({ok:true,id,listing:(await devShopListings(env,null,true)).find(l=>l.id===id)},existing?200:201);
}

async function adminConsoleAuth(request,env){
 if(!['GET','HEAD'].includes(request.method))originGuard(request);
 const user=await session(request,env,false);
 if(isBoundAdmin222(user,env))return user;
 const token=request.headers.get('Authorization')?.match(/^Bearer\s+(.+)$/i)?.[1];
 if(env.ADMIN_TOKEN&&(token&&equal(token,String(env.ADMIN_TOKEN))||await isChallengeAdminRequest(request,env,null)))return {username:'admin'};
 throw new AppError('需要管理权限',user?403:401);
}

async function devEconomyAdminRoute(request,env,path,actor){
 const db=env.DB,method=request.method;
 if(path==='/collectibles/series'||path.startsWith('/collectibles/series/'))return adminSeriesRoute(db,request,path);
 if(path==='/collectibles/asset'&&method==='POST')return uploadCollectibleAsset(request,env);
 const match=/^\/(collectibles|shop)(?:\/([\w-]+))?$/.exec(path);
 if(match&&(match[2]?['PUT','DELETE'].includes(method):method==='POST')){
  const edit=match[1]==='shop'?devAdminListing:devAdminItem;
  return edit(env,method,match[2],method==='DELETE'?null:await body(request));
 }
 if(path==='/currency/config'&&method==='PUT'){
  const currencyName=challengeCleanText((await body(request)).currencyName,24);
  if(!currencyName)throw new AppError('请填写货币名称');
  await db.prepare('UPDATE dev_economy_config SET currency_name=? WHERE id=1').bind(currencyName).run();
  return json({ok:true,currencyName});
 }
 if(path==='/currency/grant'&&method==='POST'){
  const b=await body(request),userId=String(b.userId||'').trim(),delta=devEconomyInt(b.delta,-100000000);
  const reason=challengeCleanText(b.reason,180);
  if(!reason||!delta)throw new AppError('请填写变动原因与非零金额');
  if(!await db.prepare('SELECT 1 FROM users WHERE id=?').bind(userId).first())throw new AppError('用户不存在',404);
  await db.prepare('INSERT INTO dev_currency_ledger(user_id,delta,reason,ref_id,idem_key,created_at) VALUES(?,?,?,?,?,?)')
   .bind(userId,delta,reason,actor.username,'admin:'+crypto.randomUUID(),Date.now()).run();
  return json({ok:true,balance:(await getUserDevEconomy(userId,env)).balance});
 }
 if(method==='GET'){
  const {currencyName}=await getUserDevEconomy(null,env);
  if(path==='/collectibles'){
   const items=await devVaultItems(env);
   const series=await attachCollectibleSeries(db,items);
   return json({ok:true,currencyName,items,series,stats:{total:items.length,active:items.filter(i=>i.status==='active').length}});
  }
  if(path==='/shop')return json({ok:true,currencyName,listings:await devShopListings(env,null,true)});
  if(path==='/currency'){
   const todayDayKey=devEconomyDay();
   const [top,recentLedger,todayRow,totalRow,recentCheckins]=await Promise.all([
    db.prepare(`SELECT a.user_id AS userId,u.username,u.display_name AS displayName,a.balance
     FROM dev_currency_accounts a LEFT JOIN users u ON u.id=a.user_id ORDER BY a.balance DESC LIMIT 100`).all(),
    devLedger(env),
    db.prepare(`SELECT COUNT(*) AS count,COALESCE(SUM(delta),0) AS awarded FROM dev_currency_ledger WHERE reason='daily_checkin' AND ref_id=?`).bind(todayDayKey).first(),
    db.prepare(`SELECT COUNT(*) AS count,COUNT(DISTINCT user_id) AS uniqueUsers,COALESCE(SUM(delta),0) AS awarded FROM dev_currency_ledger WHERE reason='daily_checkin'`).first(),
    db.prepare(`SELECT l.id,l.user_id AS userId,u.username,u.display_name AS displayName,l.delta,l.ref_id AS dayKey,l.created_at AS createdAt
     FROM dev_currency_ledger l LEFT JOIN users u ON u.id=l.user_id WHERE l.reason='daily_checkin' ORDER BY l.id DESC LIMIT 50`).all()
   ]);
   return json({
    ok:true,
    currencyName,
    recentLedger,
    topBalances:top.results,
    checkinStats:{
     todayDayKey,
     todayCount:Number(todayRow?.count)||0,
     todayAwarded:Number(todayRow?.awarded)||0,
     totalCount:Number(totalRow?.count)||0,
     uniqueUsers:Number(totalRow?.uniqueUsers)||0,
     totalAwarded:Number(totalRow?.awarded)||0,
     rewardMin:DAILY_CHECKIN_MIN,
     rewardMax:DAILY_CHECKIN_MAX
    },
    recentCheckins:recentCheckins.results
   });
  }
 }
 return json({error:'接口不存在'},404);
}

export async function collectiblesAdminAPI(request,env,ctx=null,adminActor=null){
 if(!isActivityEconomyEnabled(env))return json({error:'接口不存在'},404);
 try{
  const actor=adminActor||await adminConsoleAuth(request,env);
  await ensureCollectiblesSchema(env);
  const u=new URL(request.url);
  return await devEconomyAdminRoute(request,env,u.pathname.slice('/api/admin/console'.length),actor);
 }catch(err){
  const errors={INSUFFICIENT_BALANCE:'余额不足',ALREADY_OWNED:'已拥有该藏品',OUT_OF_STOCK:'库存不足',
   LISTING_INACTIVE:'商品未上架或已变更',ITEM_NOT_OWNED:'未拥有该藏品或装备栏不匹配'};
  const code=Object.keys(errors).find(k=>String(err.message).includes(k));
  if(code)return json({error:errors[code],code,status:409},409);
  if(err instanceof AppError)return json({error:err.message,code:err.code,status:err.status},err.status);
  throw err;
 }
}

async function collectiblesAPI(request,env,u,ctx){
 const {pathname:path}=u,method=request.method;
 if(!/^\/api\/(?:admin\/console\/)?(?:collectibles|shop|currency)/.test(path))return null;
 if(!isActivityEconomyEnabled(env))return json({error:'接口不存在'},404);
 try{
  const admin=path.startsWith('/api/admin/console/');
  const actor=admin?await adminConsoleAuth(request,env):null;
  await ensureCollectiblesSchema(env);
  if(admin)return await devEconomyAdminRoute(request,env,path.slice('/api/admin/console'.length),actor);
  const asset=/^\/api\/collectibles\/asset\/([a-f0-9-]{36})$/.exec(path);
  if(asset&&method==='GET')return await serveCollectibleAsset(env,asset[1],u);
  if(method==='GET'&&['/api/collectibles/me','/api/collectibles/daily-checkin','/api/shop'].includes(path)){
   const user=await session(request,env,false);
   if(path==='/api/collectibles/me')return await devPlayerVault(env,user?.id);
   if(path==='/api/collectibles/daily-checkin'){
    const [{currencyName,balance},dailyCheckin]=await Promise.all([
     getUserDevEconomy(user?.id,env),
     getDailyCheckinStatus(env,user?.id)
    ]);
    return json({ok:true,guest:!user,...dailyCheckin,balance,currencyName});
   }
   const {currencyName,balance}=await getUserDevEconomy(user?.id,env);
   return json({ok:true,currencyName,balance,listings:await devShopListings(env,user?.id)});
  }
  if(path==='/api/collectibles/daily-checkin'&&method==='POST'){
   const user=await session(request,env);
   await wishRate(request,env,'daily_checkin',user.id,30);
   return json(await claimDailyCheckin(env,user.id));
  }
  // Dev site only: the server cannot tell whether the daily game was really won.
  if(path==='/api/collectibles/daily-claim'&&method==='POST'&&isDevEconomyEnabled(env)){
   const user=await session(request,env);
   await wishRate(request,env,'daily_chartle',user.id,15);
   const {kind,dateKey}=await body(request,1024)??{};
   if(kind!=='daily_chartle'||dateKey!==devEconomyDay())throw new AppError('请领取北京时间当天的猜歌奖励',400,'INVALID_DAILY_CLAIM');
   const {currencyName}=await getUserDevEconomy(null,env);
   const awarded=await awardDailyChartleCoin(env,user.id,dateKey);
   return json({ok:true,kind,dateKey,awarded,currencyName});
  }
  if(method==='POST'&&['/api/collectibles/equip','/api/collectibles/equip-trophies','/api/shop/buy'].includes(path)){
   const user=await session(request,env),b=await body(request);
   if(path==='/api/shop/buy')return await buyDevListing(env,user.id,b);
   if(path==='/api/collectibles/equip-trophies'){
    if(!Array.isArray(b?.slots)||b.slots.length!==3)throw new AppError('称号槽位参数无效（需提供 3 个槽位）',400);
    const fxArr=Array.isArray(b?.fxEnabled)?b.fxEnabled:[];
    const cleanSlots=b.slots.map(v=>{
     if(v===null||v===undefined||v==='')return null;
     if(typeof v!=='string')throw new AppError('称号藏品 ID 无效',400);
     return v;
    });
    const nonNull=cleanSlots.filter(Boolean);
    if(new Set(nonNull).size!==nonNull.length)throw new AppError('同一站内称号不能同时佩戴在多个槽位',400,'DUPLICATE_TROPHY_SLOT');
    if(nonNull.length){
     const ownedRes=await env.DB.prepare(`SELECT c.item_id FROM dev_user_collectibles c
      JOIN dev_collectible_items i ON i.id=c.item_id
      WHERE c.user_id=? AND i.type='site_trophy' AND i.status='active'
       AND c.item_id IN (SELECT value FROM json_each(?))`).bind(user.id,JSON.stringify(nonNull)).all();
     const ownedSet=new Set((ownedRes.results||[]).map(r=>r.item_id));
     if(nonNull.some(id=>!ownedSet.has(id)))throw new AppError('未拥有该站内称号或称号已下架',409,'ITEM_NOT_OWNED');
    }
    const ops=DEV_SITE_TROPHY_SLOTS.map((slot,idx)=>{
     const itemId=cleanSlots[idx];
     if(itemId===null)return env.DB.prepare('DELETE FROM dev_user_equipment WHERE user_id=? AND slot=?').bind(user.id,slot);
     return env.DB.prepare(`INSERT INTO dev_user_equipment(user_id,slot,item_id,fx_enabled) VALUES(?,?,?,?)
      ON CONFLICT(user_id,slot) DO UPDATE SET item_id=excluded.item_id,fx_enabled=excluded.fx_enabled`)
      .bind(user.id,slot,itemId,fxArr[idx]===false?0:1);
    });
    await env.DB.batch(ops);
    return json({ok:true,equipped:(await hydrateEquippedCollectibles([user.id],env)).get(user.id)});
   }
   if(!DEV_EQUIP_SLOTS.includes(b.slot)||b.itemId!==null&&typeof b.itemId!=='string')throw new AppError('装备栏或藏品无效');
   if(b.itemId===null){
    await env.DB.prepare('DELETE FROM dev_user_equipment WHERE user_id=? AND slot=?').bind(user.id,b.slot).run();
   }else{
    if(DEV_SITE_TROPHY_SLOTS.includes(b.slot)){
     const dup=await env.DB.prepare(`SELECT slot FROM dev_user_equipment WHERE user_id=? AND item_id=? AND slot IN ('site_trophy','site_trophy_sub1','site_trophy_sub2') AND slot<>?`)
      .bind(user.id,b.itemId,b.slot).first();
     if(dup)throw new AppError('同一站内称号不能同时佩戴在多个槽位',400,'DUPLICATE_TROPHY_SLOT');
    }
    await env.DB.prepare(`INSERT INTO dev_user_equipment(user_id,slot,item_id,fx_enabled) VALUES(?,?,?,?)
     ON CONFLICT(user_id,slot) DO UPDATE SET item_id=excluded.item_id,fx_enabled=excluded.fx_enabled`)
     .bind(user.id,b.slot,b.itemId,b.fxEnabled===false?0:1).run();
   }
   return json({ok:true,equipped:(await hydrateEquippedCollectibles([user.id],env)).get(user.id)});
  }
  return json({error:'接口不存在'},404);
 }catch(err){
  const errors={INSUFFICIENT_BALANCE:'余额不足',ALREADY_OWNED:'已拥有该藏品',OUT_OF_STOCK:'库存不足',
   LISTING_INACTIVE:'商品未上架或已变更',ITEM_NOT_OWNED:'未拥有该藏品或装备栏不匹配'};
  const code=Object.keys(errors).find(k=>String(err.message).includes(k));
  if(code)return json({error:errors[code],code,status:409},409);
  if(err instanceof AppError)return json({error:err.message,code:err.code,status:err.status},err.status);
  throw err;
 }
}
