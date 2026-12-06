import fs from 'node:fs';
import https from 'node:https';

const shouldWrite = process.argv.includes('--write');

function fetchUrl(url, method = 'GET') {
  return new Promise((resolve, reject) => {
    const req = https.request(url, { method, headers: { 'User-Agent': 'DeepChuni/210' }, timeout: 15000 }, res => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        res.resume();
        return resolve(fetchUrl(new URL(res.headers.location, url).href, method));
      }
      const chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks) }));
    });
    req.on('timeout', () => { req.destroy(new Error('timeout')); });
    req.on('error', reject);
    req.end();
  });
}

function parseCsvLine(line) {
  const out = [];
  let cur = '', inQ = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQ) {
      if (ch === '"') {
        if (line[i + 1] === '"') { cur += '"'; i++; }
        else inQ = false;
      } else cur += ch;
    } else if (ch === '"') {
      inQ = true;
    } else if (ch === ',') {
      out.push(cur); cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out;
}

const hasJapanese = s => /[\u3040-\u30ff\u3400-\u9fff]/.test(String(s || ''));
const isValidName = s => {
  const t = String(s || '').trim();
  return Boolean(t && t !== 'Invalid' && t !== 'Unused character' && t !== 'ダミー' && t !== '未使用' && !/^dummy/i.test(t));
};

function parseCharaCsv(text) {
  const map = new Map();
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || !line.startsWith('chara')) continue;
    const cols = parseCsvLine(line);
    const m = /^chara0*(\d+)$/.exec(cols[0].trim());
    if (!m) continue;
    const baseId = Number(m[1]);
    if (!Number.isInteger(baseId) || baseId < 0) continue;
    for (let slot = 0; slot < Math.min(10, cols.length - 1); slot++) {
      const name = String(cols[slot + 1] || '').trim();
      if (!isValidName(name)) continue;
      map.set(baseId + slot, name);
    }
  }
  return map;
}

async function runPool(items, concurrency, fn) {
  const results = new Array(items.length);
  let idx = 0;
  async function worker() {
    while (idx < items.length) {
      const i = idx++;
      results[i] = await fn(items[i], i);
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, worker));
  return results;
}

// Curated simplified Chinese aliases for iconic JP-limited / discontinued collab characters
const CN_ALIASES_210 = {
  730: ['鹿目圆', '小圆', '魔法少女小圆'],
  731: ['鹿目圆', '魔法少女小圆'],
  732: ['鹿目圆', '魔法少女小圆'],
  733: ['圆神', '究极圆', '鹿目圆', '魔法少女小圆'],
  740: ['晓美焰', '黑长直', '魔法少女小圆'],
  741: ['晓美焰', '魔法少女小圆'],
  742: ['晓美焰', '魔法少女小圆'],
  750: ['美树沙耶香', '魔法少女小圆'],
  760: ['巴麻美', '学姐', '魔法少女小圆'],
  770: ['佐仓杏子', '魔法少女小圆'],
  830: ['战场原黑仪', '物语系列', '化物语'],
  840: ['阿良良木历', '垃圾君', '物语系列'],
  850: ['忍野忍', '小忍', '物语系列'],
  860: ['远野美凪', '美凪', 'AIR', 'Key'],
  880: ['雾岛佳乃', 'AIR', 'Key'],
  900: ['神尾观铃', '观铃', '观铃亲', 'AIR', 'Key'],
  930: ['土豆', '波太', 'AIR', 'Key'],
  940: ['椎名真由理', '嘟嘟噜', '命运石之门'],
  950: ['桐生萌郁', '命运石之门'],
  960: ['漆原琉华', '命运石之门'],
  970: ['菲利斯', '命运石之门'],
  980: ['阿万音铃羽', '打工战士', '命运石之门'],
  990: ['牧濑红莉栖', '助手', '克里斯蒂娜', '命运石之门'],
  1000: ['冈部伦太郎', '凤凰院凶真', '胸针', '命运石之门'],
  1010: ['桥田至', '桶子', '命运石之门'],
  1170: ['北原春希', '白色相簿2', '白学'],
  1180: ['小木曾雪菜', '雪菜', '白色相簿2', '白学'],
  1190: ['冬马和纱', '冬马', '白色相簿2', '白学'],
  14060: ['艾伦', '艾伦耶格尔', '进击的巨人'],
  14061: ['巨人艾伦', '进击的巨人'],
  14070: ['三笠', '进击的巨人'],
  14080: ['阿尔敏', '进击的巨人'],
  14090: ['利威尔', '兵长', '进击的巨人'],
  13970: ['托尔', '小林家的龙女仆'],
  13980: ['小林', '小林家的龙女仆'],
  13990: ['康娜', '小林家的龙女仆'],
  14000: ['艾露玛', '小林家的龙女仆'],
  14010: ['露科亚', '小林家的龙女仆'],
  14020: ['伊露露', '小林家的龙女仆'],
  14590: ['影山茂夫', '龙套', '灵能百分百'],
  14600: ['灵幻新隆', '灵能百分百'],
  14660: ['茅森月歌', '红烧天堂', '炽焰天穹'],
  15100: ['小鸟游六花', '六花', '中二病也要谈恋爱'],
  15750: ['中野四叶', '五等分的新娘'],
  15760: ['中野五月', '五等分的新娘']
};

const catalogPath = 'src/avatar-catalog.json';
const catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
const existingByGameId = new Map();
const existingIds = new Set();
const existingOfficialKeys = new Set();
for (const a of catalog.avatars) {
  existingIds.add(a.id);
  if (Number.isInteger(a.gameId)) existingByGameId.set(a.gameId, a);
  if (a.officialKey) existingOfficialKeys.add(a.officialKey);
}
console.log(`Existing catalog: ${catalog.avatars.length} total (${existingByGameId.size} with gameId)`);

// 1. Fetch all Japanese + English chara.csv commits from Yonokid/chutranslation
const csvSources = [
  { tag: 'jp_22000', url: 'https://gitea.tendokyu.moe/Yonokid/chutranslation/raw/commit/9851e6e7b1a622c4e3fa98da09280a70cfa0bb9a/SDHD_22000/src/csv/AT00/chara.csv' },
  { tag: 'c_6617', url: 'https://gitea.tendokyu.moe/Yonokid/chutranslation/raw/commit/661788ef7218f48ef188ab89baeaf964c1598c4f/Resource/csv/chara.csv' },
  { tag: 'c_f19d', url: 'https://gitea.tendokyu.moe/Yonokid/chutranslation/raw/commit/f19d9568/Resource/csv/chara.csv' },
  { tag: 'c_59da', url: 'https://gitea.tendokyu.moe/Yonokid/chutranslation/raw/commit/59da239e/Resource/csv/chara.csv' },
  { tag: 'c_730c', url: 'https://gitea.tendokyu.moe/Yonokid/chutranslation/raw/commit/730c6236/Resource/csv/chara.csv' },
  { tag: 'c_9c8b', url: 'https://gitea.tendokyu.moe/Yonokid/chutranslation/raw/commit/9c8bd083/Resource/csv/chara.csv' },
  { tag: 'main', url: 'https://gitea.tendokyu.moe/Yonokid/chutranslation/raw/branch/main/Resource/csv/chara.csv' }
];

const jpNames = new Map();
const enNames = new Map();
const anyNames = new Map();

for (const src of csvSources) {
  try {
    const r = await fetchUrl(src.url);
    if (r.status !== 200) { console.log('Skip', src.tag, r.status); continue; }
    const m = parseCharaCsv(r.body.toString('utf8'));
    for (const [gid, name] of m) {
      if (src.tag === 'main') {
        if (hasJapanese(name)) { if (!jpNames.has(gid)) jpNames.set(gid, name); }
        else enNames.set(gid, name);
      } else {
        if (hasJapanese(name) && !jpNames.has(gid)) jpNames.set(gid, name);
      }
      if (!anyNames.has(gid)) anyNames.set(gid, name);
    }
  } catch (e) {
    console.log('Err', src.tag, e.message);
  }
}

// 2. Also check SEGA official chara.json for any newly released SEGA official illustrations
let segaNew = [];
try {
  const r = await fetchUrl('https://chunithm.sega.jp/storage/json/chara.json');
  if (r.status === 200) {
    const arr = JSON.parse(r.body.toString('utf8'));
    const seriesNames = {
      chunithm: 'CHUNITHM～PARADISE',
      'chunithm-new': 'CHUNITHM NEW',
      'chunithm-sun': 'CHUNITHM SUN',
      'chunithm-luminous': 'CHUNITHM LUMINOUS',
      'chunithm-verse': 'CHUNITHM VERSE',
      'chunithm-x-verse': 'CHUNITHM X-VERSE',
      'chunithm-x-verse-x': 'CHUNITHM X-VERSE-X',
      'chunithm-mate': 'CHUNITHM MATE',
      irodorimidori: 'イロドリミドリ'
    };
    for (const x of Array.isArray(arr) ? arr : []) {
      if (!x || !x.series || !x.img || !x.name) continue;
      const baseImg = String(x.img).replace(/\.[^.]+$/, '');
      const officialKey = `${x.series}/${baseImg}`;
      if (existingOfficialKeys.has(officialKey)) continue;
      const id = `sega-${x.series}-${baseImg}`;
      if (existingIds.has(id)) continue;
      const imgUrl = `https://chunithm.sega.jp/storage/chara/${x.series}/illustration/${x.img}`;
      segaNew.push({
        id,
        name: String(x.name).trim(),
        gameId: null,
        kind: 'sega',
        series: String(x.series),
        seriesName: seriesNames[x.series] || String(x.series).toUpperCase(),
        label: String(x.label || '').trim(),
        artist: String(x.illust || '').trim(),
        release: String(x.date || '').trim(),
        aliases: [],
        image: imgUrl,
        format: String(x.img).endsWith('.png') ? 'png' : 'webp',
        detail: 'SEGA 官网立绘',
        officialKey,
        sourcePage: 'https://chunithm.sega.jp/character/'
      });
    }
    console.log('New SEGA official entries discovered:', segaNew.length);
  }
} catch (e) {
  console.log('SEGA chara.json skipped:', e.message);
}

// 3. Probe all missing HDD character IDs against assets2.lxns.net/chunithm/character/<gid>.png
const allGameIds = new Set([...jpNames.keys(), ...enNames.keys(), ...anyNames.keys()]);
const missingIds = [...allGameIds].filter(gid => !existingByGameId.has(gid)).sort((a, b) => a - b);
console.log(`Total HDD character variants parsed: ${allGameIds.size} | Missing in avatar-catalog.json: ${missingIds.length}`);

let okCount = 0, failCount = 0, jpNamedCount = 0, enOnlyCount = 0;
const verified = [];
await runPool(missingIds, 32, async gid => {
  const url = `https://assets2.lxns.net/chunithm/character/${gid}.png`;
  try {
    let r = await fetchUrl(url, 'HEAD');
    if (r.status === 405) r = await fetchUrl(url, 'GET');
    if (r.status === 200) {
      okCount++;
      const jp = jpNames.get(gid) || '';
      const en = enNames.get(gid) || '';
      if (jp) jpNamedCount++; else enOnlyCount++;
      const name = jp || en || anyNames.get(gid) || `Character #${gid}`;
      const aliases = [...(CN_ALIASES_210[gid] || [])];
      if (en && en !== name && !aliases.includes(en)) aliases.push(en);
      verified.push({ gid, name, jp, en, aliases, url });
    } else {
      failCount++;
    }
  } catch {
    failCount++;
  }
});

verified.sort((a, b) => a.gid - b.gid);
console.log(`Verified 200 OK on assets2.lxns.net: ${okCount} (JP-named: ${jpNamedCount}, EN-only: ${enOnlyCount}) | 404 skipped: ${failCount}`);

if (shouldWrite) {
  let addedHdd = 0, addedSega = 0;
  for (const s of segaNew) {
    if (existingIds.has(s.id)) continue;
    catalog.avatars.push(s);
    existingIds.add(s.id);
    addedSega++;
  }
  for (const v of verified) {
    const id = 'character-' + v.gid;
    if (existingIds.has(id)) continue;
    const isLegacyLimited = v.gid < 18000;
    catalog.avatars.push({
      id,
      name: v.name,
      gameId: v.gid,
      kind: 'game',
      series: isLegacyLimited ? 'jp-limited' : 'jp-new',
      seriesName: isLegacyLimited ? '日服限定 / 绝版联动角色' : '日服新版本角色',
      label: '',
      artist: '',
      release: '',
      aliases: v.aliases,
      image: v.url,
      format: 'png',
      detail: `日服/绝版角色资料 · ID ${v.gid}`
    });
    existingIds.add(id);
    addedHdd++;
  }
  catalog.meta.retrievedAt = '2026-12-04';
  catalog.meta.total = catalog.avatars.length;
  catalog.meta.gameCount = catalog.avatars.filter(a => Number.isInteger(a.gameId)).length;
  catalog.meta.officialArtCount = catalog.avatars.filter(a => a.kind === 'sega').length;
  if (!catalog.meta.sources.some(s => String(s.url || '').includes('chutranslation'))) {
    catalog.meta.sources.push({
      url: 'https://gitea.tendokyu.moe/Yonokid/chutranslation',
      note: 'CHUNITHM HDD 全版本角色表（含日服限定与绝版联动）+ assets2.lxns.net 128x128 官方大头头像核验'
    });
  }
  fs.writeFileSync(catalogPath, JSON.stringify(catalog) + '\n', 'utf8');
  console.log(`\nWrote ${addedHdd} verified HDD/JP-limited characters + ${addedSega} SEGA entries -> total ${catalog.avatars.length} in ${catalogPath} (${(fs.statSync(catalogPath).size / 1024).toFixed(1)} KB)!`);
}
