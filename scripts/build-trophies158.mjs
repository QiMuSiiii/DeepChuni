import fs from 'node:fs';
import path from 'node:path';
import { classifyTrophyCategory, normalizeJa, translateTrophyConditionJaToZh } from './rules/trophyRules.mjs';
import { intelSongs, titleKey } from './rules/songIntelSources159.mjs';

const root = path.resolve(import.meta.dirname, '..');
const scratch = 'C:/Users/Cheems/.gemini/antigravity/brain/5a08d48e-911b-4f08-8e24-89ab9271cb80/scratch';
const workDir = path.join(root, '.work');
fs.mkdirSync(workDir, { recursive: true });

// 1. Load all songs (CN + JP + deleted) for song linking & CN availability
const cnSongIds = new Set();
const cat24 = JSON.parse(fs.readFileSync(path.join(root, 'src/catalog-24000.json'), 'utf8'));
for (const s of (cat24.songs || [])) {
  cnSongIds.add(Number(s.id));
}
const hist = JSON.parse(fs.readFileSync(path.join(root, 'src/history-snapshots.json'), 'utf8'));
const delJp = JSON.parse(fs.readFileSync(path.join(root, 'src/deleted-songs-jp.json'), 'utf8'));
const allSongs = intelSongs(cat24, hist, delJp);

const stripWikiFootnote = s => String(s || '').replace(/\s*※\d*$/g, '').trim();
const normKey = s => {
  const cleaned = stripWikiFootnote(s).normalize('NFKC').toLowerCase()
    .replace(/の試練を越えし者/g, 'の試練を超えし者')
    .replace(/✕/g, '×');
  const stripped = cleaned.replace(/[\s\u3000・•･‧／/\\:：;；!！?？'"“”‘’`´^~〜～\-－_＿—―─━()（）\[\]【】「」『』<>《》.,。、★☆♪♫♡♥⋯…]+/g, '');
  return stripped || cleaned.replace(/\s+/g, '');
};

const songByNormTitle = new Map();
const songTitlesDesc = [];
for (const [id, s] of allSongs) {
  const nt = titleKey(s.title);
  if (nt && !songByNormTitle.has(nt)) songByNormTitle.set(nt, s);
  const cleanTitle = normalizeJa(s.title);
  if (cleanTitle.length >= 2) songTitlesDesc.push({ id, title: cleanTitle, norm: nt });
}
songTitlesDesc.sort((a, b) => b.title.length - a.title.length);

// 2. Load LXNS trophies (copy to .work for persistence)
const lxnsWork = path.join(workDir, 'lxns_trophies158.json');
const lxnsScratch = path.join(scratch, 'lxns_trophies.json');
if (!fs.existsSync(lxnsWork) && fs.existsSync(lxnsScratch)) {
  fs.copyFileSync(lxnsScratch, lxnsWork);
}
const lxnsJson = JSON.parse(fs.readFileSync(lxnsWork, 'utf8'));
const lxnsList = lxnsJson.trophies || lxnsJson.data?.trophies || [];

// 3. 4-Layer whitelist-first single-song EXP(gold) / MAS(platina) / ULT(black) AJ exclusion filter
const WHITELIST_RE = /(?:以下全て|全難易度|全譜面|全曲|バージョン|制覇|クラス認定|コース|全国対戦|マッチング|キャラ|スキル|ALL\s*JUSTICE\s*CRITICAL|\bAJC\b|1,?010,?000|理論値|FULL\s*COMBO|FULL\s*CHAIN|RANK\s*S|MISS|ATTACK|1クレジット|回プレイ|スコア|コンボ|SPEED|SONIC|ミラー|1人|[2-4]人)/i;

function isExcludedSingleChartAj(entry) {
  const name = normalizeJa(entry.name || '');
  const desc = normalizeJa(entry.cond_ja || '');
  const rarity = String(entry.rarity || '').toLowerCase();
  const req = Array.isArray(entry.required) ? entry.required : [];

  // Layer 1: Placeholder/generic template rows from wikiwiki guides
  if (
    /^ALL\s*JUSTICE\s*\((?:EXPERT|MASTER|ULTIMA)\)$/i.test(name) ||
    /各(?:EXPERT|MASTER|ULTIMA)[/・]/.test(desc) ||
    /\((?:楽曲名|任意の楽曲|バージョン名|キャラクター名|マップ名)\)/.test(name + ' ' + desc)
  ) {
    return true;
  }

  // Extract condition suffix after song-title prefix so song titles like "bubble attack" / "The Pursuit of Speed" never falsely trigger WHITELIST_RE
  const diffSplit = desc.match(/\/(BASIC|ADVANCED|EXPERT|MASTER|ULTIMA|WORLD'S\s*END)\b/i);
  const condOnly = diffSplit ? desc.slice(diffSplit.index) : desc;

  // Layer 2: Strong whitelist protection (multi-song, all-diff, special play, AJC, FC, matching, etc.)
  const reqSongCount = req.reduce((acc, r) => acc + (Array.isArray(r.songs) ? r.songs.length : 0), 0);
  if (reqSongCount >= 2 || (entry.sids && entry.sids.length >= 2)) return false;
  if (WHITELIST_RE.test(condOnly)) return false;

  // Layer 3a: Exact LXNS structured check (single song + single diff EXP/MAS/ULT + AJ + matching rarity)
  if (
    req.length === 1 &&
    Array.isArray(req[0].songs) && req[0].songs.length === 1 &&
    Array.isArray(req[0].difficulties) && req[0].difficulties.length === 1 &&
    req[0].full_combo === 'alljustice' &&
    !req[0].full_chain
  ) {
    const diff = req[0].difficulties[0];
    const rNorm = rarity === 'platinum' ? 'platina' : rarity === 'black' ? 'ultima' : rarity;
    const songTitle = req[0].songs[0]?.title || '';
    const sameName = !songTitle || normKey(name) === normKey(songTitle) || (normKey(songTitle).length > 14 && normKey(songTitle).startsWith(normKey(name).slice(0, 14)));
    if (sameName && ((diff === 2 && rNorm === 'gold') || (diff === 3 && rNorm === 'platina') || (diff === 4 && rNorm === 'ultima'))) {
      return true;
    }
  }

  // Layer 3b: Text-based check for single-song EXP/MAS/ULT AJ with gold/platina/black rarity
  const m = desc.match(/\/(EXPERT|MASTER|ULTIMA)\/ALL\s*JUSTICE達成?$/i);
  if (m) {
    const diff = m[1].toUpperCase();
    const expected = { EXPERT: 'gold', MASTER: 'platina', ULTIMA: 'ultima' }[diff];
    const rNorm = rarity === 'platinum' ? 'platina' : rarity === 'black' ? 'ultima' : rarity;
    const prefix = desc.slice(0, m.index);
    const sameName = normKey(name) === normKey(prefix) || (normKey(prefix).length > 14 && normKey(prefix).startsWith(normKey(name).slice(0, 14)));
    if (rNorm === expected && sameName) return true;
  }

  return false;
}

// 4. Parse all 5 wikiwiki trophy HTML files (persist copies to .work)
const wikiWorkDir = path.join(workDir, 'wiki_trophies158');
fs.mkdirSync(wikiWorkDir, { recursive: true });
const wikiScratchDir = path.join(scratch, 'wiki_trophies');

const BG_TO_RARITY = {
  '#d3d3d3': 'normal', 'lightgray': 'normal', 'lightgrey': 'normal', '#e0e0e0': 'normal', '#ffffff': 'normal', 'white': 'normal',
  '#f5deb3': 'copper', '#deb887': 'copper', '#cd7f32': 'copper', '#d2691e': 'copper',
  '#f0f8ff': 'silver', '#dcdcdc': 'silver', '#c0c0c0': 'silver', 'silver': 'silver',
  '#ffd700': 'gold', '#ffe600': 'gold', '#ffcc00': 'gold', 'gold': 'gold',
  '#7fffd4': 'platina', '#b0e0e6': 'platina', '#afeeee': 'platina', '#98fb98': 'platina', '#e0ffff': 'platina',
  '#ff9bb7': 'rainbow', '#ffb6c1': 'rainbow', '#ff69b4': 'rainbow', '#dda0dd': 'rainbow',
  '#333333': 'ultima', '#000000': 'ultima', '#222222': 'ultima', '#444444': 'ultima', 'black': 'ultima',
  'azure': 'image'
};

const cleanHtmlCell = html => String(html || '')
  .replace(/<a[^>]*class="[^"]*note_super[^"]*"[^>]*>[\s\S]*?<\/a>/gi, '')
  .replace(/<del[^>]*>([\s\S]*?)<\/del>/gi, (_, inner) => '（旧:' + inner.replace(/<[^>]+>/g, '').trim() + '）')
  .replace(/<br\s*\/?>/gi, ' / ')
  .replace(/<[^>]+>/g, '')
  .replace(/&nbsp;/g, ' ')
  .replace(/&amp;/g, '&')
  .replace(/&lt;/g, '<')
  .replace(/&gt;/g, '>')
  .replace(/&quot;/g, '"')
  .replace(/&#39;|&apos;/g, "'")
  .replace(/\s+/g, ' ')
  .trim();

function parseWikiTrophyHtml(slug, pageLabel, html) {
  const bodyM = html.match(/<div id="body"[^>]*>([\s\S]*?)(?:<div id="attach"|<div class="toolbox-container|<hr class="note_hr")/i);
  const body = bodyM ? bodyM[1] : html;
  const tokens = [...body.matchAll(/(<h[234][^>]*>[\s\S]*?<\/h[234]>)|(<table[^>]*>[\s\S]*?<\/table>)/gi)];
  let curH2 = '', curH3 = '';
  const items = [];
  for (const tok of tokens) {
    if (tok[1]) {
      const hTxt = cleanHtmlCell(tok[1]).replace(/\s*†\s*$/, '').trim();
      if (/^<h2/i.test(tok[1])) { curH2 = hTxt; curH3 = ''; }
      else curH3 = hTxt;
      continue;
    }
    const trs = [...tok[2].matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)];
    if (trs.length < 2) continue;
    const headCells = [...trs[0][1].matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/gi)].map(c => cleanHtmlCell(c[1]));
    const nameCol = headCells.findIndex(c => /^(?:称号|称号名)$/.test(c));
    const condCol = headCells.findIndex(c => /条件|獲得|備考|内容/.test(c));
    if (nameCol === -1 || condCol === -1) continue;
    if (headCells.some(c => /特殊称号|背景/.test(c))) continue;
    const pending = [];
    for (let r = 1; r < trs.length; r++) {
      const rawCells = [...trs[r][1].matchAll(/<t[hd]([^>]*)>([\s\S]*?)<\/t[hd]>/gi)];
      const row = [];
      let ci = 0;
      for (let col = 0; col < Math.max(headCells.length, rawCells.length + pending.length); col++) {
        if (pending[col] && pending[col].remain > 0) {
          row[col] = { text: pending[col].text, bg: pending[col].bg };
          pending[col].remain--;
          continue;
        }
        const cell = rawCells[ci++];
        if (!cell) break;
        const attrs = cell[1];
        const rs = Number((attrs.match(/rowspan="?(\d+)"?/i) || [])[1] || 1);
        const cs = Number((attrs.match(/colspan="?(\d+)"?/i) || [])[1] || 1);
        const bg = (attrs.match(/background-color:\s*([^;"'\s]+)/i) || [])[1]?.toLowerCase() || '';
        const text = cleanHtmlCell(cell[2]);
        for (let k = 0; k < cs; k++) {
          row[col + k] = { text, bg };
          if (rs > 1) pending[col + k] = { remain: rs - 1, text, bg };
        }
        col += cs - 1;
      }
      const name = stripWikiFootnote(row[nameCol]?.text || '');
      const cond = row[condCol]?.text || '';
      const bg = row[nameCol]?.bg || '';
      if (!name || name === '称号' || name === '(変更前)' || cond === '(変更後)' || name === cond || /^ALL\s*JUSTICE\s*\(/i.test(name)) continue;
      if (/^(?:（PLUSまでの通常配信曲名）|（配信停止楽曲名）|\(※称号名不明\)|インビテーション※)/.test(name)) continue;
      if (bg === 'azure' && /^(?:オンゲキ|maimai|KoP|フェニックスドレス)$/.test(name)) continue;
      const rawRarity = BG_TO_RARITY[bg] || 'normal';
      const rarity = rawRarity === 'copper' ? 'normal' : rawRarity;
      const isDisc = slug.startsWith('disc_') || /現在.*不可|新規.*不可|配信停止/.test(curH2 + ' ' + cond);
      items.push({
        name,
        cond_ja: cond,
        rarity,
        source_page: pageLabel,
        section: curH2,
        subsection: curH3,
        status: isDisc ? 'discontinued' : 'active'
      });
    }
  }
  return items;
}

const WIKI_FILES = [
  ['play', '楽曲プレイ称号一覧'],
  ['match', 'マッチング称号一覧'],
  ['progress', '進行度・他ゲーム連動称号一覧'],
  ['disc_play', '新規取得不可称号一覧(楽曲プレイ)'],
  ['disc_other', '新規取得不可称号一覧(その他)']
];

const wikiEntries = [];
for (const [slug, label] of WIKI_FILES) {
  const wp = path.join(wikiWorkDir, `${slug}.html`);
  const sp = path.join(wikiScratchDir, `${slug}.html`);
  if (!fs.existsSync(wp) && fs.existsSync(sp)) fs.copyFileSync(sp, wp);
  if (fs.existsSync(wp)) {
    const html = fs.readFileSync(wp, 'utf8');
    wikiEntries.push(...parseWikiTrophyHtml(slug, label, html));
  }
}
console.log('Parsed wikiwiki trophies total:', wikiEntries.length);

// Helper to match song IDs in a wikiwiki condition text
function matchSongIdsFromText(condJa) {
  const clean = normalizeJa(condJa).replace(/^\[[^\]]+\]\s*/, '');
  const segs = clean.split('/').map(s => s.trim()).filter(Boolean);
  const found = [];
  const seen = new Set();
  for (const seg of segs) {
    const hit = songByNormTitle.get(titleKey(seg.replace(/^\[[^\]]+\]\s*/, '')));
    if (hit && !seen.has(Number(hit.id))) {
      seen.add(Number(hit.id));
      found.push({ id: Number(hit.id), title: hit.title });
    }
  }
  return found;
}

// 5. Merge LXNS (authoritative official IDs + exact required songs) + wikiwiki (richer JP/discontinued/matching/progress conditions)
const mergedByKey = new Map();
let excludedLxns = 0, excludedWiki = 0;

for (const t of lxnsList) {
  const sids = [];
  const sn = [];
  const seenSid = new Set();
  for (const r of (t.required || [])) {
    for (const s of (r.songs || [])) {
      const id = Number(s.id);
      if (Number.isInteger(id) && !seenSid.has(id)) {
        seenSid.add(id);
        sids.push(id);
        sn.push(s.title || allSongs.get(id)?.title || '');
      }
    }
  }
  const rarity = String(t.color || 'normal').toLowerCase() === 'platinum' ? 'platina' : String(t.color || 'normal').toLowerCase();
  const entry = {
    id: Number(t.id),
    name: String(t.name || '').trim(),
    rarity,
    cond_ja: String(t.description || '').trim(),
    required: t.required || [],
    sids,
    sn: sn.filter(Boolean),
    status: 'active',
    source_page: 'lxns'
  };
  if (!entry.name || isExcludedSingleChartAj(entry)) {
    excludedLxns++;
    continue;
  }
  const dedupKey = normKey(entry.name) + '|' + entry.rarity;
  const altKey = normKey(entry.name);
  mergedByKey.set(dedupKey, entry);
  if (!mergedByKey.has('__name__' + altKey)) mergedByKey.set('__name__' + altKey, dedupKey);
}

for (const w of wikiEntries) {
  const songs = matchSongIdsFromText(w.cond_ja);
  const entry = {
    id: null,
    name: w.name,
    rarity: w.rarity === 'platinum' ? 'platina' : w.rarity,
    cond_ja: w.cond_ja,
    required: [],
    sids: songs.map(x => x.id),
    sn: songs.map(x => x.title),
    status: w.status,
    source_page: w.source_page,
    section: w.section
  };
  if (!entry.name || isExcludedSingleChartAj(entry)) {
    excludedWiki++;
    continue;
  }
  const dedupKey = normKey(entry.name) + '|' + entry.rarity;
  const nameAliasKey = mergedByKey.get('__name__' + normKey(entry.name));
  const existing = mergedByKey.get(dedupKey) || (nameAliasKey ? mergedByKey.get(nameAliasKey) : null);
  if (existing) {
    // Enrich existing LXNS entry with wikiwiki status/section/richer condition if needed
    if (entry.status === 'discontinued') existing.status = 'discontinued';
    if (!existing.section && entry.section) existing.section = entry.section;
    if (entry.source_page && existing.source_page === 'lxns') existing.source_page = entry.source_page;
    const genericCond = !existing.cond_ja || existing.cond_ja.length < 4 || existing.cond_ja === '-'
      || existing.cond_ja === 'CHUNITHMから引き継ぎ' || existing.cond_ja === 'マップ制覇！譜面ボーイズのタワゴトです'
      || (/の試練を超えし者$/.test(existing.name) && !/MASTER|RANK|達成/.test(existing.cond_ja));
    if (genericCond && entry.cond_ja) {
      if (/の試練を超えし者$/.test(existing.name) && existing.cond_ja && !existing.note) {
        existing.note = '游戏内说明：「' + existing.cond_ja + '」';
      }
      existing.cond_ja = entry.cond_ja;
    }
    if (!existing.sids.length && entry.sids.length) {
      existing.sids = entry.sids;
      existing.sn = entry.sn;
    }
  } else {
    mergedByKey.set(dedupKey, entry);
    mergedByKey.set('__name__' + normKey(entry.name), dedupKey);
  }
}

// 6. Finalize, classify & translate all kept trophies!
const finalItems = [];
const characterRewards = {150: new Set(), 200: new Set()};
const catCounts = {};
const rarityCounts = {};

// Align official IDs & rarities against src/trophy-catalog109.json (authoritative SEGA / LXNS catalog)
const cat109List = JSON.parse(fs.readFileSync(path.join(root, 'src/trophy-catalog109.json'), 'utf8'));
const cat109ById = new Map(cat109List.map(x => [Number(x.id), x]));
const cat109ByNorm = new Map();
for (const c of cat109List) {
  const k = normKey(c.name);
  if (!cat109ByNorm.has(k)) cat109ByNorm.set(k, []);
  cat109ByNorm.get(k).push(c);
}

for (const [k, e] of mergedByKey.entries()) {
  if (k.startsWith('__name__') || !e || typeof e !== 'object') continue;
  const namedRank = e.cond_ja.match(/^キャラクター『(.+)』\/キャラクターランク (150|200)\/プレイ$/);
  if (namedRank && namedRank[1] === e.name && e.rarity === ({150:'platina',200:'rainbow'})[namedRank[2]]) {
    characterRewards[namedRank[2]].add(e.name);
    continue;
  }
  const catHit = e.id != null ? cat109ById.get(Number(e.id)) : (() => {
    const cands = (cat109ByNorm.get(normKey(e.name)) || []).filter(c => !c.group);
    if (cands.length === 1) return cands[0];
    return cands.find(c => c.color === e.rarity) || null;
  })();
  if (catHit) {
    e.id = Number(catHit.id);
    e.name = catHit.name;
    e.rarity = String(catHit.color || e.rarity).toLowerCase() === 'platinum' ? 'platina' : String(catHit.color || e.rarity).toLowerCase();
  }
  // Keep dedicated special rarity only for entries without an official cat109 rarity (Phoenix Dress, Dev Staff, International KOP).
  const special = !catHit && (
    /ゲキチュウマイ開発スタッフ/.test(e.name)
    || /^KOP\d+th\s+International\s+ver\./i.test(e.name)
  );
  if (special) e.rarity = 'special';
  if (e.rarity === 'copper') e.rarity = 'normal';
  const phoenixDress = e.name === '(イロドリミドリキャラクター名)' && e.cond_ja.includes('クエストRANK進捗');
  if (phoenixDress) {
    e.name = 'フェニックスドレス（彩绿角色系列）';
    e.rarity = 'special';
  }
  const cat = classifyTrophyCategory({
    title_ja: e.name,
    cond_ja: e.cond_ja,
    source_page: e.source_page,
    rarity: e.rarity,
    status: e.status,
    matched_song_ids: e.sids
  });
  let condZh = translateTrophyConditionJaToZh(e.cond_ja, allSongs, { knownSongs: e.sn });
  if (phoenixDress) condZh = '育成指定彩绿角色。任务进度达到 50%、75% 可分别获得单心金框、双心白金框。继续育成可获得三心虹框。爱心出现在角色名两侧。';
  else if (e.cond_ja === 'オンゲキで同名称号を入手') condZh = '在《音击》获得同名称号，通过联动解锁。';
  else if (e.cond_ja === '譜面ボーイズ専用称号') condZh = '谱面制作团队专用称号。';
  // Determine CN availability: if linked songs exist and NONE are in CN, or if explicitly discontinued -> cn=false
  const hasMissingCnSong = e.sids.length > 0 && e.sids.some(sid => !cnSongIds.has(Number(sid)));
  const cnAvailable = e.status !== 'discontinued' && !hasMissingCnSong;

  catCounts[cat] = (catCounts[cat] || 0) + 1;
  rarityCounts[e.rarity] = (rarityCounts[e.rarity] || 0) + 1;

  const compact = {
    n: e.name,
    r: e.rarity,
    c: cat,
    cz: condZh,
    cj: e.cond_ja,
    st: e.status === 'discontinued' ? 'disc' : 'act'
  };
  if (e.id != null) compact.id = e.id;
  if (e.note) compact.nt = e.note;
  if (!cnAvailable) compact.cn = false;
  if (e.sids.length) {
    compact.sids = e.sids;
    compact.sn = e.sn;
  }
  finalItems.push(compact);
}

// Sort cleanly: active first, then by rarity prominence (image, rainbow, platina, gold, silver, normal), then id/name
const RARITY_ORDER = { image: 0, rainbow: 1, platina: 2, gold: 3, ultima: 4, silver: 5, copper: 6, normal: 7 };
finalItems.sort((a, b) =>
  (a.st === 'disc' ? 1 : 0) - (b.st === 'disc' ? 1 : 0) ||
  (RARITY_ORDER[a.r] ?? 9) - (RARITY_ORDER[b.r] ?? 9) ||
  (a.id ?? 999999) - (b.id ?? 999999) ||
  a.n.localeCompare(b.n, 'ja')
);

const characterRule = {
  n: '角色同名称号 · 获取条件', r: 'platina', c: 'chara', guide: true,
  cz: '适用于 CHUNITHM 历代原创、CARD MAKER、彩绿、maimai、言ノ葉 Project 和音击分类中的指定角色。装备该角色并游玩，达到 150 级可获同名白金称号，达到 200 级可获同名虹称号。不同立绘分别计算等级，变身角色使用变身前的名称。',
  nt: '普通联动角色及官方列出的例外不适用，例如 NAOKI、星河 うた、ルフ。可在白金分类搜索角色名核对本目录已确认的奖励。',
  source: 'https://info-chunithm.sega.jp/8226/',
  eligible: Object.fromEntries(Object.entries(characterRewards).map(([rank, names]) => [rank, [...names].sort()]))
};
const out = { v: 160, count: finalItems.length, characterRule, items: finalItems };
const outPath = path.join(root, 'src/trophy-guide158.json');
fs.writeFileSync(outPath, JSON.stringify(out));
console.log('Built src/trophy-guide158.json:', {
  totalKept: finalItems.length,
  excludedLxns,
  excludedWiki,
  bytes: fs.statSync(outPath).size,
  catCounts,
  rarityCounts
});
console.log('Sample translated trophies:');
for (const s of finalItems.filter(x => x.c === 'song_play' || x.c === 'match_team' || x.c === 'mastery').slice(0, 8)) {
  console.log(`  [${s.r}/${s.c}] ${s.n}\n    ZH: ${s.cz}\n    JA: ${s.cj}`);
}
