import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = path.resolve(import.meta.dirname, '..');
const cat = JSON.parse(fs.readFileSync(path.join(root, 'src/trophy-catalog109.json'), 'utf8'));
const guide = JSON.parse(fs.readFileSync(path.join(root, 'src/trophy-guide158.json'), 'utf8'));
const byId = new Map(cat.map(t => [t.id, t]));

// 1. Authoritative rare_type mapping spot checks (all previously broken in v244 off-by-one import)
const mustMatch = [
  [9400, 'gold', 'aj-exp'],
  [9401, 'platina', 'aj-mas'],
  [9402, 'gold', 'aj-exp'],
  [9403, 'platina', 'aj-mas'],
  [9404, 'gold', 'aj-exp'],
  [9405, 'platina', 'aj-mas'],
  [9581, 'platina', undefined], // 完全調和（パーフェクト・ハーモニー）
  [9704, 'platina', undefined], // 月の魔法でその目に映るのなら灰になってしまってもいい
  [9701, 'silver', undefined],  // はじまりの未知と―終わらない未知で―
  [9702, 'platina', undefined], // 歌う 未来の歌を 今 ありのまま
  [5010, 'rainbow', undefined], // CHUNITHM NEW ログイン300日達成！
  [9618, 'platina', undefined], // キャラ Lv.150 (was wrongly ultima)
  [9673, 'rainbow', undefined], // キャラ Lv.200 (was wrongly ultima)
  [10128, 'ultima', 'aj-ult'],  // ULTIMA AJ (was wrongly image)
  [10571, 'platina', undefined], // Jade - 200days of Mate
  [4207, 'platina', undefined], // 4th全勤王 (live LXNS updated to platina)
  [10695, 'platina', undefined], // Over the Rainbow †Mate PLUS†
  [10696, 'platina', undefined], // Beyond the Rainbow ††Mate PLUS††
  [10937, 'silver', undefined],  // 超かぐや姫！ 1/5
  [10942, 'platina', undefined], // 超かぐや姫！ 2/5
  [10940, 'platina', undefined], // 超かぐや姫！ 3/5
  [10938, 'platina', undefined], // 超かぐや姫！ 4/5
  [10939, 'platina', undefined]  // 超かぐや姫！ 5/5
];
for (const [id, wantColor, wantGroup] of mustMatch) {
  const hit = byId.get(id);
  assert.ok(hit, `Catalog must include trophy #${id}`);
  assert.equal(hit.color, wantColor, `Trophy #${id} (${hit.name}) color must be ${wantColor}, got ${hit.color}`);
  if (wantGroup) assert.equal(hit.group, wantGroup, `Trophy #${id} (${hit.name}) group must be ${wantGroup}, got ${hit.group}`);
}

const aliased=cat.filter(t=>t.legacyId);
assert.equal(aliased.length,18);
for(const t of aliased){
  assert.ok(!byId.has(t.legacyId));
  const row=guide.items.find(it=>it.id===t.id);
  if(t.id>=11083&&t.id<=11093)assert.ok(guide.characterRule.eligible['150'].includes(t.name));
  else assert.equal(row?.n,t.name);
}

// 2. Global invariants on trophy-catalog109.json
for (const t of cat) {
  if (t.group === 'aj-exp') assert.equal(t.color, 'gold', `EXPERT AJ trophy #${t.id} (${t.name}) must be gold`);
  if (t.group === 'aj-mas') assert.equal(t.color, 'platina', `MASTER AJ trophy #${t.id} (${t.name}) must be platina`);
  if (t.group === 'aj-ult') assert.equal(t.color, 'ultima', `ULTIMA AJ trophy #${t.id} (${t.name}) must be ultima`);
}
const guideFixed = new Map(guide.items.map(it => [it.n, it.r]));
for (const [nm, want] of [
  ['タコピーの原罪', 'silver'],
  ['しな×スパ', 'gold'],
  ['いつだって救われたいので…', 'platina'],
  ['Indigo - 300days of Mate', 'platina'],
  ['4th全勤王', 'platina'],
  ['Over the Rainbow †Mate PLUS†', 'platina'],
  ['Beyond the Rainbow ††Mate PLUS††', 'platina'],
  ['『第四回 天下一音ゲ祭』 ファイナリスト', 'rainbow'],
  ['『第五回 天下一音ゲ祭』 ファイナリスト', 'rainbow'],
  ['頭の中に爆弾が！', 'silver'],
  ['introductory chapter', 'silver'],
  ['ONGEKI RATING MASTER', 'platina'],
  ['『KING of Performai The 7th』 チャンピオン', 'image']
]) {
  assert.equal(guideFixed.get(nm), want, `trophy-guide158 ${nm} rarity must be ${want}`);
}
for (const it of guide.items) {
  if (it.id != null && byId.has(it.id)) {
    assert.equal(it.r, byId.get(it.id).color, `trophy-guide158 #${it.id} (${it.n}) rarity must match catalog109`);
  }
}
const intel = JSON.parse(fs.readFileSync(path.join(root, 'src/song-intel158.json'), 'utf8'));
for (const bucket of Object.values(intel.chunks || {})) {
  for (const [sid, entry] of Object.entries(bucket || {})) {
    for (const tr of (entry?.trophies || [])) {
      assert.ok(tr.r, `song-intel158 #${sid} (${tr.n}) must specify rarity`);
      if (tr.id != null && byId.has(tr.id)) {
        assert.equal(tr.r, byId.get(tr.id).color, `song-intel158 #${sid} trophy #${tr.id} (${tr.n}) rarity must match catalog109`);
      }
    }
  }
}

// 3. Zero undecoded HTML entities across ALL src/*.json data files
const ENTITY_RE = /&(?:#x[0-9a-fA-F]+|#\d+|amp|lt|gt|quot|apos|nbsp|mdash|ndash|hellip|hearts|clubs|spades|diams|copy|reg|trade);/g;
for (const f of fs.readdirSync(path.join(root, 'src')).filter(x => x.endsWith('.json'))) {
  const txt = fs.readFileSync(path.join(root, 'src', f), 'utf8');
  const m = txt.match(ENTITY_RE);
  assert.equal(m, null, `Undecoded HTML entities found in src/${f}: ${(m || []).slice(0, 5).join(', ')}`);
}

// 4. normalizeOwnedTrophies109 never cross-color matches, never collapses multi-color same-name trophies,
//    and self-heals stale catalog-ID entries
// The Worker globals the src files use at load time (rinnet-server.js builds a TextEncoder key since v304).
const sandbox = { console, TextEncoder, TextDecoder, URL, crypto: globalThis.crypto, btoa, atob };
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(root, 'src/domain.js'), 'utf8'), sandbox);
vm.runInContext(fs.readFileSync(path.join(root, 'src/trophies109.js'), 'utf8'), sandbox);

const normalized = sandbox.normalizeOwnedTrophies109([
  // Same-name multi-color song trophies scraped from NET without ID
  { name: 'Worlders', color: 'gold' },
  { name: 'Worlders', color: 'platina' },
  // Stale DB row with positive catalog ID and old corrupted color -> must self-heal from catalog
  { id: 9704, name: '月の魔法でその目に映るのなら灰になってしまってもいい', color: 'rainbow' },
  // Brand-new NET trophy whose name collides with a rainbow trophy, but NET says silver -> must NOT cross-color match!
  { name: 'CHUNITHM NEW ログイン300日達成！', color: 'silver' }
], cat);

const worlders = normalized.filter(t => t.name === 'Worlders');
assert.equal(worlders.length, 2, 'Same-name gold + platina trophies must not collapse into 1');
assert.deepEqual([...worlders.map(t => t.color)].sort(), ['gold', 'platina'], 'Worlders must keep both gold and platina');

const healed = normalized.find(t => t.id === 9704);
assert.equal(healed?.color, 'platina', 'Stale DB row with positive catalog ID must self-heal to platina');

const silverNoCross = normalized.find(t => t.name === 'CHUNITHM NEW ログイン300日達成！');
assert.equal(silverNoCross?.color, 'silver', 'Explicit source color must NEVER be overwritten by cross-color catalog fallback');

// 5. resolveTrophyColor108 must not misclassify ordinary song/quote names containing 神/虹/極 as rainbow
assert.notEqual(sandbox.resolveTrophyColor108({ name: 'ゲスの極み', color: '' }), 'rainbow');
assert.notEqual(sandbox.resolveTrophyColor108({ name: '神っぽいな', color: '' }), 'rainbow');
assert.equal(sandbox.resolveTrophyColor108({ name: 'CHUNITHM NEW ログイン300日達成！', color: '' }), 'rainbow');
assert.equal(sandbox.resolveTrophyColor108({ id: 3115, name: '『KING of Performai 2020』 チャンピオン', color: 'image' }), 'rainbow');
assert.equal(sandbox.resolveTrophyColor108({ name: 'KOP7th International ver. CHAMPION', color: 'special' }), 'rainbow');

// 6. All 15 official CHUNITHM-NET honor_bg_* / honor_block_* classes & legacy AJ self-healing
const songCatalog = JSON.parse(fs.readFileSync(path.join(root, 'src/catalog-24000.json'), 'utf8'));
sandbox.OWNED_TROPHY_CATALOG109 = cat;
sandbox.PROFILE_TROPHIES = { trophies: [] };
sandbox.CATALOG = songCatalog;
vm.runInContext(fs.readFileSync(path.join(root, 'src/trophy-server109.js'), 'utf8'), sandbox);
vm.runInContext(fs.readFileSync(path.join(root, 'src/direct-sync224.js'), 'utf8'), sandbox);

const expectedFrames = [
  ['honor_bg_normal.png', 'normal'],
  ['honor_bg_copper.png', 'copper'],
  ['honor_bg_silver.png', 'silver'],
  ['honor_bg_gold.png', 'gold'],
  ['honor_bg_expert.png', 'gold'],
  ['honor_bg_phoenix_g.png', 'gold'],
  ['honor_bg_platina.png', 'platina'],
  ['honor_bg_master.png', 'platina'],
  ['honor_bg_phoenix_p.png', 'platina'],
  ['honor_bg_ongeki.png', 'platina'],
  ['honor_bg_rainbow.png', 'rainbow'],
  ['honor_bg_staff.png', 'rainbow'],
  ['honor_bg_maimai.png', 'rainbow'],
  ['honor_bg_phoenix_r.png', 'rainbow'],
  ['honor_bg_ultima.png', 'ultima'],
  ['honor_block_sp', 'image'],
  ['honor_block_master', 'platina'],
  ['honor_block_expert', 'gold']
];
for (const [frame, want] of expectedFrames) {
  assert.equal(sandbox.parseChunithmColorFromClass224(frame), want, `Frame ${frame} must map to ${want}`);
}

const parsedList = sandbox.parseChunithmTrophyListHtml224(`
  <div class="honor_block_normal"><div class="honor_text_view"><div class="honor_text"><span>NEW COMER</span></div></div></div>
  <div class="honor_get_block"><div class="honor_get_text">デフォルト称号 セットすると、称号を付け替えられます</div><form><input type="hidden" name="idx" value="0"></form></div>
  <div class="honor_block_master"><div class="honor_text_view"><div class="honor_text"><span>Just You</span></div></div></div>
  <div class="honor_get_block"><div class="honor_get_text">Just You/MASTER/ALL JUSTICE達成</div><form><input type="hidden" name="idx" value="3576"></form></div>
  <div class="honor_block_sp" style="background-image:url(https://chunithm.wahlap.com/mobile/img/9f8e7d6c.png)"></div>
  <div class="honor_get_block"><div class="honor_get_text">CHUNITHM AMAZONの全ての譜面でRANK SSSを達成した証です。</div><form><input type="hidden" name="idx" value="8773"></form></div>
`);
const plainList = JSON.parse(JSON.stringify(parsedList));
assert.equal(plainList.length, 3);
assert.deepEqual(plainList[0], { id: 0, name: 'NEW COMER', color: 'normal' });
assert.deepEqual(plainList[1], { id: 3576, name: 'Just You', color: 'platina' });
assert.deepEqual(plainList[2], { id: 8773, name: '', color: 'image' });

const justYouSong = songCatalog.songs.find(s => s.title === 'Just You');
assert.ok(justYouSong, 'Just You must exist in catalog-24000');
const healedJustYou = sandbox.reconcileTrophyWithCatalog299(
  { id: -1483226730, name: 'Just You', color: 'normal', group: 'normal' },
  [{ id: justYouSong.id, level_index: 3, score: 1009850, full_combo: 'alljustice' }]
);
assert.equal(healedJustYou.id, 3576, 'Legacy normal Just You must self-heal to #3576');
assert.equal(healedJustYou.color, 'platina', 'Legacy normal Just You with MASTER AJ must self-heal to platina');
assert.equal(healedJustYou.group, 'aj-mas');

// 7. RinNET trophy ID resolution & client resolveTrophySlot109 stale-cache self-healing
sandbox.DELETED_SONGS_JP = { songs: [] };
sandbox.AVATAR_CATALOG = { avatars: [] };
sandbox.AppError = Error;
vm.runInContext(fs.readFileSync(path.join(root, 'src/rinnet-server.js'), 'utf8'), sandbox);
const rinOut = JSON.parse(JSON.stringify(sandbox.normalizeRinnetPayload({
  userId: '123456',
  userData: { userName: 'RinTest', trophyId: 10567, trophyIdSub1: 10508, trophyIdSub2: 10351 },
  scores: [],
  trophyIds: [10567, 10508, 10351, 10114]
})));
assert.equal(rinOut.player.trophy.color, 'platina', '#10567 CHUNITHM Mate must be platina');
assert.equal(rinOut.player.trophySub1.color, 'platina', '#10508 Over the Rainbow †Mate† must be platina');
assert.equal(rinOut.player.trophySub2.color, 'gold', '#10351 英雄の証 must be gold');
assert.equal(rinOut.player.trophySub2.group, 'aj-exp', '#10351 英雄の証 must keep aj-exp group');

const healedClientFallback = JSON.parse(JSON.stringify(
  sandbox.selectedTrophy109(cat, { trophyId: null }, { trophy: { id: 10567, name: 'CHUNITHM Mate', color: 'rainbow' } })
));
assert.equal(healedClientFallback.color, 'platina', 'Client resolveTrophySlot109 must heal stale cached fallback color from catalog');

for(const t of aliased){
 const prev={id:t.legacyId,name:t.name,color:t.color};
 assert.equal(sandbox.reconcileTrophyWithCatalog299(prev).id,t.id);
 assert.deepEqual(Array.from(sandbox.normalizeOwnedTrophies109([prev,t],cat),v=>v.id),[t.id]);
}
console.log('trophy-color-integrity: PASS');
