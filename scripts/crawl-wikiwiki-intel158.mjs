import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const workDir = path.join(root, '.work');
fs.mkdirSync(workDir, { recursive: true });
const cachePath = path.join(workDir, 'wikiwiki-intel-cache158.json');
const pageListPath = path.join(workDir, 'wikiwiki-pages158.json');

const HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  'Accept': 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.8',
  'Accept-Language': 'ja,zh-CN;q=0.9,en;q=0.8'
};
const sleep = ms => new Promise(r => setTimeout(r, ms));

function decodeEntities(s) {
  return String(s || '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)));
}

function htmlToCleanLines(frag) {
  let s = String(frag || '');
  s = s.replace(/<a[^>]*class="[^"]*note_super[^"]*"[^>]*>[\s\S]*?<\/a>/gi, '');
  s = s.replace(/<span[^>]*class="[^"]*edit[^"]*"[^>]*>[\s\S]*?<\/span>/gi, '');
  s = s.replace(/<a[^>]*class="[^"]*anchor_super[^"]*"[^>]*>[\s\S]*?<\/a>/gi, '');
  s = s.replace(/<ruby>\s*([\s\S]*?)\s*(?:<rp>[\s\S]*?<\/rp>)?\s*<rt>\s*([\s\S]*?)\s*<\/rt>\s*(?:<rp>[\s\S]*?<\/rp>)?\s*<\/ruby>/gi, (_, base, rt) => {
    const b = base.replace(/<[^>]+>/g, '').trim();
    const r = rt.replace(/<[^>]+>/g, '').trim();
    return r && r !== b ? `${b}(${r})` : b;
  });
  s = s.replace(/<br\s*\/?>/gi, '\n');
  s = s.replace(/<\/li>/gi, '\n');
  s = s.replace(/<\/p>/gi, '\n');
  s = s.replace(/<li[^>]*>/gi, '・');
  s = s.replace(/<[^>]+>/g, '');
  s = decodeEntities(s);
  return s
    .split('\n')
    .map(l => l.replace(/[ \t]+/g, ' ').trim())
    .filter(l => l && !/^(?:↑|編集|コメント)$/.test(l))
    .join('\n');
}

function parseWikiSongHtml(html) {
  const bodyM = html.match(/<div id="body"[^>]*>([\s\S]*?)(?:<div id="attach"|<div class="toolbox-container|<hr class="note_hr")/i);
  const body = bodyM ? bodyM[1] : html;
  // Find heading whose plain text is 情報 or 楽曲情報
  const headingRe = /<h([234])[^>]*>([\s\S]*?)<\/h\1>/gi;
  const headings = [];
  let m;
  while ((m = headingRe.exec(body)) !== null) {
    const plain = decodeEntities(m[2].replace(/<[^>]+>/g, '')).replace(/[†✎\s]/g, '');
    headings.push({ level: Number(m[1]), plain, start: m.index, end: m.index + m[0].length });
  }
  let infoHtml = '';
  for (let i = 0; i < headings.length; i++) {
    if (headings[i].plain === '情報' || headings[i].plain === '楽曲情報' || headings[i].plain === '曲情報') {
      const next = headings.slice(i + 1).find(h => h.level <= headings[i].level);
      infoHtml = body.slice(headings[i].end, next ? next.start : body.length);
      break;
    }
  }
  const infoText = infoHtml ? htmlToCleanLines(infoHtml) : '';
  const extractCell = label => {
    const re = new RegExp(`<th[^>]*>\\s*${label}\\s*<\\/th>\\s*<td[^>]*>([\\s\\S]*?)<\\/td>`, 'i');
    const cm = body.match(re);
    return cm ? htmlToCleanLines(cm[1]).replace(/\n/g, ' / ') : '';
  };
  const unlock = extractCell('解禁方法');
  const chara = extractCell('対応キャラ');
  const bpm = extractCell('BPM');
  const lines = infoText.split('\n').filter(Boolean);
  return { lines, unlock, chara, bpm };
}

// Load or fetch wikiwiki page list
let wikiPages = [];
const scratchPages = 'C:/Users/Cheems/.gemini/antigravity/brain/5a08d48e-911b-4f08-8e24-89ab9271cb80/scratch/wikiwiki_pages.json';
if (fs.existsSync(pageListPath)) {
  wikiPages = JSON.parse(fs.readFileSync(pageListPath, 'utf8'));
} else if (fs.existsSync(scratchPages)) {
  wikiPages = JSON.parse(fs.readFileSync(scratchPages, 'utf8'));
  fs.writeFileSync(pageListPath, JSON.stringify(wikiPages));
} else {
  const r = await fetch('https://wikiwiki.jp/chunithmwiki/::cmd/list', { headers: HEADERS, signal: AbortSignal.timeout(20000) });
  const t = await r.text();
  const s = new Set();
  for (const mm of t.matchAll(/href="\/chunithmwiki\/([^"?#]+)"/g)) {
    try { const p = decodeURIComponent(mm[1]); if (!p.startsWith('::')) s.add(p); } catch {}
  }
  wikiPages = [...s];
  fs.writeFileSync(pageListPath, JSON.stringify(wikiPages));
}

// Collect ALL songs across CN + ALL JP snapshots + Deleted JP
const allSongs = new Map();
const cat24 = JSON.parse(fs.readFileSync(path.join(root, 'src/catalog-24000.json'), 'utf8'));
for (const s of (cat24.songs || [])) allSongs.set(Number(s.id), { ...s, inCn: true });
const hist = JSON.parse(fs.readFileSync(path.join(root, 'src/history-snapshots.json'), 'utf8'));
for (const snap of Object.values(hist)) {
  const arr = snap?.songs || snap?.data?.songs || (Array.isArray(snap) ? snap : []);
  if (Array.isArray(arr)) {
    for (const s of arr) {
      if (s?.id != null && !allSongs.has(Number(s.id))) allSongs.set(Number(s.id), { ...s, inCn: false });
    }
  }
}
const delJp = JSON.parse(fs.readFileSync(path.join(root, 'src/deleted-songs-jp.json'), 'utf8'));
for (const s of (delJp.songs || [])) {
  if (!allSongs.has(Number(s.id))) allSongs.set(Number(s.id), { ...s, inCn: false, deleted: true });
}

// Build title -> wikiwiki page map
const normExact = s => String(s || '').normalize('NFKC').trim().toLowerCase();
const normLoose = s => String(s || '')
  .normalize('NFKC')
  .toLowerCase()
  .replace(/[\s\u3000・•･‧／/\\:：;；!！?？'"“”‘’`´＾^~〜～\-－_＿—―‐‑–—()（）\[\]【】「」『』<>《》.,。、★☆♪♫♡♥♦♠♣†‡×÷+＋=＝&＆@＠#＃$＄%％]/g, '');

const songWikiPages = wikiPages.filter(p => !p.includes('/comment') && !/^(?:include|キャラinclude|イベントinclude|MenuBar|FrontPage|SandBox|SideBar|Recent|CHUNITHM|ジャンル別|難易度|楽曲一覧|新曲|旧曲|称号|マッチング|進行度|新規取得不可|スキル|マップ|コース|キャラクター|アイテム|レート|オーバーパワー|用語|掲示板|テンプレート)/i.test(p));
const byExact = new Map();
const byLoose = new Map();
for (const p of songWikiPages) {
  const e = normExact(p);
  if (!byExact.has(e)) byExact.set(e, p);
  const noSongSuffix = p.replace(/\(楽曲名\)$/, '');
  if (noSongSuffix !== p) {
    byExact.set(normExact(noSongSuffix), p); // Prefer (楽曲名) over (キャラクター名)
  }
  const l = normLoose(noSongSuffix);
  if (l) {
    if (!byLoose.has(l)) byLoose.set(l, []);
    byLoose.get(l).push(p);
  }
}

function resolveWikiPage(song) {
  const e = normExact(song.title);
  if (byExact.has(e + '(楽曲名)')) return byExact.get(e + '(楽曲名)');
  if (byExact.has(e)) return byExact.get(e);
  const l = normLoose(song.title);
  const cands = byLoose.get(l) || [];
  if (!cands.length) return null;
  return cands.find(c => /\(楽曲名\)$/.test(c)) || cands.find(c => !/\(キャラクター名\)|\(リンク\)|\//.test(c)) || cands[0];
}

// Priority scoring so iconic/boss/ORIGINAL/high-level/CN songs are crawled first!
const SHOWCASE_IDS = new Set([
  3, 6, 7, 38, 46, 47, 138, 142, 144, 180, 203, 412, 437, 456, 540, 560, 616, 628, 709, 825, 916, 1020, 2000, 2038, 2248, 2403
]);
const SHOWCASE_TITLES = new Set([
  'TiamaT:F minor', '混沌を越えし我らが神聖なる調律主を讃えよ', 'larva', 'B.B.K.K.B.K.K.',
  'FREEDOM DiVE', '怒槌', '祈 -我ら神祖と共に歩む者なり-', '業 -善なる神とこの世の悪について-',
  'Forsaken Tale', '蜘蛛の糸', 'Daphnis', 'End Time', 'World Vanquisher', 'Xevel',
  'Elemental Creation', 'Garakuta Doll Play', 'Alea jacta est!', 'Contrapasso -paradiso-',
  'Λzure Vixen', 'Shattered Memories', 'Destr0yer', 'POTENTIAL', 'Schrecklicher Aufstand',
  'Macrocosmos', 'To：Be Continued', 'otorii INNOVATED -[i]3-', 'Trrricksters!!', 'Parousia',
  'The EmpErroR', 'Calamity Fortune', '宿星審判', '宙の隣', 'Luminous', 'X-VERSE', 'MeteorSnow',
  '千本桜', '初音ミクの消失', 'Brain Power', 'Altale', 'conflict', 'FLOWER', 'Aragami',
  'Λlpha', 'ω4', '宿命', 'Viyella\'s Tears', 'Viyella\'s Scream', 'MALKUTH -The Last Runway of Life-'
]);

function maxConstOf(s) {
  let mx = 0;
  for (const d of (s.difficulties || [])) {
    const v = Number(d.level_value || 0);
    if (v > mx) mx = v;
  }
  return mx;
}

const queue = [];
for (const [id, s] of allSongs) {
  const page = resolveWikiPage(s);
  if (!page) continue;
  const mc = maxConstOf(s);
  const isOrig = s.genre === '原创' || s.genre === 'ORIGINAL';
  let prio = 0;
  if (SHOWCASE_TITLES.has(s.title) || SHOWCASE_IDS.has(id)) prio += 10000;
  if (mc >= 15.0) prio += 3000;
  else if (mc >= 14.5) prio += 2000;
  else if (mc >= 14.0) prio += 1200;
  else if (mc >= 13.5) prio += 600;
  if (isOrig) prio += 900;
  if (s.inCn) prio += 300;
  prio += Math.round(mc * 20);
  queue.push({ id, title: s.title, page, prio });
}
queue.sort((a, b) => b.prio - a.prio || a.id - b.id);

const limitArg = Number(process.argv[2] || 0);
let cache = {};
if (fs.existsSync(cachePath)) {
  try { cache = JSON.parse(fs.readFileSync(cachePath, 'utf8')); } catch {}
}

const pending = queue.filter(q => !cache[q.id] || cache[q.id].status === 'retry');
const targetList = limitArg > 0 ? pending.slice(0, limitArg) : pending;
console.log(`Queue total=${queue.length}, alreadyCached=${Object.keys(cache).length}, toFetch=${targetList.length}`);

let delayMs = 2800;
let okStreak = 0;
let fetched = 0, ok = 0, miss = 0;

function saveCache() {
  fs.writeFileSync(cachePath, JSON.stringify(cache));
}

for (const item of targetList) {
  const url = 'https://wikiwiki.jp/chunithmwiki/' + encodeURIComponent(item.page).replace(/%2F/g, '/');
  let done = false;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const r = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(15000) });
      if (r.status === 429) {
        okStreak = 0;
        delayMs = Math.min(6000, Math.round(delayMs * 1.25 + 600));
        const wait = 14000 + attempt * 8000;
        console.log(`  [429] id=${item.id} (${item.title}) -> backoff ${wait}ms, next delay=${delayMs}ms`);
        await sleep(wait);
        continue;
      }
      if (r.status === 404) {
        cache[item.id] = { page: item.page, url, lines: [], unlock: '', chara: '', bpm: '', status: '404', at: Date.now() };
        miss++;
        done = true;
        break;
      }
      if (r.ok) {
        const html = await r.text();
        const parsed = parseWikiSongHtml(html);
        cache[item.id] = { page: item.page, url, ...parsed, status: 'ok', at: Date.now() };
        ok++;
        okStreak++;
        if (okStreak >= 8 && delayMs > 2400) {
          delayMs = Math.max(2400, delayMs - 150);
          okStreak = 0;
        }
        done = true;
        break;
      }
      await sleep(3000);
    } catch (e) {
      await sleep(3000);
    }
  }
  if (!done) {
    cache[item.id] = { page: item.page, url, lines: [], status: 'retry', at: Date.now() };
    miss++;
  }
  fetched++;
  if (fetched % 10 === 0 || fetched === targetList.length) {
    saveCache();
    console.log(`Progress: ${fetched}/${targetList.length} (ok=${ok}, miss=${miss}, delay=${delayMs}ms, totalCached=${Object.keys(cache).length})`);
  }
  await sleep(delayMs);
}
saveCache();
console.log('Done crawling wikiwiki batch.');
