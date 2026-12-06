import fs from 'node:fs';
import https from 'node:https';

const shouldWrite = process.argv.includes('--write');

function get(url) {
  return new Promise((res, rej) => {
    https.get(url, { headers: { 'User-Agent': 'DeepChuni/212' }, timeout: 15000 }, r => {
      if (r.statusCode >= 300 && r.statusCode < 400 && r.headers.location) {
        return res(get(new URL(r.headers.location, url).href));
      }
      const chunks = [];
      r.on('data', c => chunks.push(c));
      r.on('end', () => res(Buffer.concat(chunks).toString('utf8')));
    }).on('error', rej);
  });
}

function parseCsvLine(line) {
  const out = []; let cur = '', inQ = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQ) {
      if (ch === '"') { if (line[i + 1] === '"') { cur += '"'; i++; } else inQ = false; }
      else cur += ch;
    } else if (ch === '"') inQ = true;
    else if (ch === ',') { out.push(cur); cur = ''; }
    else cur += ch;
  }
  out.push(cur);
  return out;
}

const spellFix = s => String(s || '')
  .replace(/artolines/g, 'altolines')
  .replace(/scilla/g, 'schiller')
  .replace(/melvius/g, 'melvias')
  .replace(/van/g, 'von')
  .replace(/yiamur/g, 'iyamur')
  .replace(/iselia/g, 'iseria')
  .replace(/ahithtophel/g, 'ahithophel')
  .replace(/nereidum/g, 'nereidam')
  .replace(/dandydandominancev/g, 'dandy')
  .replace(/batsh?eba/g, 'bathsheba')
  .replace(/weisse/g, 'weiss')
  .replace(/reisen/g, 'reise')
  .replace(/möwe/g, 'mowe')
  .replace(/puelebabiste/g, 'puelbaviste')
  .replace(/rafinbenelem/g, 'raffinbenerem')
  .replace(/eirene/g, 'irene')
  .replace(/é/g, 'e').replace(/í/g, 'i').replace(/ë/g, 'e').replace(/ö/g, 'o').replace(/ü/g, 'u')
  .replace(/á/g, 'a').replace(/à/g, 'a').replace(/ā/g, 'a').replace(/ū/g, 'u').replace(/ō/g, 'o');

const norm = s => spellFix(
  String(s || '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/\.(png|jpg|jpeg|webp)$/i, '')
    .replace(/\((?:awakened|unawakened|fullbody|full\s*body|alt|variant|chuni)\)/gi, '')
    .replace(/\b(?:fullbody|full\s*body|awakened|character)\b/gi, '')
    .replace(/[\s\u3000_\-‐‑‒–—―／/:：!！?？'"`´’‘“”()（）\[\]【】《》<>.,。、&＆+＋★☆♪♡♥~～]/g, '')
);

const EXCLUDE_RE = /Nameplate|Map[_\s]Icon|Acrylic[_\s]Card|Anniversary|Key[_\s]Visual|Visual[_\s]Collection|Background[_\s]Version|SD[_\s]artwork|Logo|Album|Jacket|Cover|Banner|Icon|Skill|Sticker|Stamp|Trophy|Chibi|Screenshot|Tweet|Twitter|Poster|OST|Track|CD|Badge|Emblem|Frame|Title|Map[_\s]|Course|Story|Dialogue|Cutscene|Manga|Comic|Wallpaper|Header|Statuette|Statue|Everything_Will_Be_One|CHOCOLATE_BOMB/i;
const SHARED_SUBTITLE_RE = /^(?:eiketsu\s*taisen|swimsuit|summer|christmas|halloween|valentine|new\s*year|magical\s*girl|school|idol|before\s*the\s*show|on\s*stage|next\s*stage|still|metaverse\s*variant)$/i;

const rawImgs = JSON.parse(fs.readFileSync('C:\\Users\\Cheems\\AppData\\Local\\Temp\\opencode\\miraheze-api-allimages.json', 'utf8'));
const catalogPath = 'src/avatar-catalog.json';
const catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));

const csvTxt = await get('https://gitea.tendokyu.moe/Yonokid/chutranslation/raw/branch/main/Resource/csv/chara.csv');
const enByGid = new Map();
for (const raw of csvTxt.split(/\r?\n/)) {
  if (!raw.startsWith('chara')) continue;
  const cols = parseCsvLine(raw.trim());
  const m = /^chara0*(\d+)$/.exec(cols[0]);
  if (!m) continue;
  const base = Number(m[1]);
  for (let slot = 0; slot < Math.min(10, cols.length - 1); slot++) {
    const nm = String(cols[slot + 1] || '').trim();
    if (nm && nm !== 'Invalid') enByGid.set(base + slot, nm);
  }
}

const charArt = rawImgs.filter(f => {
  if (!f || !f.name || !f.url) return false;
  if (EXCLUDE_RE.test(f.name)) return false;
  if (!/^image\/(png|webp)$/i.test(f.mime || '')) return false;
  if ((f.width || 0) < 450 || (f.height || 0) < 450) return false;
  if ((f.width || 0) / Math.max(1, f.height || 1) > 1.65) return false;
  return true;
});

function safeUrl(f) {
  if ((f.size || 0) <= 2_600_000) return f.url;
  const m = f.url.match(/^(https:\/\/static\.wikitide\.net\/chunithmstorywiki)\/([^/]+\/[^/]+\/([^/]+))$/);
  if (m) return `${m[1]}/thumb/${m[2]}/900px-${m[3]}`;
  return f.url;
}

const byNorm = new Map();
const awkByBaseNorm = new Map(); // base character norm -> awakened entry

const scoreOf = e => (e.isFull ? 10000 : 0) + (e.isAwk ? 500 : 0) + Math.min(2000, e.height || 0);
const addKey = (map, k, entry) => {
  if (!k || k.length < 4) return;
  const prev = map.get(k);
  if (!prev || scoreOf(entry) > scoreOf(prev)) map.set(k, entry);
};

for (const f of charArt) {
  const isFull = /Full[_\s]?body/i.test(f.name);
  const isAwk = /\(awakened\)|_awakened/i.test(f.name);
  const entry = { ...f, isFull, isAwk, url: safeUrl(f) };
  const cleanFile = f.name.replace(/\.(png|webp)$/i, '').replace(/_/g, ' ');
  addKey(byNorm, norm(cleanFile), entry);

  const dashM = cleanFile.match(/^([^-]+?)\s*-\s*(.+)$/);
  if (dashM) {
    const left = dashM[1].trim();
    const right = dashM[2].replace(/\s*\((?:awakened|unawakened)\)\s*/ig, '').replace(/\s*Fullbody\s*/ig, '').trim();
    const firstWord = left.split(/\s+/)[0];
    if (firstWord && firstWord.length >= 3 && right.length >= 4 && !SHARED_SUBTITLE_RE.test(right)) {
      addKey(byNorm, norm(firstWord + ' ' + right), entry);
    }
    if (isAwk) {
      addKey(awkByBaseNorm, norm(left), entry);
      if (firstWord && firstWord.length >= 5) addKey(awkByBaseNorm, norm(firstWord), entry);
    }
  }
}

let upgraded = 0;
const samples = [];
for (const a of catalog.avatars) {
  if (a.kind !== 'game' || !Number.isInteger(a.gameId)) continue;
  if (a.image && !a.image.includes('assets2.lxns.net')) continue;
  const gid = a.gameId;
  const slot = gid % 10;
  const baseGid = gid - slot;
  const en = enByGid.get(gid) || '';
  const baseEn = enByGid.get(baseGid) || '';
  const hasSlot2 = enByGid.has(baseGid + 2);

  const cands = [];
  if (en) cands.push(en);
  for (const al of a.aliases || []) if (al) cands.push(al);
  if (en.includes('／')) {
    const [left, ...rest] = en.split('／');
    const sub = rest.join(' ').trim();
    if (baseEn && sub) cands.push(baseEn + ' ' + sub);
    if (left && sub) cands.push(left.trim() + ' ' + sub);
  } else if (slot > 0 && baseEn && en && en !== baseEn) {
    cands.push(baseEn + ' ' + en);
  }

  let hit = null;
  for (const c of cands) {
    const nk = norm(c);
    if (byNorm.has(nk)) { hit = byNorm.get(nk); break; }
  }
  // Fallback for unique slot-1 awakened transforms where translator wording differed slightly (e.g. Enraged Gustav vs Wrathful Gustav)
  if (!hit && slot === 1 && !hasSlot2 && baseEn) {
    const bnk = norm(baseEn);
    if (awkByBaseNorm.has(bnk)) hit = awkByBaseNorm.get(bnk);
  }
  if (!hit) continue;
  if (slot === 0 && hit.isAwk) continue;
  if (slot > 0 && baseEn && norm(hit.name) === norm(baseEn)) continue;

  upgraded++;
  samples.push({ id: a.id, gid, name: a.name, en, file: hit.name, dim: `${hit.width}x${hit.height}`, url: hit.url });
  if (shouldWrite) {
    a.image = hit.url;
    a.format = hit.url.endsWith('.webp') ? 'webp' : 'png';
    a.detail = `CHUNITHM Wiki 全身立绘 · ID ${gid}`;
    a.sourcePage = 'https://chunithmstory.miraheze.org/';
  }
}

console.log(`Clean verified Miraheze HD full-body upgrades: ${upgraded}`);
for (const s of samples) {
  console.log(`  ${s.id} ${s.name} [${s.en}] -> ${s.file} (${s.dim})`);
}

if (shouldWrite && upgraded > 0) {
  catalog.meta.fullBodyCount = catalog.avatars.filter(a => a.kind === 'sega' || (a.image && a.image.includes('static.wikitide.net'))).length;
  if (!catalog.meta.sources.some(s => String(s.url || '').includes('chunithmstory.miraheze.org'))) {
    catalog.meta.sources.push({
      url: 'https://chunithmstory.miraheze.org/wiki/Category:Character_Images',
      note: 'CHUNITHM Story Wiki 高清全身/觉醒立绘补充（保留落雪 128x128 官方大头头像）'
    });
  }
  fs.writeFileSync(catalogPath, JSON.stringify(catalog) + '\n', 'utf8');
  console.log(`\nWrote ${upgraded} verified HD full-body upgrades into ${catalogPath} (total full-body: ${catalog.meta.fullBodyCount})!`);
}
