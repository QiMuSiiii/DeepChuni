import fs from 'node:fs';
import zlib from 'node:zlib';
import https from 'node:https';

function get(url) {
  return new Promise((res, rej) => {
    https.get(url, { headers: { 'User-Agent': 'DeepChuni/209' } }, r => {
      let d = '';
      r.on('data', c => { d += c; });
      r.on('end', () => res(d));
    }).on('error', rej);
  });
}

function normTitle(s) {
  return String(s || '')
    .replace(/^[\[【（(][^\]】）)]{1,4}[\]】）)]\s*/, '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s\u3000‐‑‒–—―－\-~～〜・･:：!！?？'"`´’‘“”()（）\[\]【】《》<>.,。、/／\\&＆+＋]/g, '');
}

const shouldWrite = process.argv.includes('--write');

const fc = JSON.parse(fs.readFileSync('src/fitted-constants188.json', 'utf8'));
const sdvx = JSON.parse(fs.readFileSync('src/sdvxin-charts151.json', 'utf8'));
const catCn = JSON.parse(fs.readFileSync('src/catalog-24000.json', 'utf8'));
const delJp = JSON.parse(fs.readFileSync('src/deleted-songs-jp.json', 'utf8'));
const hist = JSON.parse(fs.readFileSync('src/history-snapshots.json', 'utf8'));
const catMate = JSON.parse(zlib.gunzipSync(Buffer.from(hist['25000'].gzip, 'base64')).toString('utf8'));
const jkIndex = JSON.parse(fs.readFileSync('src/jacket-index.json', 'utf8')).files || {};
const jkThumbs = JSON.parse(fs.readFileSync('src/jacket-thumbs90.json', 'utf8')).files || {};
const hasJacket = id => Boolean(id && (jkThumbs[String(id)] || jkIndex[String(id)]));

const normalByTitle = new Map();
const addNormal = s => {
  if (!s || Number(s.id) >= 8000 || !s.title) return;
  const k = normTitle(s.title);
  if (!k) return;
  const prev = normalByTitle.get(k);
  if (!prev || (!hasJacket(prev) && hasJacket(s.id))) normalByTitle.set(k, Number(s.id));
};
for (const s of catMate.songs || []) addNormal(s);
for (const s of catCn.songs || []) addNormal(s);
for (const s of delJp.songs || []) addNormal(s);

const sdvxByTK = new Map();
const sdvxByWeId = new Map();
for (const w of sdvx.weList || []) {
  const title = String(w[1] || '').trim();
  const rawTag = String(w[3] || '');
  const m = rawTag.match(/^(.*?)\s*[☆★]\s*(\d)$/);
  const kanji = m ? m[1].trim() : rawTag.replace(/[☆★\d\s]/g, '').trim();
  const star = m ? Number(m[2]) : null;
  const weId = Number(w[6]) || null;
  const originId = Number(w[7]) || null;
  const item = { title, kanji, star, weId, originId };
  if (weId >= 8000) sdvxByWeId.set(weId, item);
  if (title && kanji) sdvxByTK.set(normTitle(title) + '|' + kanji, item);
}

const legacySrc = fs.readFileSync('scripts/backfill-legacy-we-fitted204.mjs', 'utf8');
const legacyWe = {};
for (const m of legacySrc.matchAll(/^\s*(\d{4}):(\{.*\}),?\s*$/gm)) {
  try { legacyWe[Number(m[1])] = JSON.parse(m[2]); } catch {}
}

let fishWe = [];
try {
  const fishData = JSON.parse(await get('https://www.diving-fish.com/api/chunithmprober/music_data'));
  fishWe = fishData.filter(s => Number(s.id) >= 8000);
} catch (e) {
  console.warn('Fish music_data fetch skipped:', e.message);
}

const allWeIds = new Set([
  ...Object.keys(legacyWe).map(Number),
  ...fishWe.map(s => Number(s.id)),
  ...sdvxByWeId.keys()
]);
const fishById = new Map(fishWe.map(s => [Number(s.id), s]));
const wm = {};
const missingJacket = [];

for (const id of [...allWeIds].sort((a, b) => a - b)) {
  const leg = legacyWe[id];
  const fish = fishById.get(id);
  const sv = sdvxByWeId.get(id);
  let rawTitle = leg?.title || sv?.title || fish?.title || '';
  let kanji = leg?.kanji || sv?.kanji || '';
  const preM = rawTitle.match(/^[\[【（(]([^\]】）)]{1,3})[\]】）)]\s*(.+)$/);
  if (preM) {
    if (!kanji) kanji = preM[1].trim();
    rawTitle = preM[2].trim();
  }
  if (!kanji && Array.isArray(fish?.level)) {
    const lv = fish.level.find(x => x && x !== '-');
    if (lv) kanji = String(lv).trim();
  }
  const svTK = sdvxByTK.get(normTitle(rawTitle) + '|' + kanji) || null;
  let star = leg?.star ?? sv?.star ?? svTK?.star ?? null;
  let originId = sv?.originId || svTK?.originId || normalByTitle.get(normTitle(rawTitle)) || null;
  if (!originId && /怒槌/.test(rawTitle)) originId = normalByTitle.get(normTitle('怒槌')) || null;
  if (!originId && /B\.B\.K\.K\.B\.K\.K/i.test(rawTitle)) originId = normalByTitle.get(normTitle('B.B.K.K.B.K.K.')) || null;
  if (!originId && /裏表ラバーズ/.test(rawTitle)) originId = normalByTitle.get(normTitle('裏表ラバーズ')) || null;
  if (!originId && /G\s*e\s*n\s*g\s*a\s*o\s*z\s*o/i.test(rawTitle)) originId = normalByTitle.get(normTitle('G e n g a o z o')) || null;
  if (!originId && /conflict/i.test(rawTitle)) originId = normalByTitle.get(normTitle('conflict')) || null;
  if (!originId && /チルノのパーフェクトさんすう教室/.test(rawTitle)) originId = normalByTitle.get(normTitle('チルノのパーフェクトさんすう教室')) || null;
  if (!originId && /Help me.*あーりん|えーりん/.test(rawTitle)) originId = normalByTitle.get(normTitle('Help me, ERINNNNNN!!')) || null;
  if (!originId && /ウソテイ/.test(rawTitle)) originId = normalByTitle.get(normTitle('イロドリミドリ杯花映塚全一決定戦公式テーマソング『ウソテイ』')) || (hasJacket(id) ? id : null);
  if (!originId && hasJacket(id)) originId = id;
  if (!originId) {
    const nt = normTitle(rawTitle);
    for (const [k, nid] of normalByTitle) {
      if (k.length >= 4 && nt.length >= 4 && (nt.includes(k) || k.includes(nt))) {
        originId = nid;
        break;
      }
    }
  }
  if (!rawTitle) continue;
  wm[String(id)] = [rawTitle, kanji || '', Number.isFinite(star) ? star : 0, originId || 0];
  if (!originId || !hasJacket(originId)) missingJacket.push({ id, title: rawTitle, kanji, star, originId });
}

console.log('Built wm entries:', Object.keys(wm).length, '| JSON size:', JSON.stringify(wm).length, 'bytes');
console.log('Entries missing local jacket:', missingJacket.length, missingJacket);

const checkIds = [8108,8136,8144,8201,8203,8230,8231,8235,8242,8255,8256,8258,8261,8269,8273,8284,8285,8288,8302];
console.log('\nUser screenshot 19 WE IDs resolution:');
for (const id of checkIds) {
  const e = wm[String(id)];
  console.log(`  #${id} ->`, JSON.stringify(e), 'jacketOK:', e ? hasJacket(e[3] || id) : false);
}

if (shouldWrite) {
  fc.wm = wm;
  fs.writeFileSync('src/fitted-constants188.json', JSON.stringify(fc) + '\n', 'utf8');
  console.log('\nWrote fc.wm into src/fitted-constants188.json!');
}
