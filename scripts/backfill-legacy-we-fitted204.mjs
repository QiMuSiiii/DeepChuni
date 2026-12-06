#!/usr/bin/env node
/**
 * v205 · Legacy WORLD'S END fitted-constant backfill + compact WE fallbacks
 * ========================================================================
 * Adds every identifiable historical (deleted) WORLD'S END chart to
 * src/fitted-constants188.json without changing the existing 2,365 entries.
 * v205 additionally emits `wo` / `wt` fallback maps (base song id, historical
 * WE id aliases and title+kanji metadata) and keeps them under 15 KB.
 *
 * Why this exists
 * ---------------
 * v188 only carried the 79 WE charts that were active in CN+JP at the time
 * (52 CN ∪ 71 MATE). Diving-Fish's music_data exposes 140 WE charts: the same
 * 52 CN charts plus 88 deleted/historical WE charts (Air [狂], Gate of Fate
 * [改], 《本能》～ReCoda [半], End Time [狂], Love & Justice [狂], ...).
 * src/history-snapshots.json and src/sdvxin-charts151.json contain a further
 * 27 MATE-only active WE charts. The union is 167 unique 8xxx charts.
 *
 * Calibration
 * -----------
 * 1. Linear prior, fitted at runtime on the 79 active WE charts:
 *      ext ≈ a + b·star + c·baseMas + d·notes/1000
 *    Missing base/notes use the median of the 79-chart calibration set.
 * 2. Archived chunirec multi-threshold statistics (Wayback, 2021-11 → 2026-04)
 *    are embedded below. A ridge "Samejima-scale" model trained on the 62
 *    sampled active WE charts converts (players, SSS+, SSS, SS+, SS, S) into an
 *    equivalent constant. The 7-column 2021–2023 tables use the no-SSS+ model.
 * 3. Archived evidence is given 60% credibility and may only raise the prior;
 *    the upward adjustment is capped at +0.22 (☆1–3), +0.12 (☆4), +0.11 (☆5)
 *    so that era/player-pool drift cannot push a chart outside the active
 *    v188 envelope. Final values are clamped to [11.80, 16.15].
 * 4. ☆1–2 use a blend of the exact v188 star+base prior and the linear prior
 *    (70/30 and 50/50) because the active ☆1–2 sample is small and base-MAS
 *    sensitivity is much stronger there.
 * 5. Historical sdvx-only variants (w[6]=0, e.g. Gate of Fate [敷☆4]) reuse
 *    the archived-era residual of a sibling variant of the same title
 *    (clamped to ±0.40) so they keep the calibration of their era.
 *
 * Output format
 * -------------
 * New entries are integer hundredths, i.e. the exact `extOnly: true` format
 * already used by the 27 JP-only active WE charts in the v188 file.
 * v205 `wo` = "<originId>:<kanji>" / "<originId>", `wt` = "<title>:<kanji>" /
 * "<title>" (both integer hundredths). Redundant alias keys are pruned when
 * the origin/title fallback resolves to the same value; the four documented
 * fixtures stay present. Added map payload: ~11.4 KB.
 *
 * Run: node scripts/backfill-legacy-we-fitted204.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const srcPath = name => path.join(ROOT, 'src', name);
const readSrc = name => JSON.parse(fs.readFileSync(srcPath(name), 'utf8'));
const fittedPath = srcPath('fitted-constants188.json');

const LEGACY_WE_204 = {
 8025:{"title":"Help me, あーりん！","kanji":"嘘","star":3,"baseMas":11.5,"notes":4001,"archive":{"stamp":"20260421170932","players":1286,"counts":{"max":0,"sssp":0,"sss":0,"ssp":0,"ss":1,"s":560,"aj":0,"fc":0}}},
 8070:{"title":"Paqqin","kanji":"止","star":3,"baseMas":13.7,"notes":1444,"archive":{"stamp":"20241210151330","players":5611,"counts":{"max":6,"sssp":215,"sss":351,"ssp":516,"ss":891,"s":2895,"aj":162,"fc":379}}},
 8078:{"title":"あねぺったん","kanji":"嘘","star":4,"baseMas":12.3,"notes":4001,"archive":{"stamp":"20260421170932","players":1102,"counts":{"max":0,"sssp":0,"sss":2,"ssp":5,"ss":26,"s":305,"aj":0,"fc":0}}},
 8080:{"title":"Schrecklicher Aufstand","kanji":"狂","star":5,"baseMas":15.1,"notes":2482,"archive":{"stamp":"20211130001429","players":2333,"counts":{"max":0,"sssp":null,"sss":23,"ssp":156,"ss":432,"s":1844,"aj":5,"fc":17}}},
 8081:{"title":"檄!帝国華撃団","kanji":"歌","star":2,"baseMas":11.3,"notes":2878,"archive":{"stamp":"20230203104415","players":4202,"counts":{"max":13,"sssp":null,"sss":1069,"ssp":2040,"ss":3291,"s":4136,"aj":231,"fc":325}}},
 8087:{"title":"Air","kanji":"狂","star":4,"baseMas":14.5,"notes":3000,"archive":{"stamp":"20230203104415","players":4969,"counts":{"max":0,"sssp":null,"sss":805,"ssp":1705,"ss":3017,"s":4650,"aj":20,"fc":551}}},
 8108:{"title":"G e n g a o z o","kanji":"狂","star":5,"baseMas":14.7,"notes":2766,"archive":{"stamp":"20220930100551","players":3925,"counts":{"max":0,"sssp":null,"sss":3,"ssp":8,"ss":63,"s":1015,"aj":0,"fc":3}}},
 8116:{"title":"イロドリミドリ杯花映塚全一決定戦公式テーマソング『ウソテイ』","kanji":"嘘","star":4,"baseMas":12.7,"notes":6666,"archive":{"stamp":"20260421170932","players":1057,"counts":{"max":0,"sssp":0,"sss":0,"ssp":0,"ss":0,"s":13,"aj":0,"fc":0}}},
 8126:{"title":"macrocosmos","kanji":"？","star":5,"baseMas":15.4,"notes":3223,"archive":{"stamp":"20211130001429","players":2933,"counts":{"max":0,"sssp":null,"sss":2,"ssp":2,"ss":23,"s":575,"aj":0,"fc":0}}},
 8127:{"title":"Devastating Blaster","kanji":"覚","star":4,"baseMas":15,"notes":1363,"archive":{"stamp":"20241210151330","players":6689,"counts":{"max":0,"sssp":27,"sss":54,"ssp":88,"ss":153,"s":529,"aj":21,"fc":26}}},
 8130:{"title":"初音ミクの激唱","kanji":"招","star":4,"baseMas":14.8,"notes":2190,"archive":{"stamp":"20211130001429","players":2692,"counts":{"max":0,"sssp":null,"sss":6,"ssp":19,"ss":75,"s":1640,"aj":1,"fc":5}}},
 8135:{"title":"WARNING×WARNING×WARNING","kanji":"！","star":4,"baseMas":12.8,"notes":6259,"archive":{"stamp":"20250905190812","players":6375,"counts":{"max":11,"sssp":69,"sss":130,"ssp":237,"ss":570,"s":3178,"aj":14,"fc":14}}},
 8136:{"title":"Angel dust","kanji":"狂","star":5,"baseMas":15,"notes":2194,"archive":{"stamp":"20250419212532","players":7101,"counts":{"max":0,"sssp":0,"sss":0,"ssp":0,"ss":18,"s":1738,"aj":0,"fc":3}}},
 8141:{"title":"End Time","kanji":"狂","star":5,"baseMas":15.1,"notes":1769,"archive":{"stamp":"20250905190812","players":8452,"counts":{"max":0,"sssp":0,"sss":6,"ssp":26,"ss":207,"s":3409,"aj":0,"fc":4}}},
 8144:{"title":"裏表ラバーズ","kanji":"！","star":4,"baseMas":12.1,"notes":1021,"archive":{"stamp":"20211130001429","players":1935,"counts":{"max":2,"sssp":null,"sss":92,"ssp":117,"ss":166,"s":414,"aj":65,"fc":72}}},
 8146:{"title":"なるがちゃんなぎにいよいよえれー目にあわされる話","kanji":"嘘","star":3,"baseMas":null,"notes":5123,"archive":{"stamp":"20260421170932","players":1030,"counts":{"max":0,"sssp":0,"sss":1,"ssp":3,"ss":26,"s":322,"aj":0,"fc":0}}},
 8155:{"title":"Starlight Dance Floor","kanji":"両","star":2,"baseMas":11.5,"notes":1716,"archive":{"stamp":"20211130001429","players":1462,"counts":{"max":0,"sssp":null,"sss":148,"ssp":253,"ss":572,"s":1296,"aj":35,"fc":115}}},
 8160:{"title":"頓珍漢の宴","kanji":"両","star":4,"baseMas":14.1,"notes":2496,"archive":{"stamp":"20211130001429","players":2140,"counts":{"max":0,"sssp":null,"sss":72,"ssp":145,"ss":365,"s":1425,"aj":6,"fc":32}}},
 8163:{"title":"ぼくらの16bit戦争","kanji":"狂","star":4,"baseMas":14.1,"notes":2326,"archive":{"stamp":"20211130001429","players":2638,"counts":{"max":0,"sssp":null,"sss":4,"ssp":20,"ss":157,"s":1752,"aj":0,"fc":21}}},
 8164:{"title":"Aragami","kanji":"蔵","star":4,"baseMas":14.6,"notes":1501,"archive":{"stamp":"20220930100551","players":4341,"counts":{"max":0,"sssp":null,"sss":287,"ssp":641,"ss":1565,"s":3825,"aj":34,"fc":366}}},
 8170:{"title":"DETARAME ROCK&ROLL THEORY","kanji":"蔵","star":3,"baseMas":12,"notes":1411,"archive":{"stamp":"20211130001429","players":1853,"counts":{"max":1,"sssp":null,"sss":313,"ssp":713,"ss":1325,"s":1817,"aj":51,"fc":181}}},
 8173:{"title":"玩具狂奏曲 -終焉-","kanji":"敷","star":3,"baseMas":15.3,"notes":2268,"archive":{"stamp":"20211130001429","players":1977,"counts":{"max":0,"sssp":null,"sss":85,"ssp":198,"ss":590,"s":1712,"aj":7,"fc":58}}},
 8176:{"title":"星の器～STAR OF ANDROMEDA","kanji":"狂","star":1,"baseMas":14.5,"notes":1839,"archive":{"stamp":"20240425144853","players":5193,"counts":{"max":2,"sssp":222,"sss":667,"ssp":1232,"ss":2323,"s":4476,"aj":112,"fc":454}}},
 8177:{"title":"【東方ニコカラ】秘神マターラ feat.魂音泉【IOSYS】","kanji":"布","star":4,"baseMas":13.7,"notes":2196,"archive":null},
 8180:{"title":"【3Dサウンド】小野ちゃんが真夏のビーチでスイカを叩き割る話【イヤホン推奨】","kanji":"嘘","star":1,"baseMas":13.7,"notes":2352,"archive":null},
 8181:{"title":"conflict(斉唱)","kanji":"嘘","star":3,"baseMas":14.3,"notes":3706,"archive":{"stamp":"20260421170932","players":1106,"counts":{"max":0,"sssp":3,"sss":10,"ssp":23,"ss":102,"s":497,"aj":1,"fc":5}}},
 8182:{"title":"Life","kanji":"両","star":2,"baseMas":14.1,"notes":1816,"archive":{"stamp":"20220930100551","players":2179,"counts":{"max":1,"sssp":null,"sss":315,"ssp":641,"ss":1310,"s":2095,"aj":51,"fc":177}}},
 8183:{"title":"チョウの標本","kanji":"蔵","star":4,"baseMas":14.3,"notes":1345,"archive":{"stamp":"20230203104415","players":2829,"counts":{"max":0,"sssp":null,"sss":70,"ssp":148,"ss":503,"s":2496,"aj":14,"fc":61}}},
 8186:{"title":"Dengeki Tube","kanji":"避","star":3,"baseMas":15.2,"notes":2461,"archive":{"stamp":"20220930100551","players":1935,"counts":{"max":0,"sssp":null,"sss":7,"ssp":12,"ss":43,"s":347,"aj":2,"fc":4}}},
 8188:{"title":"Ai Nov","kanji":"撃","star":2,"baseMas":14.8,"notes":1887,"archive":{"stamp":"20231203075944","players":4379,"counts":{"max":1,"sssp":72,"sss":214,"ssp":530,"ss":1452,"s":3901,"aj":26,"fc":69}}},
 8189:{"title":"bubble attack","kanji":"覚","star":3,"baseMas":14,"notes":828,"archive":{"stamp":"20211130001429","players":787,"counts":{"max":2,"sssp":null,"sss":23,"ssp":24,"ss":31,"s":110,"aj":17,"fc":20}}},
 8194:{"title":"エピクロスの虹はもう見えない","kanji":"割","star":4,"baseMas":11,"notes":5688,"archive":{"stamp":"20220930100551","players":1549,"counts":{"max":0,"sssp":null,"sss":63,"ssp":98,"ss":165,"s":775,"aj":15,"fc":18}}},
 8195:{"title":"Blessed","kanji":"？","star":3,"baseMas":13.8,"notes":2146,"archive":{"stamp":"20211130001429","players":798,"counts":{"max":1,"sssp":null,"sss":45,"ssp":67,"ss":135,"s":675,"aj":20,"fc":25}}},
 8196:{"title":"Gate of Fate","kanji":"改","star":3,"baseMas":14.7,"notes":2400,"archive":{"stamp":"20230203104415","players":2681,"counts":{"max":0,"sssp":null,"sss":158,"ssp":351,"ss":853,"s":2364,"aj":9,"fc":70}}},
 8197:{"title":"ZEUS","kanji":"狂","star":4,"baseMas":14.5,"notes":2403,"archive":{"stamp":"20230203104415","players":2529,"counts":{"max":0,"sssp":null,"sss":31,"ssp":101,"ss":423,"s":2097,"aj":1,"fc":5}}},
 8199:{"title":"Taiko Drum Monster","kanji":"招","star":3,"baseMas":14.3,"notes":1316,"archive":{"stamp":"20231203075944","players":3851,"counts":{"max":1,"sssp":52,"sss":87,"ssp":166,"ss":381,"s":2662,"aj":39,"fc":61}}},
 8200:{"title":"Imperishable Night 2006 (2016 Refine)","kanji":"両","star":4,"baseMas":14.7,"notes":2082,"archive":{"stamp":"20220930100551","players":2278,"counts":{"max":0,"sssp":null,"sss":35,"ssp":96,"ss":317,"s":1448,"aj":5,"fc":31}}},
 8201:{"title":"Fidget Dancer","kanji":"戻","star":4,"baseMas":14.3,"notes":1197,"archive":{"stamp":"20250419212532","players":3401,"counts":{"max":28,"sssp":325,"sss":420,"ssp":506,"ss":662,"s":1923,"aj":279,"fc":406}}},
 8203:{"title":"G e n g a o z o","kanji":"覚","star":3,"baseMas":14.7,"notes":1132,"archive":{"stamp":"20220930100551","players":1177,"counts":{"max":3,"sssp":null,"sss":24,"ssp":32,"ss":39,"s":220,"aj":19,"fc":23}}},
 8204:{"title":"Memory of Beach","kanji":"招","star":3,"baseMas":13.8,"notes":1362,"archive":{"stamp":"20240425144853","players":2164,"counts":{"max":1,"sssp":86,"sss":194,"ssp":386,"ss":784,"s":1762,"aj":42,"fc":153}}},
 8205:{"title":"《逃避》 ～ The Deserter","kanji":"避","star":3,"baseMas":13.9,"notes":2382,"archive":{"stamp":"20211130001429","players":670,"counts":{"max":0,"sssp":null,"sss":13,"ssp":27,"ss":95,"s":475,"aj":2,"fc":5}}},
 8206:{"title":"恋はりんりん☆あーりんベル","kanji":"嘘","star":3,"baseMas":12.7,"notes":4001,"archive":{"stamp":"20260421170932","players":874,"counts":{"max":0,"sssp":102,"sss":179,"ssp":212,"ss":277,"s":534,"aj":38,"fc":77}}},
 8212:{"title":"LINK LINK FEVER!!!","kanji":"招","star":1,"baseMas":11.7,"notes":827,"archive":{"stamp":"20220930100551","players":773,"counts":{"max":25,"sssp":null,"sss":119,"ssp":189,"ss":306,"s":707,"aj":87,"fc":94}}},
 8214:{"title":"D✪N’T ST✪P R✪CKIN’ ～[✪_✪] MIX～","kanji":"両","star":3,"baseMas":13.3,"notes":1595,"archive":{"stamp":"20230203104415","players":652,"counts":{"max":0,"sssp":null,"sss":35,"ssp":93,"ss":242,"s":611,"aj":5,"fc":22}}},
 8215:{"title":"Viyella's Tears","kanji":"撃","star":4,"baseMas":15.1,"notes":3204,"archive":{"stamp":"20250419212532","players":4836,"counts":{"max":0,"sssp":8,"sss":33,"ssp":98,"ss":437,"s":3075,"aj":1,"fc":2}}},
 8216:{"title":"Therapeutic Hoedown","kanji":"蔵","star":3,"baseMas":14.4,"notes":2192,"archive":{"stamp":"20241210151330","players":2853,"counts":{"max":0,"sssp":98,"sss":292,"ssp":608,"ss":1392,"s":2707,"aj":28,"fc":208}}},
 8218:{"title":"BLUE ZONE","kanji":"敷","star":2,"baseMas":14.7,"notes":1871,"archive":{"stamp":"20230203104415","players":959,"counts":{"max":3,"sssp":null,"sss":479,"ssp":715,"ss":869,"s":950,"aj":79,"fc":378}}},
 8219:{"title":"やらなきゃいけないことばかり","kanji":"狂","star":3,"baseMas":13.4,"notes":1880,"archive":{"stamp":"20240425144853","players":3725,"counts":{"max":0,"sssp":1,"sss":7,"ssp":17,"ss":104,"s":1609,"aj":1,"fc":29}}},
 8223:{"title":"U ARE","kanji":"両","star":2,"baseMas":14.5,"notes":2400,"archive":{"stamp":"20220930100551","players":706,"counts":{"max":0,"sssp":null,"sss":100,"ssp":157,"ss":311,"s":602,"aj":23,"fc":55}}},
 8224:{"title":"真千年女王","kanji":"半","star":3,"baseMas":14.9,"notes":1932,"archive":{"stamp":"20220930100551","players":1108,"counts":{"max":0,"sssp":null,"sss":6,"ssp":19,"ss":53,"s":460,"aj":2,"fc":7}}},
 8225:{"title":"タテマエと本心の大乱闘","kanji":"撃","star":2,"baseMas":12.2,"notes":1714,"archive":{"stamp":"20231203075944","players":1711,"counts":{"max":12,"sssp":47,"sss":89,"ssp":171,"ss":502,"s":1454,"aj":26,"fc":36}}},
 8226:{"title":"砂漠のハンティングガール♡","kanji":"弾","star":3,"baseMas":12.7,"notes":1543,"archive":{"stamp":"20220930100551","players":427,"counts":{"max":5,"sssp":null,"sss":161,"ssp":255,"ss":368,"s":423,"aj":23,"fc":118}}},
 8228:{"title":"Trrricksters!!","kanji":"狂","star":5,"baseMas":15.3,"notes":2897,"archive":{"stamp":"20240425144853","players":4368,"counts":{"max":0,"sssp":6,"sss":65,"ssp":560,"ss":2218,"s":3050,"aj":1,"fc":8}}},
 8229:{"title":"《本能》 ～ ReCoda","kanji":"半","star":3,"baseMas":14.6,"notes":1733,"archive":{"stamp":"20220930100551","players":1104,"counts":{"max":0,"sssp":null,"sss":20,"ssp":41,"ss":151,"s":813,"aj":3,"fc":7}}},
 8230:{"title":"董卓討つべし","kanji":"覚","star":2,"baseMas":14,"notes":1137,"archive":{"stamp":"20241210151330","players":2172,"counts":{"max":22,"sssp":326,"sss":406,"ssp":472,"ss":567,"s":953,"aj":309,"fc":336}}},
 8231:{"title":"裏表ラバーズ","kanji":"招","star":3,"baseMas":12.1,"notes":1250,"archive":{"stamp":"20241210151330","players":2682,"counts":{"max":3,"sssp":120,"sss":249,"ssp":490,"ss":1159,"s":2496,"aj":84,"fc":167}}},
 8232:{"title":"音弾超人ゴリライザー","kanji":"狂","star":3,"baseMas":13.9,"notes":1408,"archive":{"stamp":"20230203104415","players":1853,"counts":{"max":0,"sssp":null,"sss":17,"ssp":51,"ss":183,"s":1419,"aj":4,"fc":17}}},
 8233:{"title":"宙の隣","kanji":"？","star":3,"baseMas":14,"notes":1299,"archive":{"stamp":"20240425144853","players":1842,"counts":{"max":3,"sssp":58,"sss":80,"ssp":97,"ss":139,"s":686,"aj":45,"fc":74}}},
 8234:{"title":"きゅうりバーにダイブ","kanji":"光","star":1,"baseMas":14.3,"archive":{"stamp":"20231203075944","players":1550,"counts":{"max":168,"sssp":637,"sss":901,"ssp":1142,"ss":1343,"s":1506,"aj":424,"fc":524}}},
 8235:{"title":"XL TECHNO -More Dance Remix-","kanji":"割","star":4,"baseMas":14.5,"archive":{"stamp":"20231203075944","players":1898,"counts":{"max":0,"sssp":3,"sss":11,"ssp":29,"ss":86,"s":491,"aj":2,"fc":3}}},
 8236:{"title":"Elemental Ethnic","kanji":"止","star":2,"baseMas":14.9,"archive":{"stamp":"20231203075944","players":1338,"counts":{"max":8,"sssp":135,"sss":250,"ssp":421,"ss":747,"s":1272,"aj":100,"fc":190}}},
 8237:{"title":"アルストロメリア","kanji":"蔵","star":4,"baseMas":12.5,"notes":1641,"archive":{"stamp":"20241210151330","players":3289,"counts":{"max":0,"sssp":4,"sss":18,"ssp":62,"ss":280,"s":1954,"aj":4,"fc":8}}},
 8239:{"title":"ダブルラリアット","kanji":"割","star":1,"baseMas":11.3,"archive":{"stamp":"20231203075944","players":1005,"counts":{"max":2,"sssp":32,"sss":120,"ssp":302,"ss":613,"s":907,"aj":8,"fc":18}}},
 8241:{"title":"Aragami","kanji":"光","star":1,"baseMas":14.6,"notes":1404,"archive":{"stamp":"20240425144853","players":2019,"counts":{"max":639,"sssp":1113,"sss":1472,"ssp":1731,"ss":1917,"s":2001,"aj":790,"fc":794}}},
 8242:{"title":"Love & Justice","kanji":"狂","star":5,"baseMas":15.2,"notes":2354,"archive":{"stamp":"20250419212532","players":4184,"counts":{"max":0,"sssp":0,"sss":0,"ssp":0,"ss":13,"s":2387,"aj":0,"fc":3}}},
 8251:{"title":"Baqeela","kanji":"撃","star":3,"baseMas":14.1,"notes":2122,"archive":{"stamp":"20241210151330","players":2083,"counts":{"max":1,"sssp":23,"sss":56,"ssp":107,"ss":257,"s":1357,"aj":9,"fc":19}}},
 8253:{"title":"創世のコンツェルティーナ","kanji":"蔵","star":3,"baseMas":13.4,"notes":1930,"archive":{"stamp":"20241210151330","players":2210,"counts":{"max":0,"sssp":139,"sss":405,"ssp":902,"ss":1647,"s":2157,"aj":65,"fc":217}}},
 8254:{"title":"さんさーら！","kanji":"？","star":2,"baseMas":12.7,"notes":1930,"archive":{"stamp":"20241210151330","players":2215,"counts":{"max":3,"sssp":59,"sss":88,"ssp":112,"ss":154,"s":338,"aj":42,"fc":68}}},
 8255:{"title":"ENDYMION","kanji":"招","star":4,"baseMas":15.4,"notes":1229,"archive":{"stamp":"20250905190812","players":4423,"counts":{"max":0,"sssp":1,"sss":3,"ssp":8,"ss":42,"s":1264,"aj":1,"fc":32}}},
 8256:{"title":"The Metaverse -First story of the SeelischTact-","kanji":"光","star":3,"baseMas":15.7,"notes":3435,"archive":{"stamp":"20250419212532","players":4168,"counts":{"max":12,"sssp":371,"sss":1047,"ssp":1929,"ss":3028,"s":3948,"aj":76,"fc":98}}},
 8257:{"title":"Satellite System ft.Diana Chiaki","kanji":"止","star":4,"baseMas":14.3,"notes":1043,"archive":{"stamp":"20240425144853","players":960,"counts":{"max":2,"sssp":22,"sss":26,"ssp":28,"ss":31,"s":80,"aj":17,"fc":29}}},
 8258:{"title":"ホーリーサンバランド","kanji":"狂","star":5,"baseMas":15,"notes":2614,"archive":{"stamp":"20250419212532","players":3395,"counts":{"max":0,"sssp":0,"sss":2,"ssp":17,"ss":136,"s":2176,"aj":0,"fc":5}}},
 8260:{"title":"4月1日でございました","kanji":"嘘","star":3,"baseMas":14.8,"archive":{"stamp":"20260421170932","players":715,"counts":{"max":0,"sssp":4,"sss":14,"ssp":28,"ss":75,"s":415,"aj":1,"fc":1}}},
 8261:{"title":"痛快リズムアクション「B.B.K.K.B.K.K.」","kanji":"覚","star":2,"baseMas":14.2,"notes":1500,"archive":{"stamp":"20250419212532","players":1794,"counts":{"max":11,"sssp":57,"sss":78,"ssp":109,"ss":183,"s":754,"aj":46,"fc":51}}},
 8262:{"title":"なにやってもうまくいかない","kanji":"光","star":2,"baseMas":12.7,"notes":1289,"archive":{"stamp":"20240425144853","players":938,"counts":{"max":10,"sssp":90,"sss":244,"ssp":513,"ss":771,"s":909,"aj":41,"fc":372}}},
 8263:{"title":"Aleph-0","kanji":"避","star":5,"baseMas":14.9,"notes":5735,"archive":{"stamp":"20250905190812","players":3244,"counts":{"max":0,"sssp":6,"sss":33,"ssp":105,"ss":316,"s":2156,"aj":3,"fc":5}}},
 8266:{"title":"お空のニュークリアフュージョン道場","kanji":"両","star":2,"baseMas":13.5,"notes":2773,"archive":{"stamp":"20241210151330","players":1133,"counts":{"max":8,"sssp":162,"sss":325,"ssp":553,"ss":845,"s":1084,"aj":68,"fc":130}}},
 8269:{"title":"月の光","kanji":"蔵","star":4,"baseMas":14.7,"notes":466,"archive":{"stamp":"20241210151330","players":2409,"counts":{"max":0,"sssp":9,"sss":11,"ssp":16,"ss":29,"s":197,"aj":10,"fc":37}}},
 8271:{"title":"タイムカプセル","kanji":"時","star":3,"baseMas":12.9,"notes":2134,"archive":{"stamp":"20250419212532","players":1071,"counts":{"max":13,"sssp":95,"sss":145,"ssp":184,"ss":282,"s":883,"aj":75,"fc":95}}},
 8273:{"title":"【ゆっくり実況】ゆっくりペンギンが怒槌をやってみた！ Part1","kanji":"嘘","star":4,"baseMas":null,"notes":2615,"archive":null},
 8274:{"title":"ラストバトル ～サシュウとの戦い～","kanji":"嘘","star":3,"baseMas":null,"notes":2897,"archive":{"stamp":"20260421170932","players":857,"counts":{"max":0,"sssp":0,"sss":0,"ssp":0,"ss":9,"s":101,"aj":0,"fc":0}}},
 8278:{"title":"セカイはまだ始まってすらいない","kanji":"招","star":1,"baseMas":12.2,"notes":1060,"archive":{"stamp":"20250419212532","players":2307,"counts":{"max":20,"sssp":354,"sss":779,"ssp":1244,"ss":1757,"s":2199,"aj":208,"fc":690}}},
 8279:{"title":"フリーフォール","kanji":"跳","star":1,"baseMas":14,"notes":1894,"archive":{"stamp":"20240425144853","players":823,"counts":{"max":4,"sssp":133,"sss":253,"ssp":431,"ss":630,"s":794,"aj":69,"fc":136}}},
 8284:{"title":"強風オールバック","kanji":"弾","star":3,"baseMas":12.8,"notes":1658,"archive":{"stamp":"20250905190812","players":1534,"counts":{"max":1,"sssp":23,"sss":63,"ssp":237,"ss":632,"s":1392,"aj":8,"fc":63}}},
 8285:{"title":"強風オールバック","kanji":"避","star":2,"baseMas":12.8,"notes":2450,"archive":{"stamp":"20250905190812","players":1707,"counts":{"max":7,"sssp":29,"sss":45,"ssp":72,"ss":159,"s":792,"aj":15,"fc":18}}},
 8288:{"title":"Elemental Creation","kanji":"跳","star":4,"baseMas":14.5,"notes":2971,"archive":{"stamp":"20250905190812","players":1320,"counts":{"max":0,"sssp":27,"sss":64,"ssp":147,"ss":324,"s":827,"aj":9,"fc":42}}},
 8291:{"title":"分からない","kanji":"？","star":2,"baseMas":14.2,"notes":2202,"archive":{"stamp":"20250905190812","players":1283,"counts":{"max":9,"sssp":183,"sss":414,"ssp":683,"ss":956,"s":1236,"aj":76,"fc":141}}},
 8302:{"title":"猫祭り","kanji":"嘘","star":2,"baseMas":12.3,"notes":2025,"archive":{"stamp":"20260421170932","players":1332,"counts":{"max":0,"sssp":83,"sss":146,"ssp":196,"ss":272,"s":522,"aj":52,"fc":102}}}
};

// Ridge coefficients fitted on the 62 sampled active WE charts (2026-11-18
// chunirec snapshot). Features:
// A: [1, logit(SSS+), logit(SSS), logit(SS+), logit(SS), logit(S), log(players), star, baseMas]
// B: same without SSS+ (2021-11 → 2023-02 Wayback tables have no SSS+ column).
// LOO MAE on the 58 charts with a resolved base constant: 0.174 (A) / 0.182 (B).
const STATS_MODEL_A_204 = [12.434, -0.165, 0.126, -0.005, -0.238, 0.080, 0.142, 0.111, 0.048];
const STATS_MODEL_B_204 = [12.396, -0.148, 0.237, -0.418, 0.147, 0.155, 0.127, 0.047];

// Mean residual (current v188 ext − model prediction from the archived table)
// over the active charts present in each Wayback snapshot. This removes the
// player-base drift between the archived era and the 2026 calibration.
const ERA_OFFSET_204 = {
  '20211130001429': 0.168,
  '20220514133533': 0.130,
  '20220714151747': 0.138,
  '20220930100551': 0.116,
  '20230203104415': 0.082,
  '20230609215927': 0.049,
  '20231203075944': 0.067,
  '20240308232808': 0.063,
  '20240425144853': 0.064,
  '20240722235928': 0.049,
  '20241210151330': 0.032,
  '20250419212532': 0.032,
  '20250905190812': 0.032,
  '20251215210415': 0.027,
  '20260421170932': 0.009
};

const STAR_PRIOR_COEFF_188 = { 1: 0, 2: 0.5273525731920512, 3: 1.048467345066266, 4: 1.497978563683333, 5: 1.8965322378846787 };
const V188_PRIOR_INTERCEPT = 7.942240804070108;
const V188_PRIOR_BASE = 0.3486779547919163;
const CLAMP_LO = 11.80;
const CLAMP_HI = 16.15;

const normTitle = value => String(value || '')
  .replace(/^\[[^\]]{1,4}\]\s*/, '')
  .replace(/^(.+)【[^】]{1,20}】$/, '$1')
  .replace(/`\[[^\]]+\]`/g, '')
  .replace(/[\s\u3000]+/g, '')
  .replace(/[’']/g, "'")
  .toLowerCase();

const normTitleKey205 = value => normTitle(
  String(value || '').replace(/^[\[【][^\]】]{1,4}[\]】]\s*/, '')
).replace(/[^\p{L}\p{N}~!]+/gu, '');

const clamp = (value, lo, hi) => Math.min(hi, Math.max(lo, value));
const logit = (p, lo = 0.0003, hi = 0.9997) => Math.log(clamp(p, lo, hi) / (1 - clamp(p, lo, hi)));
const dot = (weights, features) => features.reduce((sum, value, index) => sum + value * weights[index], 0);
const clampTwo = value => Math.round(clamp(value, CLAMP_LO, CLAMP_HI) * 100) / 100;

function solveLinearSystem(matrix, vector) {
  const n = vector.length;
  const m = matrix.map((row, index) => [...row, vector[index]]);
  for (let i = 0; i < n; i++) {
    let pivot = i;
    for (let r = i + 1; r < n; r++) if (Math.abs(m[r][i]) > Math.abs(m[pivot][i])) pivot = r;
    [m[i], m[pivot]] = [m[pivot], m[i]];
    const divisor = m[i][i] || 1e-12;
    for (let c = i; c <= n; c++) m[i][c] /= divisor;
    for (let r = 0; r < n; r++) {
      if (r === i) continue;
      const factor = m[r][i];
      for (let c = i; c <= n; c++) m[r][c] -= factor * m[i][c];
    }
  }
  return m.map(row => row[n]);
}

function fitOls(features, targets, ridge = 1e-9) {
  const width = features[0].length;
  const normal = Array.from({ length: width }, () => new Array(width).fill(0));
  const rhs = new Array(width).fill(0);
  for (let i = 0; i < features.length; i++) {
    for (let a = 0; a < width; a++) {
      rhs[a] += features[i][a] * targets[i];
      for (let b = 0; b < width; b++) normal[a][b] += features[i][a] * features[i][b];
    }
  }
  for (let a = 1; a < width; a++) normal[a][a] += ridge;
  return solveLinearSystem(normal, rhs);
}

function median(values) {
  const sorted = values.filter(Number.isFinite).sort((a, b) => a - b);
  return sorted.length ? sorted[Math.floor(sorted.length / 2)] : null;
}

function metrics(targets, predictions) {
  const mean = targets.reduce((sum, value) => sum + value, 0) / targets.length;
  const error = targets.reduce((sum, value, index) => sum + (value - predictions[index]) ** 2, 0);
  const total = targets.reduce((sum, value) => sum + (value - mean) ** 2, 0);
  return {
    mae: targets.reduce((sum, value, index) => sum + Math.abs(value - predictions[index]), 0) / targets.length,
    r2: total ? 1 - error / total : 0
  };
}

function loadHistorySnapshots() {
  const raw = readSrc('history-snapshots.json');
  const snapshots = {};
  for (const [version, snapshot] of Object.entries(raw)) {
    if (!snapshot?.gzip) continue;
    snapshots[version] = JSON.parse(zlib.gunzipSync(Buffer.from(snapshot.gzip, 'base64')).toString('utf8'));
  }
  return snapshots;
}

async function fetchDivingFish() {
  const cachePath = path.join(os.tmpdir(), 'deepchuni-divingfish-music-204.json');
  let cached = null;
  try { cached = JSON.parse(fs.readFileSync(cachePath, 'utf8')); } catch {}
  const fresh = cached && Date.now() - fs.statSync(cachePath).mtimeMs < 12 * 3600 * 1000;
  if (fresh) return cached;
  try {
    const response = await fetch('https://www.diving-fish.com/api/chunithmprober/music_data', {
      signal: AbortSignal.timeout(30000),
      headers: { 'User-Agent': 'DeepChuni-v204-backfill' }
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    fs.writeFileSync(cachePath, JSON.stringify(data));
    return data;
  } catch (error) {
    if (cached) {
      console.warn(`[warn] Diving-Fish refresh failed (${error.message}); using cached copy.`);
      return cached;
    }
    console.warn(`[warn] Diving-Fish unavailable (${error.message}); local catalog/history/sdvx still cover every embedded legacy id.`);
    return [];
  }
}

function buildWeRecords({ catalog, deletedJp, sdvx, snapshots, df }) {
  const masById = new Map();
  const priority = {
    sdvx: 1,
    divingfish: 2,
    'hist22000.songs': 3,
    'hist23000.songs': 4,
    catalog: 5,
    'hist25000.we': 6
  };
  const records = new Map();
  const apply = (id, patch, source) => {
    const numeric = Number(id);
    if (!(numeric >= 8000)) return;
    let record = records.get(numeric);
    if (!record) {
      record = { id: numeric, priority: 0, sources: [] };
      records.set(numeric, record);
    }
    record.sources.push(source);
    const rank = priority[source] || 0;
    if (rank >= record.priority) {
      for (const [key, value] of Object.entries(patch)) {
        if (value !== null && value !== undefined && value !== '') record[key] = value;
      }
      record.priority = rank;
    } else {
      for (const [key, value] of Object.entries(patch)) {
        if (record[key] == null && value !== null && value !== undefined && value !== '') record[key] = value;
      }
    }
  };
  const applySong = (song, source) => {
    const chart = (song.difficulties || []).find(item => Number(item.difficulty) === 5) || {};
    apply(song.id, {
      title: song.title,
      kanji: chart.kanji,
      star: chart.star ? Number(chart.star) : null,
      origin: chart.origin_id ? Number(chart.origin_id) : null,
      notes: chart.notes?.total ? Number(chart.notes.total) : null,
      version: song.version
    }, source);
  };

  for (const song of catalog.songs || []) if (Number(song.id) >= 8000) applySong(song, 'catalog');
  for (const version of ['22000', '23000']) {
    const snapshot = snapshots[version];
    if (!snapshot) continue;
    for (const song of snapshot.songs || []) if (Number(song.id) >= 8000) applySong(song, `hist${version}.songs`);
  }
  const current = snapshots['25000'];
  if (current) for (const song of current.worldsEndSongs || []) applySong(song, 'hist25000.we');

  const sdvxRows = [];
  for (const row of sdvx.weList || []) {
    const match = /^(.+?)☆(\d)$/.exec(String(row[3] || ''));
    const parsed = {
      weId: Number(row[6]),
      title: row[1],
      kanji: match ? match[1] : null,
      star: match ? Number(match[2]) : null,
      base: Number(row[7]) || null,
      deleted: Number(row[8]) === 1
    };
    sdvxRows.push(parsed);
    if (parsed.weId >= 8000) {
      apply(parsed.weId, { title: parsed.title, kanji: parsed.kanji, star: parsed.star, origin: parsed.base }, 'sdvx');
    }
  }
  for (const item of (df || []).filter(entry => Number(entry.id) >= 8000)) {
    const kanji = item.level?.[5] && item.level[5] !== 'undefined'
      ? item.level[5]
      : (/^\[([^\]]+)\]/.exec(item.title || '') || [])[1] || null;
    apply(item.id, {
      title: String(item.title || '').replace(/^\[[^\]]+\]\s*/, ''),
      kanji,
      notes: Number(item.charts?.[5]?.combo) || null,
      dfFrom: item.basic_info?.from || ''
    }, 'divingfish');
  }
  // Deleted sdvx rows have weId=0; use them to fill star/kanji/origin on DF ids.
  for (const record of records.values()) {
    if (record.star) continue;
    const candidates = sdvxRows.filter(row => normTitle(row.title) === normTitle(record.title) && (!record.kanji || row.kanji === record.kanji));
    if (!candidates.length) continue;
    const pick = candidates.find(row => row.deleted) || candidates[0];
    if (!pick.star) continue;
    record.star = pick.star;
    record.kanji = record.kanji || pick.kanji;
    record.origin = record.origin || pick.base;
  }

  const songs = new Map();
  const putSong = (song, rank) => {
    const id = Number(song?.id);
    if (!id || id >= 8000) return;
    const existing = songs.get(id);
    if (!existing || rank > existing.rank) songs.set(id, { song, rank });
  };
  for (const song of catalog.songs || []) putSong(song, 2);
  if (current) for (const song of current.songs || []) putSong(song, 3);
  for (const song of deletedJp.songs || []) putSong(song, 1);
  const titleIndex = new Map();
  for (const entry of songs.values()) {
    const key = normTitle(entry.song.title);
    if (!titleIndex.has(key)) titleIndex.set(key, entry.song);
  }
  const masOf = song => {
    const chart = (song?.difficulties || []).find(item => Number(item.difficulty) === 3);
    return chart && Number.isFinite(Number(chart.level_value)) ? Number(chart.level_value) : null;
  };
  const deletedById = new Map((deletedJp.songs || []).map(song => [Number(song.id), song]));
  for (const record of records.values()) {
    let base = record.origin && songs.get(Number(record.origin))?.song;
    if (!base && record.origin && deletedById.has(Number(record.origin))) base = deletedById.get(Number(record.origin));
    if (!base) base = titleIndex.get(normTitle(record.title));
    record.baseId = base ? Number(base.id) : null;
    record.baseTitle = base?.title || null;
    record.baseMas = masOf(base);
  }
  for (const [id, entry] of songs) masById.set(Number(id), masOf(entry.song));
  for (const song of deletedJp.songs || []) {
    if (!masById.has(Number(song.id))) masById.set(Number(song.id), masOf(song));
  }
  return { records, masById };
}

function v188Prior(star, baseMas) {
  const coeff = STAR_PRIOR_COEFF_188[star] || 0;
  return V188_PRIOR_INTERCEPT + coeff + V188_PRIOR_BASE * baseMas;
}

function linearPrior(star, baseMas, notes, model) {
  return dot(model.weights, [1, star, baseMas ?? model.baseMedian, (notes ?? model.notesMedian) / 1000]);
}

function blendedPrior(star, baseMas, notes, model) {
  const linear = linearPrior(star, baseMas, notes, model);
  const base = baseMas ?? model.baseMedian;
  if (star === 1) return 0.7 * v188Prior(1, base) + 0.3 * linear;
  if (star === 2) return 0.5 * v188Prior(2, base) + 0.5 * linear;
  return linear;
}

function statsEstimate(archive, star, baseMas) {
  const counts = archive.counts || {};
  const players = Number(archive.players);
  if (!(players > 0)) return null;
  if (counts.sssp !== null && counts.sssp !== undefined) {
    return dot(STATS_MODEL_A_204, [
      1,
      logit((counts.sssp || 0) / players),
      logit((counts.sss || 0) / players),
      logit((counts.ssp || 0) / players),
      logit((counts.ss || 0) / players),
      logit((counts.s || 0) / players),
      Math.log(players),
      star,
      baseMas
    ]) + (ERA_OFFSET_204[archive.stamp] || 0);
  }
  return dot(STATS_MODEL_B_204, [
    1,
    logit((counts.sss || 0) / players),
    logit((counts.ssp || 0) / players),
    logit((counts.ss || 0) / players),
    logit((counts.s || 0) / players),
    Math.log(players),
    star,
    baseMas
  ]) + (ERA_OFFSET_204[archive.stamp] || 0);
}

function adjustmentCap(star) {
  if (star >= 5) return 0.11;
  if (star === 4) return 0.12;
  return 0.22;
}

function computeValue(row, model) {
  const base = row.baseMas ?? model.baseMedian;
  const prior = blendedPrior(row.star, base, row.notes, model);
  const estimate = row.archive ? statsEstimate(row.archive, row.star, base) : null;
  const adjustment = estimate == null ? 0 : clamp(0.6 * (estimate - prior), 0, adjustmentCap(row.star));
  const value = clampTwo(prior + adjustment);
  return { prior, estimate, adjustment, value };
}

// v205 compact WE fallback maps
// ------------------------------
// `wo` keys: "<originId>:<kanji>" then "<originId>" (preferred active/star chart).
// `wt` keys: "<normalized base title>:<kanji>" then "<normalized base title>".
// Values are integer hundredths in the exact extOnly format used by `m`.
const hundredthsOf = raw => {
  if (typeof raw === 'number' && Number.isFinite(raw)) return Math.round(raw);
  if (Array.isArray(raw) && raw.length >= 3 && Number.isFinite(Number(raw[2]))) return Math.round(Number(raw[2]));
  if (Array.isArray(raw) && raw.length >= 2 && Number.isFinite(Number(raw[1]))) return Math.round(Number(raw[1]));
  return null;
};

function fallbackRank(entry) {
  return (entry.active ? 100 : 0) + (Number(entry.star) || 0);
}

function setPreferred(map, key, entry) {
  if (!key || !Number.isInteger(entry?.value)) return;
  const isMap = map instanceof Map;
  const current = isMap ? map.get(key) : map[key];
  if (current && fallbackRank(entry) <= fallbackRank(current)) return;
  if (isMap) map.set(key, entry);
  else map[key] = entry;
}

function parseSdvxWeRows(sdvx) {
  const rows = [];
  for (const row of sdvx.weList || []) {
    const match = /^(.+?)☆(\d)$/.exec(String(row[3] || ''));
    rows.push({
      weId: Number(row[6]) || 0,
      title: row[1],
      artist: row[2] || '',
      kanji: match ? match[1] : String(row[3] || '').replace(/☆\d$/, '') || null,
      star: match ? Number(match[2]) : null,
      base: Number(row[7]) || 0,
      deleted: Number(row[8]) === 1
    });
  }
  return rows;
}

function buildWeFallbacks({ map, records, sdvx, legacyIds, masById, model }) {
  const sdvxRows = parseSdvxWeRows(sdvx);
  const sdvxByTitleKanji = new Map();
  const sdvxByTitle = new Map();
  for (const row of sdvxRows) {
    if (!row.title) continue;
    const title = normTitleKey205(row.title);
    if (row.kanji) setPreferred(sdvxByTitleKanji, title + '|' + row.kanji, { ...row, value: 0, active: !row.deleted });
    setPreferred(sdvxByTitle, title, { ...row, value: 0, active: !row.deleted });
  }
  const knownById = new Map();
  const sdvxByWeId = new Map();
  for (const row of sdvxRows) if (row.weId >= 8000 && !sdvxByWeId.has(row.weId)) sdvxByWeId.set(row.weId, row);
  for (const [key, raw] of Object.entries(map)) {
    const [idText, levelText] = key.split(':');
    if (Number(levelText) !== 5) continue;
    const id = Number(idText);
    if (!(id >= 8000)) continue;
    const value = hundredthsOf(raw);
    if (value == null) continue;
    const record = records.get(id) || {};
    const embedded = LEGACY_WE_204[id] || null;
    const title = record.title || embedded?.title || null;
    const kanji = record.kanji || embedded?.kanji || null;
    const sdvxRow = sdvxByWeId.get(id)
      || (title && kanji ? sdvxByTitleKanji.get(normTitleKey205(title) + '|' + kanji) : null)
      || (title ? sdvxByTitle.get(normTitleKey205(title)) : null)
      || null;
    const origin = Number(record.origin || sdvxRow?.base) || null;
    knownById.set(id, {
      id,
      title,
      kanji: kanji || sdvxRow?.kanji || null,
      star: Number(record.star || embedded?.star || sdvxRow?.star) || null,
      origin,
      baseMas: record.baseMas ?? embedded?.baseMas ?? masById.get(Number(origin)) ?? null,
      notes: record.notes ?? embedded?.notes ?? null,
      value,
      active: sdvxRow ? !sdvxRow.deleted : !legacyIds.has(id)
    });
  }
  const knownByTitleKanji = new Map();
  const knownByTitle = new Map();
  for (const entry of knownById.values()) {
    if (!entry.title) continue;
    const title = normTitleKey205(entry.title);
    if (entry.kanji) setPreferred(knownByTitleKanji, title + '|' + entry.kanji, entry);
    setPreferred(knownByTitle, title, entry);
  }

  const wo = {};
  const wt = {};
  const all = [];
  for (const entry of knownById.values()) all.push({ ...entry, deleted: !entry.active });
  for (const row of sdvxRows) {
    if (!row.title || !row.kanji) continue;
    const known = knownById.get(row.weId)
      || knownByTitleKanji.get(normTitleKey205(row.title) + '|' + row.kanji)
      || null;
    let value = known?.value ?? null;
    if (value == null) {
      const computed = computeValue({
        star: row.star,
        baseMas: masById.get(Number(row.base)) ?? null,
        notes: null,
        archive: null
      }, model);
      // Transfer the archived-era uplift measured on a sibling WE variant of
      // the same title (e.g. Gate of Fate [改☆3] → [敷☆4]) so historical
      // duplicates keep the calibration of their era/player pool.
      const sibling = knownByTitle.get(normTitleKey205(row.title)) || null;
      let calibration = 0;
      if (sibling && Number.isInteger(sibling.star) && sibling.star >= 1 && sibling.star <= 5) {
        const siblingPrior = computeValue({
          star: sibling.star,
          baseMas: sibling.baseMas ?? null,
          notes: sibling.notes ?? null,
          archive: null
        }, model).value;
        calibration = clamp(sibling.value / 100 - siblingPrior, -0.40, 0.40);
      }
      value = Math.round(clampTwo(computed.value + calibration) * 100);
    }
    all.push({
      id: row.weId || null,
      title: row.title,
      kanji: row.kanji,
      star: row.star,
      origin: row.base || null,
      value,
      active: !row.deleted
    });
  }

  for (const entry of all) {
    if (!Number.isInteger(entry.value) || !entry.title || !entry.kanji) continue;
    const title = normTitleKey205(entry.title);
    const origin = Number(entry.origin) || null;
    if (origin) {
      setPreferred(wo, origin + ':' + entry.kanji, entry);
      setPreferred(wo, String(origin), entry);
    }
    setPreferred(wt, title + ':' + entry.kanji, entry);
    setPreferred(wt, title, entry);
  }

  // Keep the map compact: drop a title+kanji key when it resolves to exactly
  // the same value as its title-only fallback (lookup order stays identical).
  for (const key of Object.keys(wt)) {
    const sep = key.lastIndexOf(':');
    if (sep <= 0) continue;
    const title = key.slice(0, sep);
    if (wt[title] && wt[title].value === wt[key].value) delete wt[key];
  }
  // Same for origin aliases that duplicate the origin default. The lookup
  // path falls back to `wo[originId]`, so resolution is identical; the four
  // documented WE fixtures are kept as regression canaries.
  const keepWoAliases = new Set(['317:狂', '63:改', '63:敷', '1033:半']);
  for (const key of Object.keys(wo)) {
    const sep = key.indexOf(':');
    if (sep <= 0 || keepWoAliases.has(key)) continue;
    const origin = key.slice(0, sep);
    if (wo[origin] && wo[origin].value === wo[key].value) delete wo[key];
  }

  const toValue = map => Object.fromEntries(Object.entries(map).map(([key, entry]) => [key, entry.value]));
  return { wo: toValue(wo), wt: toValue(wt) };
}

async function main() {
  const data = JSON.parse(fs.readFileSync(fittedPath, 'utf8'));
  const map = data.m || {};
  const beforeEntries = new Map(Object.entries(map));
  const beforeHash = crypto.createHash('sha256').update(JSON.stringify(Object.entries(map))).digest('hex');
  const catalog = readSrc('catalog-24000.json');
  const deletedJp = readSrc('deleted-songs-jp.json');
  const sdvx = readSrc('sdvxin-charts151.json');
  const snapshots = loadHistorySnapshots();
  const df = await fetchDivingFish();
  const { records, masById } = buildWeRecords({ catalog, deletedJp, sdvx, snapshots, df });

  const legacyIds = new Set(Object.keys(LEGACY_WE_204).map(Number));
  const existingWeIds = Object.keys(map).map(key => Number(key.split(':')[0])).filter(id => id >= 8000);
  const activeIds = [...new Set(existingWeIds.filter(id => !legacyIds.has(id)))];
  const activeRows = activeIds.map(id => {
    const record = records.get(id) || {};
    const raw = map[`${id}:5`];
    const ext = Array.isArray(raw) ? raw[1] / 100 : raw / 100;
    return { id, star: Number(record.star), baseMas: record.baseMas ?? null, notes: record.notes ?? null, ext };
  }).filter(row => Number.isInteger(row.star) && row.star >= 1 && row.star <= 5);
  if (activeRows.length !== 79) {
    console.warn(`[warn] Expected 79 active WE calibration charts, found ${activeRows.length}.`);
  }
  const baseMedian = median(activeRows.map(row => row.baseMas));
  const notesMedian = median(activeRows.map(row => row.notes));
  const features = activeRows.map(row => [1, row.star, row.baseMas ?? baseMedian, (row.notes ?? notesMedian) / 1000]);
  const targets = activeRows.map(row => row.ext);
  const weights = fitOls(features, targets);
  const model = { weights, baseMedian, notesMedian };
  const priorFit = metrics(targets, features.map(feature => dot(weights, feature)));
  console.log(`[calibration] active WE=${activeRows.length} baseMedian=${baseMedian} notesMedian=${notesMedian} priorMAE=${priorFit.mae.toFixed(3)} priorR2=${priorFit.r2.toFixed(3)}`);

  const rows = [];
  const addRow = row => {
    const key = `${row.id}:5`;
    if (map[key] != null) return { ...row, value: Array.isArray(map[key]) ? map[key][1] / 100 : map[key] / 100, skipped: true };
    const computed = computeValue(row, model);
    const stored = Math.round(computed.value * 100);
    if (!Number.isInteger(stored) || stored < 1180 || stored > 1615) throw new Error(`Out-of-range value for ${row.id}: ${computed.value}`);
    map[key] = stored;
    return { ...row, ...computed, stored, skipped: false };
  };

  for (const [idText, embedded] of Object.entries(LEGACY_WE_204)) {
    const id = Number(idText);
    const record = records.get(id);
    rows.push(addRow({
      id,
      title: record?.title || embedded.title,
      kanji: record?.kanji || embedded.kanji,
      star: Number(record?.star || embedded.star),
      baseMas: record?.baseMas ?? embedded.baseMas ?? null,
      notes: record?.notes ?? embedded.notes ?? null,
      archive: embedded.archive || null
    }));
  }
  // Future-proof: any WE chart discoverable from local sources that is not in
  // the embedded 88-row table is added with the prior only.
  for (const record of records.values()) {
    if (legacyIds.has(record.id) || activeIds.includes(record.id)) continue;
    if (map[`${record.id}:5`] != null) continue;
    if (!Number.isInteger(record.star) || record.star < 1 || record.star > 5) continue;
    rows.push(addRow({
      id: record.id,
      title: record.title,
      kanji: record.kanji,
      star: record.star,
      baseMas: record.baseMas ?? null,
      notes: record.notes ?? null,
      archive: null
    }));
  }

  const added = rows.filter(row => !row.skipped);
  const totalWe = Object.keys(map).filter(key => Number(key.split(':')[0]) >= 8000).length;
  const totalRegular = Object.keys(map).length - totalWe;
  for (const [key, value] of beforeEntries) {
    if (JSON.stringify(map[key]) !== JSON.stringify(value)) throw new Error(`Existing fitted-constant entry changed: ${key}`);
  }
  const afterHash = crypto.createHash('sha256').update(JSON.stringify(Object.entries(map).filter(([key]) => beforeEntries.has(key)))).digest('hex');
  if (beforeHash !== afterHash) throw new Error('Existing fitted-constant entries changed; aborting write.');

  // v205: compact WE ID/title/metadata fallbacks for base-song ids, historical
  // duplicate WE ids and (title, kanji, star) metadata.
  const { wo, wt } = buildWeFallbacks({ map, records, sdvx, legacyIds, masById, model });
  const beforeSize = fs.statSync(fittedPath).size;
  const nextWo = JSON.stringify(wo);
  const nextWt = JSON.stringify(wt);
  const mapsChanged = JSON.stringify(data.wo || null) !== nextWo || JSON.stringify(data.wt || null) !== nextWt;

  if (added.length || mapsChanged) {
    data.count = Object.keys(map).length;
    data.date = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    data.m = map;
    data.wo = wo;
    data.wt = wt;
    fs.writeFileSync(fittedPath, JSON.stringify(data) + '\n');
  } else {
    console.log('[no-op] All legacy WE charts and fallback maps already present; file left untouched.');
  }
  const afterSize = fs.statSync(fittedPath).size;

  const named = [8087, 8196, 8229, 8141, 8242, 8255, 8256, 8263];
  const namedRows = named.map(id => rows.find(row => row.id === id)).filter(Boolean);
  console.log(`[result] WE before=${existingWeIds.length} after=${totalWe} regular=${totalRegular} added=${added.length} count=${Object.keys(map).length}`);
  console.log('[named]');
  for (const row of namedRows) {
    console.log(`  ${row.id} ${row.title} [${row.kanji}☆${row.star}] base=${row.baseMas ?? '—'} prior=${row.prior?.toFixed(2) ?? '—'} archive=${row.estimate?.toFixed(2) ?? '—'} value=${Number(row.value).toFixed(2)}`);
  }
  console.log('[added rows]');
  for (const row of added.sort((a, b) => a.id - b.id)) {
    console.log(`  ${row.id}:5 ${row.title} [${row.kanji}☆${row.star}] base=${row.baseMas ?? '—'} notes=${row.notes ?? '—'} archive=${row.archive?.stamp ?? '—'} value=${row.value.toFixed(2)}`);
  }
  console.log(`[verify] existing hash ${beforeHash.slice(0, 16)}… => ${afterHash.slice(0, 16)}… (${beforeHash === afterHash ? 'unchanged' : 'CHANGED'})`);
  console.log(`[fallback] wo=${Object.keys(wo).length} wt=${Object.keys(wt).length} size ${beforeSize}→${afterSize}B (+${afterSize - beforeSize}B)`);
  for (const key of ['317:狂', '317', '63:改', '63:敷', '63', '1033:半', 'gateoffate:改', 'gateoffate:敷', 'gateoffate', 'air:狂', '《本能》～recoda:半']) {
    if (key in wo) console.log(`  wo[${key}] = ${(wo[key] / 100).toFixed(2)}`);
    if (key in wt) console.log(`  wt[${key}] = ${(wt[key] / 100).toFixed(2)}`);
  }
}

await main();
