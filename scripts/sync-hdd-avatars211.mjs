import fs from 'node:fs';
import https from 'node:https';

const shouldWrite = process.argv.includes('--write');

function fetchUrl(url, method = 'GET') {
  return new Promise((resolve, reject) => {
    const req = https.request(url, { method, headers: { 'User-Agent': 'DeepChuni/211' }, timeout: 15000 }, res => {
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
const normName = s => String(s || '')
  .normalize('NFKC')
  .toLowerCase()
  .replace(/[\s\u3000・･/／()（）\[\]【】!！?？~～〜‐‑‒–—―－\-.,。、'"`´’‘“”&＆]/g, '');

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

const SERIES_META = {
  chunithm: 'CHUNITHM～PARADISE',
  'chunithm-new': 'NEW',
  'chunithm-sun': 'SUN',
  'chunithm-luminous': 'LUMINOUS',
  'chunithm-verse': 'VERSE',
  'chunithm-x-verse': 'X-VERSE',
  'chunithm-x-verse-x': 'X-VERSE-X',
  'chunithm-mate': 'MATE',
  'irodori-midori': '彩绿 / イロドリミドリ',
  cardmaker: 'CARD MAKER',
  game: '其他角色'
};

const IRODORI_RE = /明坂\s*芹菜|御形\s*アリシアナ|天王洲\s*なずな|箱部\s*なる|小仏\s*凪|月鈴\s*白奈|月鈴\s*那知|藤堂\s*陽南衣|桔梗\s*小夜曲|芒崎\s*奏|五十嵐\s*撫子|萩原\s*七々瀬|葛城\s*華|小野\s*美苗|イロドリミドリ|Serina Akesaka|Aliciana Ogata|Nazuna Tennozu|Naru Hakobe|Nagi Kobotoke|Shirona Tsukisuzu|Nachi Tsukisuzu|Hinako Toudou|Kanade Nogezaki/i;

const CN_ALIASES = {
  730: ['鹿目圆', '小圆', '魔法少女小圆'], 731: ['鹿目圆', '魔法少女小圆'], 732: ['鹿目圆', '魔法少女小圆'], 733: ['圆神', '究极圆', '鹿目圆', '魔法少女小圆'],
  740: ['晓美焰', '黑长直', '魔法少女小圆'], 741: ['晓美焰', '魔法少女小圆'], 742: ['晓美焰', '魔法少女小圆'],
  750: ['美树沙耶香', '魔法少女小圆'], 760: ['巴麻美', '学姐', '魔法少女小圆'], 770: ['佐仓杏子', '魔法少女小圆'],
  830: ['战场原黑仪', '物语系列', '化物语'], 840: ['阿良良木历', '垃圾君', '物语系列'], 850: ['忍野忍', '小忍', '物语系列'],
  860: ['远野美凪', '美凪', 'AIR', 'Key'], 880: ['雾岛佳乃', 'AIR', 'Key'], 900: ['神尾观铃', '观铃', '观铃亲', 'AIR', 'Key'], 930: ['土豆', '波太', 'AIR', 'Key'],
  940: ['椎名真由理', '嘟嘟噜', '命运石之门'], 950: ['桐生萌郁', '命运石之门'], 960: ['漆原琉华', '命运石之门'], 970: ['菲利斯', '命运石之门'],
  980: ['阿万音铃羽', '打工战士', '命运石之门'], 990: ['牧濑红莉栖', '助手', '克里斯蒂娜', '命运石之门'], 1000: ['冈部伦太郎', '凤凰院凶真', '胸针', '命运石之门'], 1010: ['桥田至', '桶子', '命运石之门'],
  1170: ['北原春希', '白色相簿2', '白学'], 1180: ['小木曾雪菜', '雪菜', '白色相簿2', '白学'], 1190: ['冬马和纱', '冬马', '白色相簿2', '白学'],
  14060: ['艾伦', '艾伦耶格尔', '进击的巨人'], 14061: ['巨人艾伦', '进击的巨人'], 14070: ['三笠', '进击的巨人'], 14080: ['阿尔敏', '进击的巨人'], 14090: ['利威尔', '兵长', '进击的巨人'],
  13970: ['托尔', '小林家的龙女仆'], 13980: ['小林', '小林家的龙女仆'], 13990: ['康娜', '小林家的龙女仆'], 14000: ['艾露玛', '小林家的龙女仆'], 14010: ['露科亚', '小林家的龙女仆'], 14020: ['伊露露', '小林家的龙女仆'],
  14590: ['影山茂夫', '龙套', '灵能百分百'], 14600: ['灵幻新隆', '灵能百分百'], 14660: ['茅森月歌', '红烧天堂', '炽焰天穹'],
  15100: ['小鸟游六花', '六花', '中二病也要谈恋爱'], 15750: ['中野四叶', '五等分的新娘'], 15760: ['中野五月', '五等分的新娘']
};

const catalogPath = 'src/avatar-catalog.json';
const catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));

// Step 1: Strip any v210 jp-limited / jp-new entries so script is 100% idempotent
const baseAvatars = catalog.avatars.filter(a => a.series !== 'jp-limited' && a.series !== 'jp-new' && !String(a.detail || '').startsWith('日服/绝版角色资料') && !String(a.detail || '').startsWith('游戏角色大头头像'));
console.log(`Clean baseline avatars (pre-v210): ${baseAvatars.length}`);

// Step 2: Add any newly published SEGA official full-body entries (e.g. MATE ep. V m_18..m_20)
const existingOfficialKeys = new Set(baseAvatars.map(a => a.officialKey).filter(Boolean));
const existingIds = new Set(baseAvatars.map(a => a.id));
let addedSega = 0;
try {
  const sega = JSON.parse((await fetchUrl('https://chunithm.sega.jp/storage/json/chara.json')).body.toString('utf8'));
  for (const x of Array.isArray(sega) ? sega : []) {
    if (!x || !x.page || !x.id || !x.name) continue;
    const key = `${x.page}/${x.id}`;
    if (existingOfficialKeys.has(key)) continue;
    const id = `sega-${x.page}-${x.id}`;
    if (existingIds.has(id)) continue;
    const series = SERIES_META[x.page] ? x.page : 'chunithm-mate';
    baseAvatars.push({
      id,
      name: String(x.name).trim(),
      gameId: null,
      kind: 'sega',
      series,
      seriesName: SERIES_META[series] || series,
      label: String(x.label || '').trim(),
      artist: String(x.artist || '').trim(),
      release: String(x.release || '').trim(),
      aliases: [],
      image: `https://chunithm.sega.jp/storage/chara/${x.page}/illustration/${x.id}.webp`,
      format: 'webp',
      detail: 'SEGA 官网立绘',
      officialKey: key,
      sourcePage: 'https://chunithm.sega.jp/character/'
    });
    existingOfficialKeys.add(key);
    existingIds.add(id);
    addedSega++;
  }
  console.log(`Added new SEGA official full-body characters: ${addedSega}`);
} catch (e) {
  console.warn('SEGA chara.json fetch failed:', e.message);
}

// Step 3: Load chronological HDD version snapshots from Yonokid/chutranslation to know exact debut version + JP/EN names
const p = '9851e6e7b1a622c4e3fa98da09280a70cfa0bb9a';
const versionSnapshots = [
  { series: 'chunithm', url: `https://gitea.tendokyu.moe/Yonokid/chutranslation/raw/commit/${p}/SDBT_11000/src/csv/AT00/chara.csv` },
  { series: 'chunithm-new', url: `https://gitea.tendokyu.moe/Yonokid/chutranslation/raw/commit/${p}/SDHD_20500/src/csv/AT00/chara.csv` },
  { series: 'chunithm-sun', url: `https://gitea.tendokyu.moe/Yonokid/chutranslation/raw/commit/${p}/SDHD_21500/src/csv/AT00/chara.csv` },
  { series: 'chunithm-luminous', url: `https://gitea.tendokyu.moe/Yonokid/chutranslation/raw/commit/${p}/SDHD_22000/src/csv/AT00/chara.csv` },
  { series: 'chunithm-verse', url: 'https://gitea.tendokyu.moe/Yonokid/chutranslation/raw/commit/661788ef7218f48ef188ab89baeaf964c1598c4f/Resource/csv/chara.csv' },
  { series: 'chunithm-x-verse', url: 'https://gitea.tendokyu.moe/Yonokid/chutranslation/raw/commit/f19d9568/Resource/csv/chara.csv' },
  { series: 'chunithm-x-verse-x', url: 'https://gitea.tendokyu.moe/Yonokid/chutranslation/raw/commit/59da239e/Resource/csv/chara.csv' },
  { series: 'chunithm-mate', url: 'https://gitea.tendokyu.moe/Yonokid/chutranslation/raw/commit/9c8bd083/Resource/csv/chara.csv' },
  { series: 'chunithm-mate', isMain: true, url: 'https://gitea.tendokyu.moe/Yonokid/chutranslation/raw/branch/main/Resource/csv/chara.csv' }
];

const jpNames = new Map();
const enNames = new Map();
const anyNames = new Map();
const debutSeries = new Map(); // gid -> earliest version series

for (const snap of versionSnapshots) {
  try {
    const r = await fetchUrl(snap.url);
    if (r.status !== 200) { console.log('Skip snap', snap.series, r.status); continue; }
    const m = parseCharaCsv(r.body.toString('utf8'));
    for (const [gid, name] of m) {
      if (!debutSeries.has(gid)) {
        // Refine CHUNITHM~PARADISE (<11430) vs NEW (11430..14449) because SDBT_11000 only covers AIR; PARADISE ended at ~11420!
        if (snap.series === 'chunithm-new' && gid < 11430) debutSeries.set(gid, 'chunithm');
        else debutSeries.set(gid, snap.series);
      }
      if (snap.isMain) {
        if (hasJapanese(name)) { if (!jpNames.has(gid)) jpNames.set(gid, name); }
        else enNames.set(gid, name);
      } else {
        if (hasJapanese(name) && !jpNames.has(gid)) jpNames.set(gid, name);
      }
      if (!anyNames.has(gid)) anyNames.set(gid, name);
    }
  } catch (e) {
    console.log('Err snap', snap.series, e.message);
  }
}

// Step 4: Match existing SEGA full-body entries that have gameId: null -> attach exact HDD gameId (eliminating ALL duplicates!)
const existingByGameId = new Map();
const existingByNormName = new Map();
const segaNullByNorm = new Map();

for (const a of baseAvatars) {
  if (Number.isInteger(a.gameId)) existingByGameId.set(a.gameId, a);
  const nk = normName(a.name);
  if (nk) {
    if (!existingByNormName.has(nk)) existingByNormName.set(nk, []);
    existingByNormName.get(nk).push(a);
    if (a.kind === 'sega' && a.gameId == null && !segaNullByNorm.has(nk)) {
      segaNullByNorm.set(nk, a);
    }
  }
}

let linkedSegaIds = 0;
const allGids = [...new Set([...jpNames.keys(), ...enNames.keys(), ...anyNames.keys()])].sort((a, b) => a - b);
for (const gid of allGids) {
  if (existingByGameId.has(gid)) continue;
  const jp = jpNames.get(gid) || '';
  const en = enNames.get(gid) || '';
  const nk = normName(jp || en || anyNames.get(gid));
  const hitSega = segaNullByNorm.get(nk);
  if (hitSega) {
    hitSega.gameId = gid;
    if (en && en !== hitSega.name && !(hitSega.aliases || []).includes(en)) {
      hitSega.aliases = [...(hitSega.aliases || []), en];
    }
    existingByGameId.set(gid, hitSega);
    segaNullByNorm.delete(nk);
    linkedSegaIds++;
  }
}
console.log(`Linked HDD gameId directly onto existing SEGA full-body entries (eliminating duplicates!): ${linkedSegaIds}`);

// Step 5: Collect strictly non-duplicate missing HDD candidates (skip ANY gid or normalized name already in catalog!)
const candidates = [];
const seenNewNorm = new Set();
let skippedDupName = 0;
for (const gid of allGids) {
  if (existingByGameId.has(gid)) continue;
  const jp = jpNames.get(gid) || '';
  const en = enNames.get(gid) || '';
  const name = jp || en || anyNames.get(gid) || '';
  if (!name) continue;
  const nk = normName(name);
  if (existingByNormName.has(nk) || seenNewNorm.has(nk)) {
    skippedDupName++;
    continue;
  }
  seenNewNorm.add(nk);
  candidates.push({ gid, name, jp, en });
}
console.log(`Unique missing HDD candidates: ${candidates.length} (skipped ${skippedDupName} name duplicates)`);

// Step 6: Verify assets2.lxns.net/chunithm/character/<gid>.png returns 200 OK (zero broken images!)
let okCount = 0, failCount = 0;
const verified = [];
await runPool(candidates, 32, async c => {
  const url = `https://assets2.lxns.net/chunithm/character/${c.gid}.png`;
  try {
    let r = await fetchUrl(url, 'HEAD');
    if (r.status === 405) r = await fetchUrl(url, 'GET');
    if (r.status === 200) {
      okCount++;
      const aliases = [...(CN_ALIASES[c.gid] || [])];
      if (c.en && c.en !== c.name && !aliases.includes(c.en)) aliases.push(c.en);
      let series = debutSeries.get(c.gid) || 'chunithm';
      if (IRODORI_RE.test(c.name) || IRODORI_RE.test(c.en)) series = 'irodori-midori';
      verified.push({
        id: 'character-' + c.gid,
        name: c.name,
        gameId: c.gid,
        kind: 'game',
        series,
        seriesName: SERIES_META[series] || '其他角色',
        label: '',
        artist: '',
        release: '',
        aliases,
        image: url,
        format: 'png',
        detail: `游戏角色大头头像 · ID ${c.gid}`
      });
    } else {
      failCount++;
    }
  } catch {
    failCount++;
  }
});

verified.sort((a, b) => a.gameId - b.gameId);
const seriesCounts = {};
for (const v of verified) seriesCounts[v.seriesName] = (seriesCounts[v.seriesName] || 0) + 1;
console.log(`Verified 200 OK unique HDD characters: ${okCount} (404 skipped: ${failCount})`);
console.log('Added breakdown by official CHUNITHM version series:', seriesCounts);

if (shouldWrite) {
  const finalAvatars = [...baseAvatars, ...verified];
  // Final verification: ZERO duplicate ids, ZERO jp-limited/jp-new series!
  const idSet = new Set();
  for (const a of finalAvatars) {
    if (idSet.has(a.id)) throw new Error('Duplicate avatar id: ' + a.id);
    if (a.series === 'jp-limited' || a.series === 'jp-new') throw new Error('Forbidden series: ' + a.series);
    idSet.add(a.id);
  }
  const valCheck = finalAvatars.filter(a => normName(a.name) === normName('七海 あおい＆高砂 瑞穂／バレンタインメモリー'));
  console.log('Check 七海 あおい＆高砂 瑞穂／バレンタインメモリー entries (MUST be 1, kind=sega, with gameId=8970):', valCheck.map(x => ({ id: x.id, kind: x.kind, series: x.series, gameId: x.gameId })));
  const misuzuCheck = finalAvatars.filter(a => a.gameId === 900);
  console.log('Check 神尾 観鈴 (#900):', misuzuCheck.map(x => ({ id: x.id, name: x.name, series: x.series, seriesName: x.seriesName })));

  catalog.avatars = finalAvatars;
  catalog.meta.retrievedAt = '2026-12-04';
  catalog.meta.total = finalAvatars.length;
  catalog.meta.gameCount = finalAvatars.filter(a => Number.isInteger(a.gameId)).length;
  catalog.meta.officialArtCount = finalAvatars.filter(a => a.kind === 'sega').length;
  fs.writeFileSync(catalogPath, JSON.stringify(catalog) + '\n', 'utf8');
  console.log(`\nSaved ${finalAvatars.length} deduplicated avatars (${catalog.meta.officialArtCount} SEGA full-body + ${finalAvatars.length - catalog.meta.officialArtCount} game/bundled) to ${catalogPath}!`);
}
