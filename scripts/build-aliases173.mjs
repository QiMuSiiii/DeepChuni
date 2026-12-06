import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(__dirname, '..');
const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const srcDirIdx = args.indexOf('--sources-dir');
const SOURCES_DIR = srcDirIdx >= 0 && args[srcDirIdx + 1]
  ? path.resolve(args[srcDirIdx + 1])
  : 'C:\\Users\\Cheems\\.gemini\\antigravity\\brain\\5a08d48e-911b-4f08-8e24-89ab9271cb80\\scratch';

const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const readOptJson = (p) => (fs.existsSync(p) && fs.statSync(p).size > 2 ? readJson(p) : null);

// Load pinyin-pro from src/vendor/pinyin-pro-3.27.0.js
const pinyinSandbox = { globalThis: {}, self: {}, window: {} };
pinyinSandbox.globalThis = pinyinSandbox;
vm.runInNewContext(fs.readFileSync(path.join(REPO, 'src/vendor/pinyin-pro-3.27.0.js'), 'utf8'), pinyinSandbox);
const pinyinFn = pinyinSandbox.pinyinPro?.pinyin || pinyinSandbox.window?.pinyinPro?.pinyin;
if (typeof pinyinFn !== 'function') throw new Error('Failed to load pinyin-pro from src/vendor/pinyin-pro-3.27.0.js');

// Traditional / JP Shinjitai -> Simplified Chinese folding table
const KANJI_FOLD = {
  '櫻':'樱','桜':'樱','龍':'龙','竜':'龙','劍':'剑','剣':'剑','惡':'恶','悪':'恶',
  '樂':'乐','楽':'乐','邊':'边','辺':'边','澤':'泽','沢':'泽','聲':'声','夢':'梦',
  '愛':'爱','戀':'恋','國':'国','發':'发','発':'发','髪':'发','髮':'发','變':'变',
  '変':'变','點':'点','極':'极','終':'终','體':'体','審':'审','紅':'红','黒':'黑',
  '蒼':'苍','藍':'蓝','銀':'银','鐵':'铁','鉄':'铁','風':'风','雲':'云','電':'电',
  '無':'无','絕':'绝','絶':'绝','華':'华','響':'响','擊':'击','撃':'击','戰':'战',
  '戦':'战','轉':'转','転':'转','輪':'轮','迴':'回','廻':'回','歸':'归','帰':'归',
  '飛':'飞','鳥':'鸟','雙':'双','獨':'独','雜':'杂','雑':'杂','亂':'乱','滅':'灭',
  '壊':'坏','壞':'坏','聖':'圣','靈':'灵','霊':'灵','東':'东','亞':'亚','亜':'亚',
  '實':'实','実':'实','時':'时','間':'间','開':'开','關':'关','関':'关','門':'门',
  '問':'问','題':'题','聽':'听','聴':'听','見':'见','觀':'观','観':'观','覺':'觉',
  '覚':'觉','語':'语','說':'说','説':'说','話':'话','讀':'读','読':'读','詩':'诗',
  '戲':'戏','戯':'戏','劇':'剧','畫':'画','書':'书','寫':'写','眞':'真','僞':'伪',
  '偽':'伪','鏡':'镜','鐘':'钟','鈴':'铃','鍵':'键','鎖':'锁','鋼':'钢','銅':'铜',
  '飾':'饰','顏':'颜','顔':'颜','頭':'头','頸':'颈','齒':'齿','歯':'齿','淚':'泪',
  '涙':'泪','淵':'渊','淺':'浅','滿':'满','満':'满','漢':'汉','溫':'温','燈':'灯',
  '燒':'烧','焼':'烧','熱':'热','燭':'烛','煙':'烟','爐':'炉','爭':'争','為':'为',
  '號':'号','蟲':'虫','螢':'萤','蛍':'萤','蟻':'蚁','蝕':'蚀','衛':'卫','裝':'装',
  '裏':'里','裡':'里','複':'复','製':'制','規':'规','視':'视','親':'亲','計':'计',
  '記':'记','許':'许','設':'设','証':'证','證':'证','評':'评','詞':'词','試':'试',
  '誠':'诚','誓':'誓','誕':'诞','誘':'诱','調':'调','談':'谈','謀':'谋','謎':'谜',
  '謙':'谦','講':'讲','謝':'谢','謠':'谣','謡':'谣','護':'护','譽':'誉','讓':'让',
  '譲':'让','讚':'赞','讃':'赞','貝':'贝','貞':'贞','負':'负','財':'财','貧':'贫',
  '貨':'货','貫':'贯','責':'责','貴':'贵','買':'买','費':'费','貼':'贴','賀':'贺',
  '資':'资','賞':'赏','賢':'贤','賣':'卖','売':'卖','質':'质','賴':'赖','頼':'赖',
  '賺':'赚','賽':'赛','贈':'赠','贊':'赞','贏':'赢','贖':'赎','跡':'迹','躍':'跃',
  '軀':'躯','車':'车','軌':'轨','軍':'军','軒':'轩','軟':'软','輕':'轻','軽':'轻',
  '較':'较','載':'载','輝':'辉','輩':'辈','輸':'输','轟':'轰','辭':'辞','農':'农',
  '還':'还','這':'这','連':'连','進':'进','遊':'游','運':'运','過':'过','達':'达',
  '違':'违','遙':'遥','遠':'远','適':'适','選':'选','遺':'遗','遼':'辽','邁':'迈',
  '遷':'迁','遲':'迟','遅':'迟','鄉':'乡','郷':'乡','鄰':'邻','酔':'醉','醜':'丑',
  '醫':'医','釋':'释','釈':'释','長':'长','閃':'闪','閉':'闭','閑':'闲','閒':'闲',
  '閣':'阁','閱':'阅','閲':'阅','閻':'阎','闇':'暗','隊':'队','階':'阶','際':'际',
  '隱':'隐','隠':'隐','隻':'只','難':'难','離':'离','霧':'雾','覇':'霸','靜':'静',
  '頁':'页','頂':'顶','頃':'顷','項':'项','順':'顺','須':'须','預':'预','頑':'顽',
  '頒':'颁','頓':'顿','頗':'颇','領':'领','頰':'颊','頻':'频','顆':'颗','額':'额',
  '願':'愿','顛':'颠','類':'类','顧':'顾','顫':'颤','顯':'显','顕':'显','颯':'飒',
  '颶':'飓','飄':'飘','飢':'饥','飯':'饭','飲':'饮','飽':'饱','養':'养','餘':'余',
  '館':'馆','馬':'马','馭':'驭','馳':'驰','驅':'驱','駆':'驱','駁':'驳','駐':'驻',
  '駕':'驾','駒':'驹','騎':'骑','騙':'骗','騷':'骚','騒':'骚','驗':'验','験':'验',
  '驚':'惊','驛':'驿','駅':'驿','驟':'骤','鬥':'斗','闘':'斗','鬧':'闹','鬱':'郁',
  '魚':'鱼','鮮':'鲜','鯨':'鲸','鳴':'鸣','鳳':'凤','鴉':'鸦','鴨':'鸭','鴻':'鸿',
  '鴿':'鸽','鵝':'鹅','鶴':'鹤','鷹':'鹰','麗':'丽','麥':'麦','麵':'面','黃':'黄',
  '黨':'党','齊':'齐','斉':'齐','齋':'斋','斎':'斋','齡':'龄','齢':'龄','龜':'龟',
  '亀':'龟','呪':'咒','唄':'呗','暁':'晓','曉':'晓','暦':'历','曆':'历','殘':'残',
  '気':'气','氣':'气','浄':'净','淨':'净','満':'满','獣':'兽','獸':'兽','畳':'叠',
  '県':'县','砕':'碎','禮':'礼','禪':'禅','禍':'祸','稱':'称','穩':'稳','競':'竞',
  '筆':'笔','節':'节','籃':'篮','籠':'笼','粹':'粹','紋':'纹','納':'纳','純':'纯',
  '紙':'纸','級':'级','紛':'纷','紡':'纺','細':'细','紳':'绅','紹':'绍','紺':'绀',
  '組':'组','絆':'绊','経':'经','經':'经','結':'结','絞':'绞','絡':'络','給':'给',
  '統':'统','絵':'绘','繪':'绘','絹':'绢','継':'继','繼':'继','続':'续','續':'续',
  '維':'维','綱':'纲','網':'网','綴':'缀','綻':'绽','綜':'综','綠':'绿','緑':'绿',
  '緒':'绪','線':'线','締':'缔','編':'编','緩':'缓','緯':'纬','練':'练','縁':'缘',
  '緣':'缘','縄':'绳','繩':'绳','縛':'缚','縦':'纵','縱':'纵','縫':'缝','縮':'缩',
  '績':'绩','繊':'纤','纖':'纤','織':'织','繞':'绕','繭':'茧','罰':'罚','羅':'罗',
  '義':'义','聞':'闻','聯':'联','聰':'聪','職':'职','脈':'脉','脳':'脑','腦':'脑',
  '腳':'脚','脫':'脱','腸':'肠','騰':'腾','臓':'脏','臟':'脏','臨':'临','興':'兴',
  '舉':'举','舊':'旧','艦':'舰','艶':'艳','艷':'艳','葉':'叶','蓮':'莲','薔':'蔷',
  '薬':'药','藥':'药','蘇':'苏','蘭':'兰','処':'处','處':'处','虛':'虚','衆':'众',
  '衝':'冲','襲':'袭','觸':'触','訳':'译','譯':'译','訴':'诉','詠':'咏','詳':'详',
  '誇':'夸','認':'认','誤':'误','誰':'谁','論':'论','諸':'诸','諦':'谛','議':'议',
  '嵐':'岚','楓':'枫','緋':'绯','綺':'绮','絢':'绚','墮':'堕','墜':'坠','熾':'炽',
  '燼':'烬','煉':'炼','錬':'炼','獄':'狱','慟':'恸','嘆':'叹','嘯':'啸','嗚':'呜',
  '喚':'唤','啞':'哑','啓':'启','啟':'启','喪':'丧','厳':'严','嚴':'严','産':'产',
  '產':'产','億':'亿','僅':'仅','僕':'仆','従':'从','從':'从','倉':'仓','儀':'仪',
  '們':'们','価':'价','價':'价','優':'优','會':'会','傘':'伞','偉':'伟','伝':'传',
  '傳':'传','傷':'伤','倫':'伦','傭':'佣','俠':'侠','侶':'侣','偵':'侦','側':'侧',
  '僑':'侨','儉':'俭','債':'债','傾':'倾','儲':'储','児':'儿','兒':'儿','兌':'兑',
  '內':'内','岡':'冈','冊':'册','決':'决','況':'况','凍':'冻','淒':'凄','準':'准',
  '涼':'凉','減':'减','湊':'凑','凜':'凛','幾':'几','憑':'凭','凱':'凯','鑿':'凿',
  '劃':'划','劉':'刘','則':'则','剛':'刚','創':'创','刪':'删','別':'别','剤':'剂',
  '劑':'剂','剝':'剥','勧':'劝','勸':'劝','辦':'办','務':'务','動':'动','勵':'励',
  '勁':'劲','労':'劳','勞':'劳','勢':'势','勲':'勋','勳':'勋','勻':'匀','匯':'汇',
  '區':'区','協':'协','単':'单','單':'单','盧':'卢','卻':'却','廠':'厂','庁':'厅',
  '廳':'厅','歴':'历','歷':'历','厲':'厉','圧':'压','壓':'压','厭':'厌','廁':'厕',
  '廂':'厢','廈':'厦','廚':'厨','參':'参','敘':'叙','嘰':'叽','嚇':'吓','呂':'吕',
  '嗎':'吗','噸':'吨','吳':'吴','吶':'呐','嘔':'呕','員':'员','週':'周','嘩':'哗',
  '喲':'哟','囉':'啰','噴':'喷','噓':'嘘','囑':'嘱','囂':'嚣','団':'团','團':'团',
  '園':'园','囲':'围','圍':'围','図':'图','圖':'图','円':'圆','圓':'圆','場':'场',
  '塊':'块','堅':'坚','壇':'坛','塁':'垒','壘':'垒','墾':'垦','墊':'垫','牆':'墙',
  '増':'增','夠':'够','夾':'夹','奪':'夺','奮':'奋','奨':'奖','獎':'奖','奧':'奥',
  '妝':'妆','婦':'妇','媽':'妈','嫵':'妩','嬌':'娇','娯':'娱','娛':'娱','嬰':'婴',
  '孫':'孙','學':'学','寧':'宁','寶':'宝','寵':'宠','憲':'宪','寬':'宽','賓':'宾',
  '寢':'寝','対':'对','對':'对','尋':'寻','導':'导','壽':'寿','將':'将','爾':'尔',
  '塵':'尘','堯':'尧','盡':'尽','層':'层','屆':'届','屬':'属','屢':'屡','嶼':'屿',
  '歳':'岁','歲':'岁','豈':'岂','島':'岛','巖':'岩','嶺':'岭','嶽':'岳','峽':'峡',
  '峯':'峰','巔':'巅','幣':'币','帥':'帅','師':'师','帳':'帐','簾':'帘','幟':'帜',
  '帯':'带','帶':'带','幀':'帧','幫':'帮','幹':'干','並':'并','広':'广','廣':'广',
  '荘':'庄','莊':'庄','慶':'庆','応':'应','應':'应','廟':'庙','龐':'庞','廃':'废',
  '廢':'废','異':'异','棄':'弃','張':'张','彌':'弥','彎':'弯','弾':'弹','彈':'弹',
  '強':'强','當':'当','録':'录','錄':'录','徹':'彻','徵':'征','徑':'径','禦':'御',
  '憶':'忆','憂':'忧','懐':'怀','懷':'怀','態':'态','慫':'怂','憐':'怜','総':'总',
  '總':'总','懇':'恳','悩':'恼','惱':'恼','懸':'悬','懼':'惧','慘':'惨','懲':'惩',
  '憊':'惫','愜':'惬','慚':'惭','慣':'惯','憤':'愤','懾':'慑','戶':'户','撲':'扑',
  '執':'执','掃':'扫','揚':'扬','擾':'扰','撫':'抚','拋':'抛','報':'报','擬':'拟',
  '攏':'拢','揀':'拣','擁':'拥','攔':'拦','擰':'拧','撥':'拨','択':'择','擇':'择',
  '摯':'挚','撾':'挝','挾':'挟','撓':'挠','擋':'挡','掙':'挣','擠':'挤','揮':'挥',
  '損':'损','換':'换','拠':'据','據':'据','擺':'摆','揺':'摇','搖':'摇','攤':'摊',
  '撐':'撑','擔':'担','攢':'攒','敵':'敌','斂':'敛','數':'数','斬':'斩','斷':'断',
  '曠':'旷','晝':'昼','晉':'晋','曬':'晒','暈':'晕','暫':'暂','朧':'胧','術':'术',
  '機':'机','殺':'杀','権':'权','權':'权','條':'条','來':'来','楊':'杨','構':'构',
  '槍':'枪','標':'标','棧':'栈','棟':'栋','欄':'栏','樹':'树','棲':'栖','様':'样',
  '樣':'样','検':'检','檢':'检','業':'业','樓':'楼','栄':'荣','榮':'荣','橫':'横',
  '歓':'欢','歡':'欢','歐':'欧','慾':'欲','殲':'歼','殞':'陨','殤':'伤','殯':'殡',
  '毀':'毁','畢':'毕','氫':'氢','汚':'污','湯':'汤','洶':'汹','沒':'没','滄':'沧',
  '溝':'沟','滬':'沪','潔':'洁','灑':'洒','窪':'洼','濁':'浊','測':'测','済':'济',
  '濟':'济','瀏':'浏','渾':'浑','濃':'浓','塗':'涂','湧':'涌','濤':'涛','漲':'涨',
  '漣':'涟','渦':'涡','滌':'涤','潤':'润','澗':'涧','渋':'涩','澀':'涩','漸':'渐',
  '漁':'渔','滲':'渗','灣':'湾','濕':'湿','潰':'溃','濺':'溅','滯':'滞','濾':'滤',
  '濫':'滥','浜':'滨','濱':'滨','灘':'滩','滾':'滚','瀕':'濒','災':'灾','燦':'灿',
  '砲':'炮','爍':'烁','爛':'烂','煩':'烦','煥':'焕','燜':'焖','焔':'焰','燻':'熏',
  '犠':'牺','犧':'牺','狀':'状','猶':'犹','狹':'狭','獅':'狮','猟':'猎','獵':'猎',
  '貓':'猫','獻':'献','獲':'获','瑪':'玛','環':'环','現':'现','瑣':'琐','瓊':'琼',
  '暢':'畅','療':'疗','瘋':'疯','癡':'痴','痺':'痹','癱':'瘫','癮':'瘾','皚':'皑',
  '皺':'皱','監':'监','蓋':'盖','盜':'盗','盤':'盘','睜':'睁','矯':'矫','鉱':'矿',
  '礦':'矿','碼':'码','磚':'砖','礎':'础','碩':'硕','確':'确','礙':'碍','禱':'祷',
  '種':'种','稅':'税','積':'积','穎':'颖','窮':'穷','竊':'窃','竄':'窜','窩':'窝',
  '窺':'窥','筆':'笔','簡':'简','籌':'筹','籍':'籍','簽':'签','粵':'粤','係':'系',
  '繫':'系'
};
const foldKanji = s => String(s || '').replace(/[\u4e00-\u9fff]/g, ch => KANJI_FOLD[ch] || ch);
const normStrict = s => foldKanji(String(s || '').normalize('NFKC').toLowerCase())
  .replace(/[\u30a1-\u30f6]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0x60))
  .replace(/[\s\u3000・·･〜～~\-－―—‐‑–'"’‘“”`´!?！？:：;；,.、。()（）\[\]【】「」『』《》〈〉<>☆★♡♥♪♫♬♩/\\|_+*＊&＆#＃@＠%％°℃]+/g, '');
const normArtist = s => foldKanji(String(s || '').normalize('NFKC').toLowerCase())
  .replace(/「[^」]*」/g, '')
  .replace(/from\s+.+$/i, '')
  .replace(/[\u30a1-\u30f6]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0x60))
  .replace(/[\s\u3000・·･〜～~\-－―—'"’‘“”!?！？:：;；,.、。()（）\[\]【】「」『』/\\|_+*＊&＆feat\.?ft\.?cv\.?]+/g, '');

// 1. Load FULL master CHUNITHM catalog from repo files
function decodeSnap(entry) {
  if (!entry?.gzip) return null;
  return JSON.parse(zlib.gunzipSync(Buffer.from(entry.gzip, 'base64')).toString('utf8'));
}
const cat24 = readJson(path.join(REPO, 'src/catalog-24000.json'));
const delJp = readJson(path.join(REPO, 'src/deleted-songs-jp.json'));
const hist = readJson(path.join(REPO, 'src/history-snapshots.json'));
const snap25000 = decodeSnap(hist['25000']);
const snap24500 = decodeSnap(hist['24500']);

const cnActiveIds = new Set((cat24.songs || []).filter(s => !s.disabled && !s.deleted).map(s => Number(s.id)));
const jp25ActiveIds = new Set((snap25000?.songs || []).filter(s => !s.disabled && !s.deleted).map(s => Number(s.id)));
const delIds = new Set((delJp.songs || delJp).map(s => Number(s.id)));

const master = new Map();
function ingest(list) {
  for (const s of (list || [])) {
    const id = Number(s.id);
    if (!Number.isFinite(id)) continue;
    const prev = master.get(id);
    const diffs = s.difficulties || [];
    const maxConst = Math.max(
      Number.isFinite(prev?.maxConst) ? prev.maxConst : -1,
      ...diffs.filter(d => Number(d.difficulty) < 5 && Number.isFinite(d.level_value)).map(d => d.level_value)
    );
    master.set(id, {
      id,
      title: s.title || prev?.title || '',
      artist: s.artist || prev?.artist || '',
      genre: s.genre || prev?.genre || '',
      version: Number(s.version || prev?.version || 0),
      maxConst: maxConst >= 0 ? maxConst : null,
      inCN: cnActiveIds.has(id),
      inJP25: jp25ActiveIds.has(id),
      deleted: delIds.has(id) && !jp25ActiveIds.has(id) && !cnActiveIds.has(id),
    });
  }
}
ingest(delJp.songs || delJp);
for (const entry of Object.values(hist)) {
  const dec = decodeSnap(entry);
  if (dec?.songs) ingest(dec.songs);
}
ingest(cat24.songs);
ingest(snap24500?.songs);
ingest(snap25000?.songs);
const masterSongs = [...master.values()].sort((a, b) => a.id - b.id);

// 2. Load immutable baseline aliases (data/aliases-base.json) + BUILTIN_JP_ALIASES + curated-aliases173.json
const basePath = path.join(REPO, 'data/aliases-base.json');
const existingAliases = readJson(fs.existsSync(basePath) ? basePath : path.join(REPO, 'src/aliases.json')).aliases || [];
const featuresSrc = fs.readFileSync(path.join(REPO, 'src/features.js'), 'utf8');
const jpAliasMatch = featuresSrc.match(/const BUILTIN_JP_ALIASES=(\[.*?\]);/);
const builtinJpAliases = jpAliasMatch ? JSON.parse(jpAliasMatch[1]) : [];
const curatedData = readJson(path.join(REPO, 'data/curated-aliases173.json')).songs || {};

const existMap = new Map();
for (const row of existingAliases) {
  const id = Number(row.id || row.song_id);
  if (!Number.isFinite(id)) continue;
  existMap.set(id, [...(existMap.get(id) || []), ...(row.aliases || [])]);
}
for (const row of builtinJpAliases) {
  const id = Number(row.id);
  if (!Number.isFinite(id)) continue;
  existMap.set(id, [...(existMap.get(id) || []), ...(row.aliases || [])]);
}

// 3. Load external maimai DX & CHUNITHM alias sources from SOURCES_DIR
const lxMaiSongs = readOptJson(path.join(SOURCES_DIR, 'lxns_maimai_songs.json'))?.songs || [];
const lxMaiAliases = readOptJson(path.join(SOURCES_DIR, 'lxns_maimai_aliases.json'))?.aliases || [];
const yuzuMai = readOptJson(path.join(SOURCES_DIR, 'yuzuchan_maimai_aliases.json'))?.content || [];
const dfMaiSongs = readOptJson(path.join(SOURCES_DIR, 'divingfish_maimai_songs.json')) || [];
const jpMaiSongs = readOptJson(path.join(SOURCES_DIR, 'arcade_maimai_jp.json'))?.songs || [];
const lingMai = readOptJson(path.join(SOURCES_DIR, 'lingrottin_mai_data.json')) || [];
const amChuni = readOptJson(path.join(SOURCES_DIR, 'amethyst_chuni_alias.json'))?.songs || [];

const lxMaiSongById = new Map(lxMaiSongs.map(s => [Number(s.id), s]));
const dfMaiSongById = new Map(dfMaiSongs.map(s => [Number(s.id), s]));
const lxMaiAliasById = new Map(lxMaiAliases.map(a => [Number(a.song_id), a.aliases || []]));

const maiByNorm = new Map();
function addMai(title, artist, lxArr, yuzuArr, lingArr) {
  const nt = normStrict(title);
  if (!nt) return;
  if (!maiByNorm.has(nt)) maiByNorm.set(nt, []);
  const list = maiByNorm.get(nt);
  const na = normArtist(artist);
  let rec = list.find(x => (!x.na || !na || x.na === na || x.na.includes(na) || na.includes(x.na)));
  if (!rec) {
    rec = { title, artist: artist || '', na, lx: [], yuzu: [], ling: [] };
    list.push(rec);
  }
  if (!rec.artist && artist) { rec.artist = artist; rec.na = na; }
  for (const a of (lxArr || [])) if (a && !rec.lx.includes(a)) rec.lx.push(a);
  for (const a of (yuzuArr || [])) if (a && !rec.yuzu.includes(a)) rec.yuzu.push(a);
  for (const a of (lingArr || [])) if (a && !rec.ling.includes(a)) rec.ling.push(a);
}
for (const s of lxMaiSongs) {
  const id = Number(s.id);
  addMai(s.title, s.artist, lxMaiAliasById.get(id) || lxMaiAliasById.get(id % 10000) || [], [], []);
}
for (const y of yuzuMai) {
  const id = Number(y.SongID), b = id >= 10000 && id < 20000 ? id - 10000 : id;
  const df = dfMaiSongById.get(id) || dfMaiSongById.get(b);
  const lx = lxMaiSongById.get(id) || lxMaiSongById.get(b);
  addMai(y.Name || df?.title || lx?.title, df?.basic_info?.artist || lx?.artist || '', lxMaiAliasById.get(id) || lxMaiAliasById.get(b) || [], y.Alias || [], []);
}
for (const l of lingMai) addMai(l.title, '', [], [], l.aliases || []);
for (const s of jpMaiSongs) {
  if (maiByNorm.has(normStrict(s.title))) addMai(s.title, s.artist, [], [], []);
}

const ARTIST_EQUIV = [
  ['ピノキオピー', 'ピノキオp'],
  ['lunaticsounds', 'cosmograph'],
  ['noma', 'ノマ'],
  ['ろん', 'ゴジマジp'],
  ['セガハードガールズ', 'sc3000'],
];
const REJECT_MAI_MATCH_IDS = new Set([2490, 2663]);

function artistOverlap(a1, a2) {
  if (!a1 || !a2) return false;
  const n1 = normArtist(a1), n2 = normArtist(a2);
  if (n1 === n2 || n1.includes(n2) || n2.includes(n1)) return true;
  for (const [x, y] of ARTIST_EQUIV) {
    const nx = normArtist(x), ny = normArtist(y);
    if ((n1.includes(nx) && n2.includes(ny)) || (n1.includes(ny) && n2.includes(nx))) return true;
  }
  const tok = s => String(s || '').normalize('NFKC').toLowerCase().split(/[\s\u3000/×x&＆,+()（）「」『』\[\]・·\-:：feat\.?ft\.?vs\.?]+/i).filter(t => t.length >= 2);
  const t1 = new Set(tok(a1)), t2 = tok(a2);
  for (const t of t2) if (t1.has(t)) return true;
  return false;
}

// Strict noise / spam / profanity / maimai-only filter for imported aliases
const BLOCKED_EXACT = new Set([
  '雅迪','雅迪电动车','屎','大便','粪便','煞笔','傻逼','傻呗','sb','sbga','nmsl','cnm','草泥马',
  '地雷','地雷女','理财产品','张雪峰','老婆','老公','妈妈','爸爸','儿子','女儿','橘雪莉','提宝',
  '大杯','超大杯','猛料','猛料杯','猛料大杯','中指','竖中指','哈基米','香草','屁股','翘屁股',
  '会员制餐厅','蓝的盆','高塔','余华','奢香夫人','tga年度最佳','开心的小曲儿','孩子别怕',
  '要比就比心态','毒牛奶','黑猫打白猫','gdp2','男同','男娘','银趴','因怕','大扔子','五对奶子',
  '五对柰子','麦当劳1+1','推荐乐曲排行榜','洗衣机','sega','op','cp','cm','www','et','9','1','2',
  '儿歌','末白','三小只','四大天王','夜骑','自行车','体操','公交车','绿色女人','江江',
  '分身','赛车','电车','小丑','心跳','刹那','牛奶','火球','兔子','猫娘打架','森林冰火人',
  '东方四个女人躺草地','躺草坪','粉毛弹吉他','箱部弹吉他','千早爱音','emu','serina','2015',
  '302','朋友的酒','mai友的酒','你先别急','别急2','糖糖','小管弦乐','律师','小护士','报纸歌',
  '大叔唱歌','佩恩','粉裙子','星星歌','绝赞俱乐部','拜谢','安卓歌','提你妈','不要再提了',
  '提提提','提暗示？','jz','扶老二','全機種制霸','全机种制霸','若以力','地精老头','地精小老头',
  'o-ooooooo aaaa-e-a-a','鬼叫','真的爱情歌','真情歌','颜色我世界','颜色我的世界','错位歌','蓝的人',
  '黑凤梨','喜欢你','我喜欢你','爱你','我们是1','我们是无敌1','名字鬼长','对现实的考察映照心中幻想世界',
  '舔会妹妹','好几个娘们','口水歌','臀大肌','恶习','雄氏老方','成陪衬了','墨芷','猫娘','啊啊挨踢',
  '牛魔的名字怎么这么长','扫比','杂鱼杂鱼','雌小鬼','视奸','南半球','大头','大奈子','几把','干什么！',
  '日本人怎么这么坏啊','龙在美国','未鸟aj','保护交互','将棋大扔','假卡没我高','假卡s+是什么歌',
  '扔子会发光','史歌','扑棱蛾子','1007493','1007498','jack beta+','henrbnr','rbnr',
  '闪击波兰','巴巴罗萨计划','代孕生活','坟头自拍','坟前','坟头拍照','大黑姬','黑姬唱歌',
  '钢铁般的你','你喜欢我我喜欢你','我喜欢你你喜欢我永远','射日如桃花','大哥上楼梯','拔大蒜plus',
  '韩国男团','泽拉斯2','剑圣','水煎世界','寄点','元p','叩','壁灯','毕登','xqc','特大2','盾狗',
  '酸奶','奶龙二','洗头','柚子','制氩','大佛冷','高松灯','企鹅警长','帝企哥','出警','企鹅物流',
  '小哨戒班','bugdoll','天火没命','东方号哭','蓝瓶尖叫','照镜子','指挥棒','注目','机器人',
  '答辩','好华为','吃一堑吃一堑','年年考年年错','圣母','若叶睦','舍得','他不哭你上',
  '三倍icecream','our wrenally','轴交互','一拳超人','立直为了星','孙笑川','标准消失',
  '标夜骑','标六兆年','初音没有来','初音没来','比初音更快消失','不知道'
].map(x => x.toLowerCase()));

const BLOCKED_SUBSTR = [
  '白谱','紫谱','红谱','绿谱','黄谱','宴谱','标谱','dx谱','std谱','舞萌','maimai','mai友',
  '滑星','绝赞','拍砖','真段','超段','霸者','段位','推荐乐曲','你妈','傻逼','煞笔','草泥马',
  '奶子','柰子','大扔子','大奈子','男同','银趴','雅迪','大便','粪便','屎','答辩','拉屎','拉稀',
  '理财产品','张雪峰','大杯','猛料','会员制','哈基米','中指','屁股','地雷女','男娘','几把','jb',
  '逼','操你','妈的','fuck','shit','性交','做爱','自慰','色情','里番','牛子','鸡巴','龟头','阴道',
  '精液','是什么歌','牛魔','扫比','视奸','坟头','代孕','闪击波兰','巴巴罗萨','雌小鬼','臀大肌',
  '舔会','娘们','孙笑川','一拳超人'
];

function isCleanImportAlias(raw, songTitle) {
  const s = String(raw || '').normalize('NFKC').trim();
  if (!s || s.length > 18) return false;
  if (/[\p{Extended_Pictographic}\u200d\ufe0f]/u.test(s)) return false;
  if (/^\d+$/.test(s)) return false;
  if (/^[\s\p{P}\p{S}]+$/u.test(s)) return false;
  if (/[？?！!]{2,}|[→←↑↓↗↘↖↙]/.test(s)) return false;
  // Filter maimai ST/DX chart prefixes like "标夜骑", "标准xxx", "dxxxx"
  if (/^(?:标|标准|dx(?=[a-z\u4e00-\u9fff])|st(?=[a-z\u4e00-\u9fff]))/i.test(s)) return false;
  const low = s.toLowerCase();
  if (BLOCKED_EXACT.has(low)) return false;
  for (const sub of BLOCKED_SUBSTR) if (low.includes(sub)) return false;
  if ([...s].length <= 1) return false;
  const rawTitleNorm = String(songTitle || '').normalize('NFKC').toLowerCase().replace(/[\s\p{P}]+/gu, '');
  const rawAliasNorm = s.toLowerCase().replace(/[\s\p{P}]+/gu, '');
  if (!rawAliasNorm || rawAliasNorm === rawTitleNorm) return false;
  if (normStrict(s) === normStrict(songTitle) && !/[\u4e00-\u9fff]/.test(s)) return false;
  return true;
}

// Frequency tables across external community dumps to suppress group-spam tags
const makeFreq = (pairs) => {
  const m = new Map();
  for (const arr of pairs) {
    const seen = new Set();
    for (const a of (arr || [])) {
      const k = normStrict(a);
      if (!k || seen.has(k)) continue;
      seen.add(k);
      m.set(k, (m.get(k) || 0) + 1);
    }
  }
  return m;
};
const amFreq = makeFreq(amChuni.map(x => x.aliases));
const yuzuFreq = makeFreq(yuzuMai.map(x => x.Alias));
const amMap = new Map(amChuni.map(x => [Number(x.cid), x.aliases || []]));

// Build merged alias list per song
const finalMap = new Map();
let maiMatchedSongs = 0, maiEnrichedSongs = 0, maiAddedAliases = 0;
let amEnrichedSongs = 0, amAddedAliases = 0;
let curatedSongsUsed = 0, curatedAddedAliases = 0;
const sampleEnriched = [];

const masterIdSet = new Set(masterSongs.map(s => String(s.id)));
for (const song of masterSongs) {
  const curated = curatedData[String(song.id)] || [];
  const existing = existMap.get(song.id) || [];

  // Ordered deduped list: Curated first (cleanest primary display chip), then Existing
  const out = [];
  const seen = new Set();
  const pushClean = (val, allowShort = false) => {
    const t = String(val || '').trim();
    if (!t) return false;
    if (/^\d+$/.test(t) && masterIdSet.has(t) && t !== String(song.id)) return false;
    if (!allowShort && [...t].length <= 1) return false;
    const k = normStrict(t);
    if (!k || seen.has(k)) return false;
    seen.add(k);
    out.push(t);
    return true;
  };

  let curAddCount = 0;
  for (const c of curated) {
    if (pushClean(c, true)) curAddCount++;
  }
  if (curated.length) {
    curatedSongsUsed++;
    curatedAddedAliases += curAddCount;
  }
  const beforeExtCount = out.length;
  for (const e of existing) {
    // Keep all existing aliases (except drop literal duplicate of exact title unless Han-simplified)
    const rawT = String(song.title || '').normalize('NFKC').toLowerCase().replace(/[\s\p{P}]+/gu, '');
    const rawE = String(e || '').normalize('NFKC').toLowerCase().replace(/[\s\p{P}]+/gu, '');
    if (rawE && rawE === rawT && !/[\u4e00-\u9fff]/.test(String(e))) continue;
    pushClean(e, true);
  }

  // Collect ranked external candidates (maimai DX + AmethystTim CHUNITHM)
  const cands = new Map();
  const addCand = (raw, score, src) => {
    const text = String(raw || '').trim();
    if (!isCleanImportAlias(text, song.title)) return;
    const k = normStrict(text);
    if (!k || seen.has(k)) return;
    const isShortAscii = /^[a-z0-9]{2}$/i.test(text);
    if (isShortAscii && src !== 'lx_mai') {
      const words = song.title.split(/[\s\-_:：/]+/).filter(Boolean);
      const init = words.map(w => w[0]?.toLowerCase() || '').join('');
      if (!init.startsWith(text.toLowerCase())) return;
    }
    const prev = cands.get(k);
    if (!prev) {
      cands.set(k, { text, score, sources: new Set([src]) });
    } else {
      prev.score += score;
      prev.sources.add(src);
      if (src === 'lx_mai' || (/[\u4e00-\u9fff]/.test(text) && !/[\u4e00-\u9fff]/.test(prev.text))) {
        prev.text = text;
      }
    }
  };

  // maimai DX cross-match
  if (!REJECT_MAI_MATCH_IDS.has(song.id)) {
    const nt = normStrict(song.title);
    const mList = maiByNorm.get(nt) || [];
    const pick = mList.find(c => artistOverlap(song.artist, c.artist))
      || (mList.length === 1 && (!mList[0].na || !normArtist(song.artist)) && nt.length >= 4 ? mList[0] : null);
    if (pick) {
      maiMatchedSongs++;
      pick.lx.forEach((a, i) => addCand(a, Math.max(25, 55 - i * 4), 'lx_mai'));
      pick.ling.forEach((a, i) => addCand(a, Math.max(15, 38 - i * 3), 'ling_mai'));
      pick.yuzu.forEach((a, i) => {
        if ((yuzuFreq.get(normStrict(a)) || 0) >= 3) return;
        addCand(a, Math.max(10, 26 - i * 2.5), 'yuzu_mai');
      });
    }
  }

  // AmethystTim CHUNITHM aliases
  const amArr = amMap.get(song.id) || [];
  amArr.forEach((a, i) => {
    if ((amFreq.get(normStrict(a)) || 0) >= 3) return;
    addCand(a, Math.max(12, 30 - i * 3), 'am_chuni');
  });

  const ranked = [...cands.values()].map(c => {
    let s = c.score;
    if (c.sources.size >= 2) s += 35;
    if (c.sources.size >= 3) s += 25;
    const len = [...c.text].length;
    if (/^[\u4e00-\u9fff]+$/.test(c.text) && len >= 2 && len <= 7) s += 12;
    else if (/^[a-z0-9\s\-]{3,12}$/i.test(c.text)) s += 6;
    return { ...c, finalScore: s };
  })
  .filter(c => {
    if (c.sources.has('lx_mai') || c.sources.size >= 2) return true;
    if (c.sources.has('ling_mai') || c.sources.has('am_chuni')) return c.finalScore >= 26;
    if (c.sources.has('yuzu_mai')) return c.finalScore >= 30; // strict top 2-3 from yuzu single-source
    return false;
  })
  .sort((a, b) => b.finalScore - a.finalScore || a.text.length - b.text.length);

  const cap = out.length >= 5 ? 3 : 5;
  const picked = ranked.slice(0, cap);
  let maiHit = 0, amHit = 0;
  for (const p of picked) {
    if (pushClean(p.text, false)) {
      const fromMai = p.sources.has('lx_mai') || p.sources.has('yuzu_mai') || p.sources.has('ling_mai');
      if (fromMai) { maiHit++; maiAddedAliases++; }
      else if (p.sources.has('am_chuni')) { amHit++; amAddedAliases++; }
    }
  }
  if (maiHit > 0) maiEnrichedSongs++;
  if (amHit > 0) amEnrichedSongs++;

  if (picked.length > 0 && sampleEnriched.length < 40) {
    sampleEnriched.push({ id: song.id, tag: song.inCN ? 'CN' : (song.inJP25 ? 'JP' : 'DEL'), title: song.title, old: existing.slice(0, 4), added: picked.map(p => p.text) });
  }

  if (out.length > 0) finalMap.set(song.id, out);
}

// 4. Propagate base song aliases to matching WORLD'S END (id >= 8000) songs
const baseByNormTitle = new Map();
for (const song of masterSongs) {
  if (song.id >= 8000) continue;
  const arr = finalMap.get(song.id);
  if (!arr?.length) continue;
  const nt = normStrict(song.title);
  if (!baseByNormTitle.has(nt)) baseByNormTitle.set(nt, { artist: song.artist, aliases: arr });
}
let wePropagated = 0;
for (const song of masterSongs) {
  if (song.id < 8000) continue;
  const base = baseByNormTitle.get(normStrict(song.title));
  if (!base) continue;
  const cur = finalMap.get(song.id) || [];
  const seen = new Set(cur.map(normStrict));
  const mergedWe = [...cur];
  for (const a of base.aliases) {
    const k = normStrict(a);
    if (!seen.has(k)) { seen.add(k); mergedWe.push(a); }
  }
  if (mergedWe.length > cur.length) {
    finalMap.set(song.id, mergedWe);
    wePropagated++;
  }
}

// Preserve any song IDs in old src/aliases.json that weren't in masterSongs (just in case!)
for (const [id, arr] of existMap) {
  if (!finalMap.has(id) && arr.length) finalMap.set(id, [...new Set(arr)]);
}

// Final global collision check (report any alias shared by >= 5 songs)
const globalAliasFreq = new Map();
for (const [id, arr] of finalMap) {
  if (id >= 8000) continue;
  const seen = new Set();
  for (const a of arr) {
    const k = normStrict(a);
    if (!k || seen.has(k)) continue;
    seen.add(k);
    globalAliasFreq.set(k, (globalAliasFreq.get(k) || 0) + 1);
  }
}
const topShared = [...globalAliasFreq.entries()].sort((a, b) => b[1] - a[1]).slice(0, 20);

// 5. Build comprehensive src/pinyin.json for ALL master songs (Simplified Kanji titles + Chinese aliases + 3+ word English acronyms)
const pinyinOut = {};
function extractPinyinVariants(text) {
  const simp = foldKanji(String(text || '').normalize('NFKC'));
  if (!/[\u4e00-\u9fff]/.test(simp)) return [];
  // Keep only Han runs (strip kana/symbols so e.g. "最終鬼畜妹フランドール" produces clean "zuizhongguichumei" / "zzgcm")
  const hanOnly = simp.replace(/[^\u4e00-\u9fff]+/g, ' ').trim();
  if (!hanOnly) return [];
  const full = pinyinFn(hanOnly, { toneType: 'none', nonZh: 'removed' }).toLowerCase().replace(/[^a-z]+/g, '');
  const first = pinyinFn(hanOnly, { pattern: 'first', toneType: 'none', nonZh: 'removed' }).toLowerCase().replace(/[^a-z]+/g, '');
  const res = [];
  if (full && full.length >= 2) res.push(full);
  if (first && first.length >= 2 && first !== full) res.push(first);
  return res;
}
function extractAcronym(title) {
  const clean = String(title || '').normalize('NFKC')
    .replace(/[\(（\[【][^\)）\]】]*[\)）\]】]/g, ' ')
    .replace(/[〜～~].*$/g, ' ');
  const words = clean.match(/[A-Za-z][A-Za-z0-9']*/g) || [];
  if (words.length < 3 || words.length > 8) return null;
  const ac = words.map(w => w[0].toLowerCase()).join('');
  return ac.length >= 3 && ac.length <= 8 ? ac : null;
}

for (const song of masterSongs) {
  const aliases = finalMap.get(song.id) || [];
  const existingAscii = new Set([normStrict(song.title), ...aliases.map(normStrict)]);
  const pySet = new Set();
  for (const v of extractPinyinVariants(song.title)) {
    if (!existingAscii.has(v)) pySet.add(v);
  }
  for (const a of aliases) {
    for (const v of extractPinyinVariants(a)) {
      if (!existingAscii.has(v)) pySet.add(v);
    }
  }
  const ac = extractAcronym(song.title);
  if (ac && !existingAscii.has(ac)) pySet.add(ac);
  if (pySet.size > 0) {
    pinyinOut[String(song.id)] = [...pySet].slice(0, 14);
  }
}

// Compute detailed coverage stats
const sortedAliasEntries = [...finalMap.entries()]
  .sort((a, b) => a[0] - b[0])
  .map(([id, aliases]) => ({ id, aliases }));
const aliasesPayload = { aliases: sortedAliasEntries };

const bucket = n => n === 0 ? 0 : n === 1 ? 1 : n === 2 ? 2 : '3+';
const distAll = { 0: 0, 1: 0, 2: 0, '3+': 0 };
const distCN = { 0: 0, 1: 0, 2: 0, '3+': 0 };
const distJP = { 0: 0, 1: 0, 2: 0, '3+': 0 };
const distNonWE = { 0: 0, 1: 0, 2: 0, '3+': 0 };
const distBoss145 = { 0: 0, 1: 0, 2: 0, '3+': 0 };
let totalAliases = 0;

for (const s of masterSongs) {
  const n = (finalMap.get(s.id) || []).length;
  totalAliases += n;
  distAll[bucket(n)]++;
  if (s.inCN) distCN[bucket(n)]++;
  if (s.inJP25 && !s.inCN) distJP[bucket(n)]++;
  if (s.id < 8000) distNonWE[bucket(n)]++;
  if ((s.maxConst || 0) >= 14.5) distBoss145[bucket(n)]++;
}

const aliasesJsonStr = JSON.stringify(aliasesPayload);
const pinyinJsonStr = JSON.stringify(pinyinOut);
const aliasesGz = zlib.gzipSync(aliasesJsonStr).length;
const pinyinGz = zlib.gzipSync(pinyinJsonStr).length;

console.log('=== DeepChuni v173 Alias & Pinyin Build Report ===');
console.log({
  dryRun,
  masterSongs: masterSongs.length,
  coveredSongs: sortedAliasEntries.length,
  totalAliases,
  avgPerCoveredSong: Number((totalAliases / sortedAliasEntries.length).toFixed(2)),
  maiMatchedSongs,
  maiEnrichedSongs,
  maiAddedAliases,
  amEnrichedSongs,
  amAddedAliases,
  curatedSongsUsed,
  wePropagated,
  pinyinSongsCovered: Object.keys(pinyinOut).length,
  aliasesSizeKiB: Number((Buffer.byteLength(aliasesJsonStr) / 1024).toFixed(1)),
  aliasesGzipKiB: Number((aliasesGz / 1024).toFixed(1)),
  pinyinSizeKiB: Number((Buffer.byteLength(pinyinJsonStr) / 1024).toFixed(1)),
  pinyinGzipKiB: Number((pinyinGz / 1024).toFixed(1)),
});
console.log('Coverage ALL (2093):', distAll);
console.log('Coverage Non-WE:', distNonWE);
console.log('Coverage CN active (1466):', distCN);
console.log('Coverage JP-only (297):', distJP);
console.log('Coverage Boss >= 14.5:', distBoss145);
console.log('Top 20 shared aliases (collision audit):', topShared);

console.log('\nSample 20 Enriched Songs:');
for (const s of sampleEnriched.slice(0, 20)) {
  console.log(`  [${s.id}] ${s.tag} ${s.title} | old=${JSON.stringify(s.old)} + NEW=${JSON.stringify(s.added)}`);
}

if (!dryRun) {
  fs.writeFileSync(path.join(REPO, 'src/aliases.json'), aliasesJsonStr, 'utf8');
  fs.writeFileSync(path.join(REPO, 'src/pinyin.json'), pinyinJsonStr, 'utf8');
  console.log('\n[WROTE] src/aliases.json & src/pinyin.json successfully!');
}
