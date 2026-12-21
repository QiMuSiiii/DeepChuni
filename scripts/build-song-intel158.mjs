import fs from 'node:fs';
import path from 'node:path';
import { extractSongIntelTags } from './rules/songIntelRules.mjs';

import { intelSongs, intelSources, sourcedParagraphs, titleKey } from './rules/songIntelSources159.mjs';
import { relatedSongTrophies } from './rules/relatedSongTrophies160.mjs';

const root = path.resolve(import.meta.dirname, '..');
const scratch = 'C:/Users/Cheems/.gemini/antigravity/brain/5a08d48e-911b-4f08-8e24-89ab9271cb80/scratch';
const workDir = path.join(root, '.work');
fs.mkdirSync(workDir, { recursive: true });

// 1. Collect ALL unique songs across CN + ALL JP snapshots + Deleted JP
const cat24 = JSON.parse(fs.readFileSync(path.join(root, 'src/catalog-24000.json'), 'utf8'));
const versionMap = new Map(cat24.versions.map(v => [Number(v.version), v.title]));
const hist = JSON.parse(fs.readFileSync(path.join(root, 'src/history-snapshots.json'), 'utf8'));
const delJp = JSON.parse(fs.readFileSync(path.join(root, 'src/deleted-songs-jp.json'), 'utf8'));
const allSongs = intelSongs(cat24, hist, delJp);
const getSources = intelSources(workDir);
const trophies = JSON.parse(fs.readFileSync(path.join(root, 'src/trophy-guide158.json'), 'utf8'));
const getTrophies = relatedSongTrophies(trophies.items, allSongs);

// 2. Load maps.json for task song / map / character linkage
const mapsData = JSON.parse(fs.readFileSync(path.join(root, 'src/maps.json'), 'utf8'));
const mapInfoBySongId = new Map();
const mapInfoByNormTitle = new Map();

for (const m of (mapsData.maps || [])) {
  for (const a of (m.areas || [])) {
    if (!a.taskSong) continue;
    const rec = { map: m.name || '', area: a.name || '', chara: a.character?.name || '' };
    const sid = Number(a.taskSong.id);
    if (Number.isInteger(sid) && sid > 0 && !mapInfoBySongId.has(sid)) mapInfoBySongId.set(sid, rec);
    const nk = titleKey(a.taskSong.title || a.taskSong.name || '');
    if (nk && !mapInfoByNormTitle.has(nk)) mapInfoByNormTitle.set(nk, rec);
  }
}

// 3. Load wikiwiki cache & Web Gemini polished Chinese translations cache
const wikiCachePath = path.join(workDir, 'wikiwiki-intel-cache158.json');
const wikiCache = fs.existsSync(wikiCachePath) ? JSON.parse(fs.readFileSync(wikiCachePath, 'utf8')) : {};
const polishPath = path.join(workDir, 'wikiwiki-zh-polish158.json');
const polishMap = fs.existsSync(polishPath) ? JSON.parse(fs.readFileSync(polishPath, 'utf8')) : {};

// 4. Load RemyWiki full CHUNITHM song dump (1,996 songs!)
const remyWork = path.join(workDir, 'remywiki_songs158.json');
const remyScratch = path.join(scratch, 'remywiki_songs.json');
if (!fs.existsSync(remyWork) && fs.existsSync(remyScratch)) {
  fs.copyFileSync(remyScratch, remyWork);
}
const remyRaw = fs.existsSync(remyWork) ? JSON.parse(fs.readFileSync(remyWork, 'utf8')) : {};
const remyByNorm = new Map();
for (const [title, text] of Object.entries(remyRaw)) {
  const add = k => {
    if (!k) return;
    if (!remyByNorm.has(k)) remyByNorm.set(k, { title, text });
    else if (remyByNorm.get(k)?.title !== title) remyByNorm.set(k, null);
  };
  add(titleKey(title));
  const disp = (text.match(/\{\{DISPLAYTITLE:([^}]+)\}\}/) || [])[1];
  if (disp) add(titleKey(disp));
  const jpTitle = (text.match(/^(?:Japanese )?Title:[ \t]*([^\n<]+)/im) || [])[1];
  if (jpTitle) add(titleKey(jpTitle.trim()));
}

function cleanWikiMarkup(s) {
  return String(s || '')
    .replace(/<ref[^>]*>[\s\S]*?<\/ref>/gi, '')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/\{\{[^}]+\}\}/g, '')
    .replace(/\[\[(?:[^|\]]*\|)?([^\]]+)\]\]/g, '$1')
    .replace(/'''?/g, '')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

const MONTH_MAP = {
  January: '1', February: '2', March: '3', April: '4', May: '5', June: '6',
  July: '7', August: '8', September: '9', October: '10', November: '11', December: '12'
};

function translateRemyLineEnToZh(enLine) {
  let s = enLine.trim();
  // Clean common RemyWiki patterns into crisp natural Chinese
  s = s.replace(/([A-Z][a-z]+)\s+(\d{1,2})(?:st|nd|rd|th)?,\s*(\d{4})/g, (_, mon, d, y) => {
    const mm = MONTH_MAP[mon];
    return mm ? `${y}/${mm}/${d}` : `${y}-${mon}-${d}`;
  });
  const rules = [
    [/^(.+?)\s+was added to CHUNITHM\s*([^.]+?)\s+on\s+(\d{4}\/\d{1,2}\/\d{1,2})\.?$/i, '于 $3 追加收录至 CHUNITHM $2。'],
    [/^(.+?)\s+was added to CHUNITHM\s*([^.]+?)\s+at launch\.?$/i, '作为 CHUNITHM $2 首发曲目收录。'],
    [/^(.+?)\s+was added to (maimai[^.]*|ONGEKI[^.]*|WACCA[^.]*|Arcaea[^.]*|SOUND VOLTEX[^.]*)\s+on\s+(\d{4}\/\d{1,2}\/\d{1,2})\.?$/i, '于 $3 移植/收录至 $2。'],
    [/^(.+?)\s+was added to (maimai[^.]*|ONGEKI[^.]*)\s+at launch\.?$/i, '作为 $2 首发曲目收录。'],
    [/^(.+?)\s+originates from\s+(.+?)\.?$/i, '原曲出自 $2。'],
    [/^(.+?)\s+is the (?:opening|ending|main)?\s*theme (?:song )?of\s+(.+?)\.?$/i, '为 $2 的主题曲。'],
    [/^(.+?)\s+is a remix of\s+(.+?)\.?$/i, '为 $2 的混音改编曲（Remix）。'],
    [/^(.+?)\s+is an? (?:arrangement|arrange) of\s+(.+?)\.?$/i, '为 $2 的改编曲（Arrange）。'],
    [/^(.+?)\s+is a cover of\s+(.+?)\.?$/i, '为 $2 的翻唱曲（Cover）。'],
    [/^(.+?)\s+was originally\s+(.+?)\.?$/i, '最初为 $2。'],
    [/^(.+?)\s+was removed from CHUNITHM\s*([^.]*?)\s+on\s+(\d{4}\/\d{1,2}\/\d{1,2})\.?$/i, '于 $3 自 CHUNITHM $2 删除。'],
    [/^(.+?)\s+received an? ULTIMA chart on\s+(\d{4}\/\d{1,2}\/\d{1,2})\.?$/i, '于 $2 追加 ULTIMA 谱面。'],
    [/^(.+?)\s+is unlockable in CHUNITHM\s*([^.]*?)\s+(?:via|through|as part of)\s+(.+?)\.?$/i, '在 CHUNITHM $2 中可通过 $3 解禁。'],
    [/^(.+?)\s+stands for\s+(.+?)\.?$/i, '曲名缩写意为 $2。'],
    [/^Its BMS genre is\s+(.+?)\.?$/i, '其 BMS 曲风分类为 $1。'],
    [/^In (?:the )?(?:Asian )?English versions? of ([^,]+),\s*.+?title(?: and artist)? (?:is|are) changed to\s+(.+?)\.?$/i, '在 $1 国际版中曲名/曲师记作 $2。'],
  ];
  for (const [re, rep] of rules) {
    if (re.test(s)) return s.replace(re, rep);
  }
  return null;
}

function parseRemySong(remyObj) {
  if (!remyObj?.text) return null;
  const txt = remyObj.text;
  const field = (label) => {
    const m = txt.match(new RegExp(`^${label}:[ \\t]*([^\\n<]+)`, 'im'));
    return m ? cleanWikiMarkup(m[1]) : '';
  };
  const composer = field('Composition/Arrangement') || field('Composition');
  const lyrics = field('Lyrics');
  const movie = field('Movie') || field('Illustration') || field('Jacket Design');
  const length = field('Length');
  const firstApp = field('First Music Game Appearance');
  // Other Music Game Appearances bullet list
  const otherM = txt.match(/Other Music Game Appearances:\s*\n((?:\*[^\n]+\n?)+)/i);
  const otherGames = otherM
    ? otherM[1].split('\n').map(l => cleanWikiMarkup(l.replace(/^\*+\s*/, ''))).filter(Boolean).slice(0, 6)
    : [];
  // Trivia bullet list
  const triviaM = txt.match(/==\s*Trivia\s*==\s*\n([\s\S]*?)(?:\n==|$)/i);
  const triviaLines = triviaM
    ? triviaM[1]
        .split('\n')
        .filter(l => /^\*/.test(l.trim()))
        .map(l => cleanWikiMarkup(l.replace(/^\*+\s*/, '')))
        .filter(l => l.length >= 10 && !/jacket|chart|difficulty|constant/i.test(l.slice(0, 20)))
        .slice(0, 5)
    : [];
  return {
    url: 'https://silentblue.remywiki.com/' + encodeURIComponent(remyObj.title.replace(/ /g, '_')),
    composer, lyrics, movie, length, firstApp, otherGames, triviaLines
  };
}

const VERSION_LABELS = {
  10000: 'CHUNITHM (初代)', 10500: 'CHUNITHM PLUS', 11000: 'CHUNITHM AIR', 11500: 'CHUNITHM AIR PLUS',
  12000: 'CHUNITHM STAR', 12500: 'CHUNITHM STAR PLUS', 13000: 'CHUNITHM AMAZON', 13500: 'CHUNITHM AMAZON PLUS',
  14000: 'CHUNITHM CRYSTAL', 14500: 'CHUNITHM CRYSTAL PLUS', 15000: 'CHUNITHM PARADISE', 15500: 'CHUNITHM PARADISE LOST',
  20000: 'CHUNITHM NEW!!', 20500: 'CHUNITHM NEW PLUS!!', 21000: 'CHUNITHM SUN', 21500: 'CHUNITHM SUN PLUS',
  22000: 'CHUNITHM LUMINOUS', 22500: 'CHUNITHM LUMINOUS PLUS', 23000: 'CHUNITHM VERSE',
  24000: 'CHUNITHM X-VERSE', 24500: 'CHUNITHM X-VERSE-X', 25000: 'CHUNITHM MATE', 25500: 'CHUNITHM MATE PLUS'
};

// 5. Build unified sharded Song Intel (1 index + 20 chunks by id % 20)
const chunks = {};
for (let i = 0; i < 20; i++) chunks[String(i)] = {};
const indexItems = [];
const coverage = { direct: 0, archivedWiki: 0, baobao: 0, remy: 0, catalog: 0 };
const normalTitleKeys = new Set();
for (const [id, song] of allSongs.entries()) {
  if (id < 8000) normalTitleKeys.add(titleKey(song.title));
}
for (const [id, song] of [...allSongs.entries()].sort((a, b) => a[0] - b[0])) {
  const source = getSources(song, wikiCache[id]);
  const paragraphs = sourcedParagraphs(song, source, polishMap[id]);
  const wiki = source.local;
  const wikiText = wiki?.lines?.join('\n') || source.row?.wiki_comment || '';
  const remyObj = Object.hasOwn(remyRaw, song.title) ? {title:song.title,text:remyRaw[song.title]} : remyByNorm.get(titleKey(song.title));
  const remy = parseRemySong(remyObj);
  const mapRec = mapInfoBySongId.get(id) || mapInfoByNormTitle.get(titleKey(song.title)) || null;
  const verLabel = VERSION_LABELS[Number(song.version)] || versionMap.get(Number(song.version)) || '';

  const sources = [];
  const urls = {};
  const meta = {};
  let zhLines = [];
  let jaLines = [];
  let origLines = [];

  // Prefer real JP debut date over CN port date across all song intel records
  const jpDateVal = song.jp_release_date || (!song.inCn ? song.release_date : '');
  const wikiDateM = wikiText.match(/^[・• \t]*(\d{4}\/\d{1,2}\/\d{1,2})\s*追加(?!\s*(?:ULTIMA|WORLD))/im);
  if (jpDateVal) { meta.added = jpDateVal; meta.region = '日服'; }
  else if (wikiDateM) { meta.added = wikiDateM[1]; meta.region = '日服'; }
  else if (song.release_date) { meta.added = song.release_date; meta.region = song.inCn ? '国服' : '曲库'; }
  const unlock = wiki?.unlock || source.row?.wiki_info?.['解禁方法'];
  if (unlock) meta.unlock = unlock;
  const character = wiki?.chara || source.row?.wiki_info?.['対応キャラ'] || source.row?.wiki_comment?.match(/^対応キャラ[：:\s]+([^\n]+)/m)?.[1];
  if (character) meta.chara = character;
  else if (mapRec?.chara) meta.chara = mapRec.chara;
  if (mapRec?.map) meta.map = mapRec.map + (mapRec.area ? ' · ' + mapRec.area : '');

  if (paragraphs.evidence && source.wiki) {
    if (source.wiki) { sources.push('w'); urls.w = source.wiki; }
    coverage[source.local ? 'direct' : 'archivedWiki']++;
    zhLines = paragraphs.zh;
    jaLines = paragraphs.ja;
    if (remy) {
      const fields = [['音游收录记录', remy.firstApp], ['作曲／编曲', remy.composer], ['作词', remy.lyrics], ['游戏版时长', remy.length]];
      const credits = fields.filter(([,value]) => value && !/^(?:-|none\.?|n\/a|unknown)$/i.test(value));
      if (credits.length) {
        zhLines.push(credits.map(([key,value]) => key + '：' + value).join(' · '));
        sources.push('r');
        urls.r = remy.url;
      }
    }
  } else if (remy) {
    coverage.remy++;
    sources.push('r');
    urls.r = remy.url;
    // Build structured Chinese summary from RemyWiki + official catalog/map metadata
    const summaryParts = [];
    if (remy.firstApp) {
      summaryParts.push(`首次登场于 ${remy.firstApp}${verLabel ? `（CHUNITHM 收录版本：${verLabel}）` : ''}。`);
    } else if (verLabel) {
      summaryParts.push(`收录于 ${verLabel}${song.release_date ? `（${song.release_date}）` : ''}。`);
    }
    if (mapRec?.map) {
      summaryParts.push(`曾作为地图「${mapRec.map}」${mapRec.area ? `（${mapRec.area}）` : ''}的课题曲${mapRec.chara ? `，对应角色：${mapRec.chara}` : ''}。`);
    }
    if (remy.otherGames.length) {
      summaryParts.push(`其他收录/联动音游：${remy.otherGames.join('、')}。`);
    }
    const credits = [
      remy.composer ? `作曲/编曲：${remy.composer}` : '',
      remy.lyrics ? `作词：${remy.lyrics}` : '',
      remy.movie ? `曲绘/PV：${remy.movie}` : '',
      remy.length ? `时长：${remy.length}` : ''
    ].filter(Boolean);
    if (credits.length) summaryParts.push(credits.join(' · ') + '。');

    // Translate matching RemyWiki trivia sentences to Chinese
    const translatedTrivias = [];
    for (const tl of remy.triviaLines) {
      const tr = translateRemyLineEnToZh(tl);
      if (tr && !translatedTrivias.includes(tr)) translatedTrivias.push(tr);
    }
    zhLines = [...summaryParts, ...translatedTrivias.slice(0, 3)];

    // Build concise original reference quotes (RemyWiki trivia + structured original facts)
    if (remy.triviaLines.length) {
      origLines = remy.triviaLines.slice(0, 3);
    } else {
      const fallbackOrig = [];
      if (remy.firstApp) fallbackOrig.push(`First Music Game Appearance: ${remy.firstApp}`);
      if (remy.otherGames.length) fallbackOrig.push(`Other Music Game Appearances: ${remy.otherGames.join(', ')}`);
      if (remy.composer) fallbackOrig.push(`Composition/Arrangement: ${remy.composer}`);
      origLines = fallbackOrig;
    }
  } else {
    coverage.catalog++;
    sources.push('m');
    const parts = [];
    if (verLabel) parts.push(`收录于 ${verLabel}${song.release_date ? `（${song.release_date}）` : ''}，风格分类为 ${song.genre || 'CHUNITHM'}。`);
    if (mapRec?.map) parts.push(`地图课题曲：${mapRec.map}${mapRec.chara ? `（对应角色：${mapRec.chara}）` : ''}。`);
    if (song.deleted) parts.push('该曲目目前已在日服街机删除（削除曲）。');
    zhLines = parts.length ? parts : [`${song.title}（${song.artist || '未知曲师'}）收录于 CHUNITHM 曲库。`];
    origLines = [`${song.title} / ${song.artist || ''} (${verLabel || 'CHUNITHM'})`];
  }

  // Extract 6 facet tags from ALL available text
  const tagSourceText = [wikiText, ...origLines, ...zhLines, meta.unlock || '', meta.map || '', song.deleted ? '削除' : ''].join('\n');
  const tags = extractSongIntelTags(tagSourceText, meta.unlock || '');

  const bucket = String(id % 20);
  const chunkRecord = {
    s: sources,
    u: urls,
    ...(Object.keys(meta).length ? { meta } : {}),
    zh: zhLines,
    trophies: getTrophies(song, source.row),
    ...(jaLines.length ? { ja: jaLines } : { orig: origLines })
  };
  chunks[bucket][String(id)] = chunkRecord;

  const preview = (zhLines[0] || '').slice(0, 68);
  const searchBlob = [...zhLines, ...jaLines, ...origLines, meta.map || '', meta.chara || '', meta.unlock || '']
    .join(' ')
    .replace(/\s+/g, ' ')
    .slice(0, 220);

  // Skip WORLD'S END duplicate song IDs (>= 8000) in indexItems when the normal song already exists
  // (their chunk entry is STILL preserved above so opening a WE chart in #detailDialog loads its intel!)
  if (id >= 8000 && normalTitleKeys.has(titleKey(song.title))) continue;

  indexItems.push({
    id,
    b: Number(bucket),
    ti: song.title || '',
    ar: song.artist || '',
    g: song.genre || '',
    d: song.jp_release_date || song.release_date || '',
    s: sources,
    t: tags,
    l: (jaLines.join('').length || origLines.join('').length) + zhLines.join('').length,
    p: preview,
    q: searchBlob
  });
}

const bundle = {
  index: { v: 160, count: indexItems.length, items: indexItems },
  chunks
};

const outPath = path.join(root, 'src/song-intel158.json');
fs.writeFileSync(outPath, JSON.stringify(bundle));
console.log('Song intel:', { indexed: indexItems.length, songs: allSongs.size, coverage });
