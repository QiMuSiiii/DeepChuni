import fs from 'node:fs/promises';
import path from 'node:path';
import { gzipSync } from 'node:zlib';

const repoRoot = path.resolve(import.meta.dirname, '..');
const defaultScratch = 'C:/Users/Cheems/.gemini/antigravity/brain/5a08d48e-911b-4f08-8e24-89ab9271cb80/scratch';
const copelDocs = process.env.COPEL_DOCS || path.join(defaultScratch, 'copel-stories/docs');
const segaCharaPath = process.env.SEGA_CHARA || path.join(defaultScratch, 'sega_chara.json');

const segaList = JSON.parse(await fs.readFile(segaCharaPath, 'utf8'));
const avatarCatalog = JSON.parse(await fs.readFile(path.join(repoRoot, 'src/avatar-catalog.json'), 'utf8'));
const mapsData = JSON.parse(await fs.readFile(path.join(repoRoot, 'src/maps.json'), 'utf8'));

function normJp(s) {
  return String(s || '')
    .normalize('NFKC')
    .replace(/（[^）]*）|\([^)]*\)/g, '')
    .replace(/[\s・•･‧／/【】「」『』〜~☆★♡♥!！?？:：=＝\-_—―'"“”‘’<>《》〚〛]/g, '')
    .toLowerCase();
}

function cleanInlineHtml(text) {
  let s = String(text || '');
  s = s.replace(/<ruby>\s*([\s\S]*?)\s*(?:<rp>[\s\S]*?<\/rp>)?\s*<rt>\s*([\s\S]*?)\s*<\/rt>\s*(?:<rp>[\s\S]*?<\/rp>)?\s*<\/ruby>/gi, (_, base, rt) => {
    const b = base.replace(/<[^>]+>/g, '').trim();
    const r = rt.replace(/<[^>]+>/g, '').trim();
    return r && r !== b ? `${b}[[rt:${r}]]` : b;
  });
  s = s.replace(/<br\s*\/?>/gi, '\n');
  s = s.replace(/<del>([\s\S]*?)<\/del>/gi, '~$1~');
  s = s.replace(/<\/?(?:font|span|div|p|center|b|strong|i|em|u|sup|sub|a|img)[^>]*>/gi, '');
  s = s.replace(/!\[[^\]]*\]\([^)]*\)/g, '');
  s = s.replace(/!\[[^\]]*\]\[[^\]]*\]/g, '');
  s = s.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');
  s = s.replace(/^\s*\[[^\]]+\]:\s*\S+.*$/gm, '');
  s = s.replace(/&nbsp;/gi, ' ').replace(/&amp;/gi, '&').replace(/&quot;/gi, '"').replace(/&#0?39;/gi, "'").replace(/&lt;/gi, '<').replace(/&gt;/gi, '>');
  return s;
}

function normalizeParagraphs(rawText) {
  const cleaned = cleanInlineHtml(rawText).replace(/\r\n/g, '\n');
  const lines = cleaned.split('\n');
  const out = [];
  let blankCount = 0;
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      blankCount++;
      continue;
    }
    if (/^[-*_]{3,}$/.test(line)) {
      out.push('---');
      blankCount = 0;
      continue;
    }
    if (blankCount >= 2 && out.length && out[out.length - 1] !== '' && out[out.length - 1] !== '---') {
      out.push('');
    }
    out.push(line);
    blankCount = 0;
  }
  while (out.length && (out[0] === '' || out[0] === '---')) out.shift();
  while (out.length && (out[out.length - 1] === '' || out[out.length - 1] === '---')) out.pop();
  return out.join('\n');
}

const segaByKey = new Map();
const segaByNormName = new Map();
const segaByShortId = new Map();
for (const item of segaList) {
  const key = `${item.page}/${item.id}`;
  segaByKey.set(key, item);
  const nn = normJp(item.name);
  if (nn) {
    if (!segaByNormName.has(nn)) segaByNormName.set(nn, []);
    segaByNormName.get(nn).push({ key, item });
  }
  if (!segaByShortId.has(item.id)) segaByShortId.set(item.id, []);
  segaByShortId.get(item.id).push(key);
}

const avatarByOfficialKey = new Map();
const avatarById = new Map();
const avatarsByGameId = new Map();
for (const av of avatarCatalog.avatars) {
  avatarById.set(av.id, av);
  if (av.officialKey) avatarByOfficialKey.set(av.officialKey, av);
  if (Number.isInteger(av.gameId)) {
    if (!avatarsByGameId.has(av.gameId)) avatarsByGameId.set(av.gameId, []);
    avatarsByGameId.get(av.gameId).push(av);
  }
}

// Extract unlock map & task song info from maps.json
const mapUnlockByNormName = new Map();
for (const m of mapsData.maps || []) {
  for (const area of m.areas || []) {
    const chName = area.character?.name || area.reward?.character || '';
    const songTitle = area.task?.songName || area.taskSong?.title || area.song || '';
    if (chName) {
      const nn = normJp(chName);
      if (nn && !mapUnlockByNormName.has(nn)) {
        mapUnlockByNormName.set(nn, {
          mapName: m.name || '',
          version: m.version || '',
          song: songTitle
        });
      }
    }
  }
}

function resolveOfficialKey(rawPage, rawId) {
  const direct = `${rawPage}/${rawId}`;
  if (segaByKey.has(direct)) return direct;
  const candidates = segaByShortId.get(rawId) || [];
  return candidates[0] || direct;
}

// Parse _sidebar.md
const sidebarText = await fs.readFile(path.join(copelDocs, '_sidebar.md'), 'utf8');
const storyChapterHint = new Map();
{
  let lv0 = '', lv1 = '', lv2 = '';
  for (const raw of sidebarText.split(/\r?\n/)) {
    const m = raw.match(/^(\s*)\*\s+(.+)$/);
    if (!m) continue;
    const indent = m[1].replace(/\t/g, '  ').length;
    const text = m[2].trim();
    const linkMatch = text.match(/^\[([^\]]+)\]\(([^)]+)\)/);
    const label = cleanInlineHtml(linkMatch ? linkMatch[1] : text).replace(/【毛颜】/g, '').trim();
    const href = linkMatch ? linkMatch[2].trim() : '';
    if (indent === 0) { lv0 = label; lv1 = ''; lv2 = ''; }
    else if (indent <= 3) { lv1 = label; lv2 = ''; }
    else if (indent <= 5) { lv2 = label; }
    if (href && !href.toLowerCase().endsWith('readme.md') && href !== 'README.md') {
      let cleanHref = href.split('?')[0].replace(/^\//, '').replace(/\.html$/i, '.md');
      if (!cleanHref.toLowerCase().endsWith('.md')) cleanHref += '.md';
      const slug = cleanHref.replace(/\.md$/i, '');
      const chapter = lv2 && lv2 !== label ? `${lv1} · ${lv2}` : (lv1 && lv1 !== label ? lv1 : lv0);
      if (!storyChapterHint.has(slug.toLowerCase())) {
        storyChapterHint.set(slug.toLowerCase(), { rootLabel: lv0, chapter, sidebarTitle: label });
      }
    }
  }
}

// Parse README tables
const readmeFiles = [
  ['metaverse', 'metaverse/README.md'],
  ['metaverse', 'metaverse/Reconnect-the-Metaverse/README.md'],
  ['sibula', 'sibula/README.md'],
  ['seelisch-tact', 'seelicht/README.md'],
  ['genesis-of-destiny', 'genesis/README.md'],
  ['relation', 'relation/README.md'],
  ['gumin', 'gumin/README.md'],
  ['animalia', 'animali/README.md'],
  ['irodori-midori', 'irodorimidori/README.md'],
  ['penguin', 'penguin/README.MD']
];

const readmeMetaBySlug = new Map();
const readmeMetaByOfficialKey = new Map();

for (const [wvId, relFile] of readmeFiles) {
  let content = '';
  try { content = await fs.readFile(path.join(copelDocs, relFile), 'utf8'); } catch { continue; }
  let currentHeading = '';
  for (const rawLine of content.split(/\r?\n/)) {
    const hMatch = rawLine.match(/^#{1,4}\s+(.+)$/);
    if (hMatch) {
      currentHeading = cleanInlineHtml(hMatch[1]).trim();
      continue;
    }
    if (!rawLine.includes('|')) continue;
    const cells = rawLine.replace(/^\|/, '').replace(/\|$/, '').split('|').map(c => c.trim());
    if (cells.length < 2 || cells.every(c => /^[-:\s]+$/.test(c)) || cells[0].includes('头像') || cells[0] === '角色' || cells[0] === '纪年' || cells[0] === '用语') continue;

    const keyMatches = [...rawLine.matchAll(/storage\/chara\/([^/]+)\/thumbnail\/([^.?)"\s]+)\.(?:png|webp)/gi)];
    const officialKeys = [...new Set(keyMatches.map(m => resolveOfficialKey(m[1], m[2])))];

    const linkMatch = rawLine.match(/\[([^\]]+)\]\(([^)]+\.(?:md|html)(?:\?[^)]*)?)\)/i);
    let slug = null;
    if (linkMatch) {
      let href = linkMatch[2].split('?')[0].replace(/^\//, '').replace(/\.html$/i, '.md');
      if (!href.includes('/')) href = path.posix.join(path.posix.dirname(relFile), href);
      slug = href.replace(/\.md$/i, '');
    }

    const hasIconCol = rawLine.includes('storage/chara/') || cells[0].startsWith('![') || cells[0].startsWith('[icon]');
    const nameCell = hasIconCol ? (cells[1] || '') : (cells[0] || '');
    const jpCell = hasIconCol ? (cells[2] || '') : (cells[1] || '');
    const songCell = hasIconCol ? (cells[3] || '') : (cells[2] || '');
    const verCell = hasIconCol ? (cells[4] || '') : '';
    const noteCell = hasIconCol ? (cells[5] || '') : '';

    const nameCn = cleanInlineHtml(nameCell).replace(/\s*\n\s*/g, ' / ').replace(/【毛颜】/g, '').trim();
    const nameJp = cleanInlineHtml(jpCell).replace(/\s*\n\s*/g, ' / ').trim();
    const song = cleanInlineHtml(songCell).replace(/\s*\n\s*/g, ' / ').trim();
    const version = cleanInlineHtml(verCell).replace(/\s*\n\s*/g, ' / ').trim();
    const note = cleanInlineHtml(noteCell).replace(/\s*\n\s*/g, ' ').trim();

    if (slug) {
      const prev = readmeMetaBySlug.get(slug.toLowerCase()) || { officialKeys: [] };
      readmeMetaBySlug.set(slug.toLowerCase(), {
        worldviewId: wvId,
        chapter: currentHeading || prev.chapter || '',
        officialKeys: [...new Set([...prev.officialKeys, ...officialKeys])],
        nameCn: nameCn || prev.nameCn || '',
        nameJp: nameJp || prev.nameJp || '',
        song: song || prev.song || '',
        version: version || prev.version || '',
        note: note || prev.note || ''
      });
    }
    for (const ok of officialKeys) {
      if (!readmeMetaByOfficialKey.has(ok)) {
        readmeMetaByOfficialKey.set(ok, {
          worldviewId: wvId,
          chapter: currentHeading,
          nameCn,
          nameJp,
          song,
          version,
          note,
          storySlug: slug
        });
      } else if (slug && !readmeMetaByOfficialKey.get(ok).storySlug) {
        readmeMetaByOfficialKey.get(ok).storySlug = slug;
      }
    }
  }
}

async function walkMd(dir) {
  const out = [];
  for (const ent of await fs.readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) out.push(...await walkMd(full));
    else if (ent.name.toLowerCase().endsWith('.md')) out.push(full);
  }
  return out;
}

const dirToWorldview = {
  metaverse: 'metaverse',
  sibula: 'sibula',
  seelicht: 'seelisch-tact',
  genesis: 'genesis-of-destiny',
  relation: 'relation',
  gumin: 'gumin',
  animali: 'animalia',
  irodorimidori: 'irodori-midori',
  penguin: 'penguin',
  other: 'other'
};

function parseStoryMarkdown(raw, relPath) {
  const lines = raw.replace(/\r\n/g, '\n').split('\n');
  let titleCn = '';
  let translator = '';
  const profile = [];
  let inTable = false;
  const episodes = [];
  let curArc = '';
  let curEp = null;
  let curBuf = [];
  let curQuotes = [];
  let preEpBuf = [];

  const flushEp = () => {
    if (!curEp) return;
    const body = normalizeParagraphs(curBuf.join('\n'));
    if (body || curQuotes.length) {
      episodes.push({
        title: curArc ? `${curArc} · ${curEp}` : curEp,
        quote: curQuotes.join(' / '),
        body
      });
    }
    curEp = null;
    curBuf = [];
    curQuotes = [];
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trim = line.trim();
    if (/^\s*\[[^\]]+\]:\s*data:/i.test(trim)) continue;

    if (i < 35 && /^(?:翻译|译者|搬运)[：:]\s*(.+)$/.test(trim)) {
      translator = trim.replace(/^(?:翻译|译者|搬运)[：:]\s*/, '').trim();
      continue;
    }
    if (i < 15 && trim.includes('合作翻译')) {
      translator = cleanInlineHtml(trim);
      continue;
    }

    if (!curEp && episodes.length === 0 && (trim.includes('|') && (inTable || /角色信息|名称|年龄|对应曲|对应乐曲|初出/.test(trim)))) {
      inTable = true;
      const cells = trim.replace(/^\|/, '').replace(/\|$/, '').split('|').map(c => cleanInlineHtml(c).trim());
      if (cells.length >= 2 && !cells.every(c => /^[-:\s]*$/.test(c)) && !/^角色信息$/.test(cells[0]) && cells[0]) {
        const k = cells[0].replace(/\s+/g, '');
        const v = cells.slice(1).join(' / ').trim();
        if (k && v) profile.push([k, v]);
      }
      continue;
    }
    if (inTable && !trim.includes('|') && trim !== '') {
      inTable = false;
    }

    const h1 = trim.match(/^#\s+(.+)$/);
    if (h1) {
      const hText = cleanInlineHtml(h1[1]).trim();
      if (!titleCn) {
        titleCn = hText;
      } else {
        flushEp();
        curArc = hText;
      }
      continue;
    }

    const h23 = trim.match(/^#{2,3}\s+(.+)$/);
    if (h23) {
      flushEp();
      curEp = cleanInlineHtml(h23[1]).trim();
      continue;
    }

    if (curEp) {
      if (trim.startsWith('>') && curBuf.every(x => !x.trim())) {
        const q = cleanInlineHtml(trim.replace(/^>+\s*/, '')).trim();
        if (q) curQuotes.push(q);
      } else if (trim.startsWith('>')) {
        const q = cleanInlineHtml(trim.replace(/^>+\s*/, '')).trim();
        if (q) curBuf.push(`「${q}」`);
      } else {
        curBuf.push(line);
      }
    } else if (titleCn && trim) {
      preEpBuf.push(line);
    }
  }
  flushEp();

  if (episodes.length === 0 && preEpBuf.length > 0) {
    const body = normalizeParagraphs(preEpBuf.join('\n'));
    if (body) episodes.push({ title: titleCn || path.basename(relPath, '.md'), quote: '', body });
  } else if (preEpBuf.length > 0) {
    const intro = normalizeParagraphs(preEpBuf.join('\n'));
    if (intro && intro.length > 20) {
      episodes.unshift({ title: '序章 · 背景设定', quote: '', body: intro });
    }
  }

  return { titleCn, translator, profile, episodes };
}

const explicitSlugToOfficialKey = {
  'irodorimidori/serina1': ['irodori-midori/i1', 'irodori-midori/i15', 'irodori-midori/i37', 'irodori-midori/i40'],
  'irodorimidori/aliciana1': ['irodori-midori/i2', 'irodori-midori/i15', 'irodori-midori/i37', 'irodori-midori/i40', 'irodori-midori/i88'],
  'irodorimidori/nazuna1': ['irodori-midori/i3', 'irodori-midori/i15', 'irodori-midori/i37', 'irodori-midori/i41', 'irodori-midori/i89'],
  'irodorimidori/nagi1': ['irodori-midori/i4', 'irodori-midori/i14', 'irodori-midori/i37', 'irodori-midori/i39', 'irodori-midori/i90'],
  'irodorimidori/naru1': ['irodori-midori/i5', 'irodori-midori/i14', 'irodori-midori/i37', 'irodori-midori/i39', 'irodori-midori/i91'],
  'irodorimidori/nachi': ['irodori-midori/i6', 'irodori-midori/i16', 'irodori-midori/i37', 'irodori-midori/i92'],
  'irodorimidori/shirona': ['irodori-midori/i7', 'irodori-midori/i16', 'irodori-midori/i37', 'irodori-midori/i41', 'irodori-midori/i93'],
  'penguin/mujirushi': ['chunithm/c1', 'chunithm/ca8', 'chunithm/cso8', 'chunithm/a54', 'chunithm/p46', 'chunithm/p8'],
  'penguin/contactor': ['chunithm/cr54'],
  'penguin/unithm': ['chunithm-x-verse/v_1_42', 'chunithm-x-verse/v_1_34'],
  'penguin/10th': ['chunithm-x-verse/v_1_34', 'chunithm/c1'],
  'penguin/9th': ['chunithm/c1'],
  'genesis/god': ['chunithm/c24', 'chunithm/cs24'],
  'metaverse/revive-the-metaverse/meme': ['cardmaker/card20'],
  'genesis/merim': ['cardmaker/card20'],
  'genesis/gizegul': ['chunithm-new/others_8'],
  'relation/shizuku': ['cardmaker/card25'],
  'relation/seito': ['cardmaker/a30'],
  'relation/hayato': ['cardmaker/card22'],
  'relation/folern': ['chunithm/p12'],
  'relation/ixion': ['chunithm/ca38'],
  'seelicht/diz': ['chunithm/ca40'],
  'metaverse/reconnect-the-metaverse/serafita': ['chunithm-new/others_9'],
  'metaverse/reconnect-the-metaverse/ares': ['chunithm-luminous/l_7_1'],
  'animali/conny': ['chunithm/a32', 'cardmaker/cr31'],
  'animali/lila': ['chunithm/a31'],
  'animali/godai': ['chunithm-luminous/l_2_1'],
  'godai': ['chunithm-luminous/l_2_1'],
  'gumin/yui': ['chunithm-new/n_1b3', 'chunithm-luminous/l_5_5'],
  'metaverse/another-metaverse/ghost': ['chunithm-luminous/l_ascension_1'],
  'metaverse/cross-the-verse/ankh': ['chunithm-verse/v_4_1', 'chunithm-mate/m_11'],
  'metaverse/cross-the-verse/ankh0': ['chunithm-x-verse/v_1_21'],
  'metaverse/cross-the-verse/hyperion': ['chunithm-x-verse/v_1_41'],
  'metaverse/cross-the-verse/larva': ['chunithm-verse/v_u_4'],
  'metaverse/cross-the-verse/william2': ['chunithm-x-verse/v_1_17'],
  'metaverse/revive-the-metaverse/sorona': ['chunithm/a27', 'chunithm-sun/s_others_3']
};

const skipSet = new Set([
  'readme.md', 'cover.md', '_coverpage.md', '_sidebar.md',
  'animali/readme.md', 'genesis/readme.md', 'gumin/readme.md',
  'irodorimidori/readme.md', 'metaverse/readme.md',
  'metaverse/reconnect-the-metaverse/readme.md',
  'penguin/readme.md', 'relation/readme.md', 'seelicht/readme.md', 'sibula/readme.md'
]);

const supplementDirs = [
  path.join(repoRoot, 'docs/stories-supplement'),
  path.join(repoRoot, '.work/supplemental-stories')
];
const mdEntries = [];
const seenSlugs = new Set();
for (const fullPath of (await walkMd(copelDocs)).sort()) {
  const rel = path.relative(copelDocs, fullPath).replace(/\\/g, '/');
  if (skipSet.has(rel.toLowerCase())) continue;
  seenSlugs.add(rel.replace(/\.md$/i, '').toLowerCase());
  mdEntries.push({ fullPath, rel });
}
for (const suppRoot of supplementDirs) {
  let suppFiles = [];
  try { suppFiles = (await walkMd(suppRoot)).sort(); } catch { continue; }
  for (const fullPath of suppFiles) {
    const rel = path.relative(suppRoot, fullPath).replace(/\\/g, '/');
    if (skipSet.has(rel.toLowerCase())) continue;
    const slugKey = rel.replace(/\.md$/i, '').toLowerCase();
    if (seenSlugs.has(slugKey)) continue;
    seenSlugs.add(slugKey);
    mdEntries.push({ fullPath, rel });
  }
}

const storyList = [];
const shards = {};
const storiesByOfficialKey = new Map();

for (const { fullPath, rel } of mdEntries) {
  const slug = rel.replace(/\.md$/i, '');
  const lowerSlug = slug.toLowerCase();
  const raw = await fs.readFile(fullPath, 'utf8');
  const parsed = parseStoryMarkdown(raw, rel);
  if (!parsed.episodes.length) continue;

  const topDir = rel.split('/')[0].toLowerCase();
  const subDir = rel.split('/').length > 2 ? rel.split('/')[1] : '';
  const hint = storyChapterHint.get(lowerSlug) || (lowerSlug === 'godai' ? storyChapterHint.get('animali/godai') : null);
  const rm = readmeMetaBySlug.get(lowerSlug);
  const worldviewId = lowerSlug === 'godai' ? 'animalia' : (rm?.worldviewId || dirToWorldview[topDir] || 'other');
  const shardId = worldviewId === 'metaverse'
    ? (subDir === 'Ground-of-Metaverse' ? 'metaverse-ground' : (subDir === 'Cross-the-Verse' || subDir === 'Another-Metaverse' ? 'metaverse-cross' : 'metaverse-core'))
    : worldviewId;

  const cleanTitle = (parsed.titleCn || rm?.nameCn || hint?.sidebarTitle || path.basename(slug)).replace(/【毛颜】/g, '').trim();
  if (!parsed.translator && (hint?.sidebarTitle?.includes('毛颜') || raw.includes('远野毛颜前线'))) {
    parsed.translator = '远野毛颜前线';
  }

  const profileMap = Object.fromEntries(parsed.profile);
  const song = rm?.song || profileMap['对应乐曲'] || profileMap['对应曲'] || profileMap['乐曲'] || '';
  const version = rm?.version || profileMap['初出'] || profileMap['初出版本'] || profileMap['对应版本'] || '';
  let nameJp = rm?.nameJp || profileMap['日文原名'] || profileMap['原名'] || '';

  let officialKeys = [...(rm?.officialKeys || []), ...(explicitSlugToOfficialKey[lowerSlug] || [])];
  for (const m of raw.matchAll(/storage\/chara\/([^/]+)\/(?:thumbnail|illustration)\/([^.?)"\s]+)\.(?:png|webp)/gi)) {
    officialKeys.push(resolveOfficialKey(m[1], m[2]));
  }
  officialKeys = [...new Set(officialKeys.filter(k => segaByKey.has(k)))];

  if (!officialKeys.length && nameJp) {
    for (const part of nameJp.split(/\s*\/\s*/)) {
      const hits = segaByNormName.get(normJp(part)) || [];
      for (const h of hits) officialKeys.push(h.key);
    }
  }
  if (!officialKeys.length) {
    const targetNorm = normJp(cleanTitle);
    for (const av of avatarCatalog.avatars) {
      if (!av.officialKey) continue;
      if (normJp(av.name) === targetNorm || (av.aliases || []).some(al => normJp(al) === targetNorm)) {
        officialKeys.push(av.officialKey);
      }
    }
  }
  officialKeys = [...new Set(officialKeys)];
  if (!nameJp && officialKeys.length && segaByKey.has(officialKeys[0])) {
    nameJp = segaByKey.get(officialKeys[0]).name;
  }

  const primaryAv = officialKeys.map(k => avatarByOfficialKey.get(k)).find(Boolean);
  const avatarId = primaryAv?.id || null;

  const metaEntry = {
    id: slug,
    worldviewId,
    shard: shardId,
    chapter: hint?.chapter || rm?.chapter || subDir || worldviewId,
    titleCn: cleanTitle,
    nameJp,
    song,
    version,
    avatarId,
    officialKeys,
    epCount: parsed.episodes.length,
    leadQuote: parsed.episodes.find(e => e.quote)?.quote || ''
  };
  storyList.push(metaEntry);

  if (!shards[shardId]) shards[shardId] = { stories: {} };
  shards[shardId].stories[slug] = {
    id: slug,
    worldviewId,
    chapter: metaEntry.chapter,
    titleCn: cleanTitle,
    nameJp,
    song,
    version,
    note: rm?.note || '',
    translator: parsed.translator || '',
    profile: parsed.profile,
    episodes: parsed.episodes
  };

  for (const ok of officialKeys) {
    if (!storiesByOfficialKey.has(ok)) storiesByOfficialKey.set(ok, []);
    storiesByOfficialKey.get(ok).push(slug);
  }
}

// Build complete Worldview Encyclopedia
const metaverseSubtitleMap = {
  1: '第一纪 · 量子化与黎明',
  2: '第二纪 · 终末战争与 ORIGIN',
  3: '第三纪～第五纪 · 扩张、观测与决战',
  6: '第六纪 · 地上真人与乐园事变',
  7: '第七纪 · 归还与新生',
  8: '第八纪 · 次元交错',
  9: '第九纪 · 远方航迹',
  10: '霓虹星云（ネオンネビュラ）',
  11: '断章 · 边缘世界',
  12: '荒原纪行（ウェイストランド）'
};

const labelToWorldviewId = {
  'Metaverse': 'metaverse',
  'シビュラ精霊記': 'sibula',
  'SEELISCH TACT': 'seelisch-tact',
  'Genesis Of Destiny': 'genesis-of-destiny',
  'リレイション': 'relation',
  'GUMIN': 'gumin',
  'アニマリア': 'animalia',
  'イロドリミドリ': 'irodori-midori',
  'カードメイカー': 'cardmaker',
  'その他': 'other'
};

const worldviews = [
  {
    id: 'metaverse',
    nameCn: 'Metaverse · 假想世界与地上篇',
    nameJp: 'Metaverse',
    tag: 'CORE SAGA',
    accent: '#38bdf8',
    summary: 'CHUNITHM 规模最庞大、核心高难曲最集中的主轴世界观。横跨量子电脑空间「Metaverse」、地上合成人类「真人」的乐园事变，以及跨越多元次元的「Cross the Verse」放浪记，同时也是《SEELISCH TACT》超古代时期的起源史诗。',
    musicStyle: '以电子俱乐部音乐、高密度音游原创曲及各代终盘 Boss 曲为核心，云集 BMS 与街机音游传奇曲师。',
    timeline: [
      ['第一纪 · 2015', '黄昏', '旧人类面临遗传基因劣化与寿命缩减，K.H.D 社研发量子终端与环境模拟器「Metaverse」，首位化身人类 MEGA 诞生，「工厂」启动人类数据化实验。'],
      ['第二纪 · 2050', '选择与大灾厄', '中央电脑构造体「框架主脑」选出初代神格「艾克雷尔」，宣告旧人类退去地上并全面电子化。统一政府军与都市联合军爆发终末战争，随后第二世代系统「ORIGIN（最古十二柱）」启动，提丰自封为王并击退人类怨念兵器「提亚马特」。'],
      ['第三纪 · 2065–2400', '扩张与观测', '化身人类在加速流逝的电子世界迎来空前繁荣。第六次探查团深入最外周部带回恶性数据群「涅墨西斯」情报后发生异变，摧毁中枢并终结提丰统治，Metaverse 陷入暗黑时代。'],
      ['第四纪 · 2600', '暗黑与分离', '涅墨西斯侵蚀众多领域，「工厂」与框架主脑断联后独立防卫；吸收大量领域的涅墨西斯将自身世界彻底分割沉入深渊。同时地上世界的合成人类「真人」逐渐觉醒自我。'],
      ['第五纪 · 2615+', '安息、决战与归还', '回收领域管理单元「VOX」的事故重创中央演算机 ORB；进化出高等秩序意识的涅墨西斯使徒再度现身。漫长冲突后，获得「复苏之门」认可的归还种重返地上，与觉醒的真人「革新者」迎来乐园事变，并进一步延伸至跨次元航行篇「Cross the Verse」。']
    ],
    glossary: [
      ['Metaverse', '2015 年提倡、结合量子运算与环境预测模拟器的假想空间，后成长为可自我修复扩建的电子世界摇篮。'],
      ['框架主脑（メインフレーム）', '管理运行 Metaverse 的中央电脑构造体，拥有脱离人类自主判断的高度知性，初选代理人格为「艾克雷尔」。'],
      ['最古（ORIGIN）', '艾克雷尔离开后选举诞生的 12 个最高权限管理程序，包含统制主·提丰、探求者·远古之蓝、调律者·WISEMAN、哲学主·捷夫提、裁定者·塞拉菲塔、再生者·迪安、全天之支配者·雪儿等。'],
      ['涅墨西斯（ネメシス）', '大灾厄时期人类兵器碎片分裂而成的恶性程序，诞生了自称「混沌之器」的七体高阶自我意识个体。'],
      ['VOX & 佛诺·泽尼斯', 'VOX 为管理并改写领域规则的箱型终端；佛诺·泽尼斯（Phono Zenith）则是储存全人类量子数据与回归地上计划的最根基天顶领域。'],
      ['真人与归还种', '真人为大灾厄后人工子宫制造、寿命受限的地上环境修复用合成人类；归还种则是通过复苏之门从电子世界重返地球的人类。']
    ],
    chapters: [
      '旧人类战争篇 · World of Metaverse',
      'Liberate the Metaverse',
      'Observe the Metaverse',
      'Reconnect the Metaverse',
      'Revive the Metaverse / 新世界篇',
      '地上真人篇 · 乐园事变 · 后日谈',
      '外传 · 边缘世界（Another Metaverse）',
      '次元放浪记 · Cross the Verse'
    ]
  },
  {
    id: 'sibula',
    nameCn: '西比拉精灵记',
    nameJp: 'シビュラ精霊記',
    tag: 'TRAGIC CHRONICLE',
    accent: '#a78bfa',
    summary: '围绕箱庭世界中创造神、四元素神力分身「精灵」与寄宿精灵之力的四名巫女展开的宿命悲剧史诗。从原初巫女的分崩离析、前传暗流、本篇破灭终局，一路延续到神与精灵消逝漫长岁月后的新章人类求生记。',
    musicStyle: '以海外作曲家与古典交响融合电子乐为主，曲名标志性地冠以《书名号》或〚双中括号〛命题。',
    timeline: [
      ['原初时代', '西比拉精灵记·原初', '上天向箱庭世界赐予火、水、风、土四股精灵神力，原初四巫女（艾薇尼亚斯、泰尔斯乌拉斯、梅薇、萨拉基亚）与希望之巫女尼非谢见证信仰与悲剧的发端。'],
      ['崩坏前夕', '西比拉精灵记·前传', '表面歌舞升平的箱庭世界暗藏选别与狂信，幼年米安、希斯缇娜、朱娜与维斯塔的命运齿轮开始错位。'],
      ['终焉破灭', '西比拉精灵记·本篇', '巫女姓氏化作精灵名号，泰达、米安、西艾洛、朱娜、圣女安娜与露琪亚卷入无可挽回的惨剧，对世界失望的创造神伊迪亚亲自降临引发终末战争。'],
      ['神弃纪元', '西比拉精灵记·新章', '神明与精灵俱已消亡的漫长岁月后，残存人类在荒废箱庭中与昔日怪物抗争求生（阿尔米娜、埃雷海姆、梅亚、莉亚、蕾娜斯）。']
    ],
    glossary: [
      ['箱庭与四精灵', '创造神伊迪亚开辟的封闭世界，将自身神力拆分为火、水、风、土四柱精灵赐予人类容器。'],
      ['巫女袭名', '继承精灵寄宿之力的少女，其姓氏会被改写为所宿精灵的名号（艾薇尼亚斯、泰尔斯乌拉斯、梅薇、萨拉基亚），灵魂亦受神力灼烧。']
    ],
    chapters: ['西比拉精灵记·原初', '西比拉精灵记·前传', '西比拉精灵记·本篇', '西比拉精灵记·新章']
  },
  {
    id: 'seelisch-tact',
    nameCn: 'SEELISCH TACT · 灵魂节拍',
    nameJp: 'SEELISCH TACT',
    tag: 'ETHER FANTASY',
    accent: '#60a5fa',
    summary: '发生在遍布远古遗迹与以太之力的「艾玛格大陆」上的王道幻想冒险谭。失忆少年静间·黑崎握起由古代遗产化作的长剑「神统奏魂（ゼーレタクト）」，与旅团少女菲涅、学者克莱门斯一同对抗觊觎古代力量的帝国精锐部队「赤奏」。根据设定考据，本世界实为《Metaverse》漫长岁月后的遥远未来。',
    musicStyle: '纯正 JRPG 幻想管弦与战斗摇滚曲风，汇聚多位知名日式 RPG 作曲家。',
    timeline: [
      ['序幕', '兰特村的邂逅', '失忆少年静间·黑崎被学者克莱门斯救下并习得基础以太术，与发掘旅团及护卫少女菲涅相遇。'],
      ['觉醒', '赤奏袭来与奏魂化剑', '帝国骑士古斯塔夫率近代兵器部队「赤奏」袭击村庄搜寻神统奏魂，危急关头巨大古代遗物绽放以太光芒化作长剑响应静间。'],
      ['征途', '青之国与远古真相', '静间与克莱门斯随旅团前往青之国，与神殿骑士阿尔玛、露米艾拉、格伦及机神托尔等各方势力交汇。']
    ],
    glossary: [
      ['以太（Ether）', '充盈于艾玛格大陆的自然与遗迹能量，可用于测量、魔导与驱动古代遗产。'],
      ['神统奏魂（ゼーレタクト）', '帝国军苦苦搜寻的超古代巨大兵器遗物，唯有静间能令其化为长剑形态作战。']
    ],
    chapters: ['艾玛格大陆本篇']
  },
  {
    id: 'genesis-of-destiny',
    nameCn: 'Genesis Of Destiny · 命运创世',
    nameJp: 'Genesis Of Destiny',
    tag: 'SYMPHONIC FATE',
    accent: '#f59e0b',
    summary: '以奏响命运之音的乐手、歌斗士与异能者群像为核心的世界观。主轴围绕恶神「G.O.D」与反抗命运的人们（如挥舞死神之镰的巴尼修等）之间的漫长宿命抗争展开，同时包含大量风格鲜明的独立音乐人物篇章。',
    musicStyle: '以高技巧器乐演奏、同人摇滚乐队、古典金属与幻想协奏曲为主，角色多持有乐器或音律武装。',
    timeline: [],
    glossary: [
      ['G.O.D 与抗争者', '司掌试炼与毁灭的恶神 G.O.D，以及围绕魔剑、死神镰刀与创世乐器展开宿命对决的奏者们。']
    ],
    chapters: ['命运创世群像篇']
  },
  {
    id: 'relation',
    nameCn: '心连羁绊（リレイション）',
    nameJp: 'リレイション',
    tag: 'VOCALOID & ANTHOLOGY',
    accent: '#ec4899',
    summary: '由活跃于视频创作社群的音乐人与画师共同编织的多元单元剧世界观。舞台跨越现代校园、都市奇谭、近未来科幻、电子游戏世界与异想童话，每首歌与角色浓缩成一部独立短篇小说，部分角色之间暗藏跨篇彩蛋与宿命重逢。',
    musicStyle: '以 VOCALOID 创作者、网络流行摇滚与叙事性人声曲目为核心，游玩背景致敬弹幕视频界面。',
    timeline: [],
    glossary: [],
    chapters: ['心连羁绊短篇集']
  },
  {
    id: 'gumin',
    nameCn: '愚民大陆（GUMIN）',
    nameJp: 'GUMIN',
    tag: 'IDOL & AKIHABARA',
    accent: '#f43f5e',
    summary: '围绕地下偶像、Coser、电波文化与秋叶原展开的狂想喜剧与热血奇谭。自《AMAZON》起串联成宏大又欢脱的「魔大陆秋叶原篇」，在第一阶段完结后又将舞台拓展至大阪「关西篇」。',
    musicStyle: '偶像应援曲、电波曲与高能人声流行曲，充满 Call 词与亚文化梗。',
    timeline: [
      ['第一阶段', '魔大陆·秋叶原篇', '围绕鬼蝮尤利娅、八咫乌钢太郎、津久井静乃、鬼蝮爱理、英格丽特等角色展开的秋叶原魔大陆争夺战，直至大天使尤利娅降临完结。'],
      ['第二阶段', '关西篇与独立新章', '舞台转移至同一世界观下的大阪关西圈（高须来梦、土吕城由衣、淀川沙音瑠、幡桐小历等），并持续追加新世代独立偶像物语。']
    ],
    glossary: [],
    chapters: ['秋叶原篇', '关西篇', '独立故事']
  },
  {
    id: 'animalia',
    nameCn: '群码动物仙境（アニマリア）',
    nameJp: 'アニマリア',
    tag: 'SAFARI CITY',
    accent: '#10b981',
    summary: '以虚构都市「群码县萨法里市（グンマ県サファリ市）」为舞台的奇妙日常单元剧。在这里，能说人类语言、拥有各自职业与烦恼的动物居民们与人类共同生活，上演一幕幕诙谐又温暖的都市喜剧。',
    musicStyle: '以轻快灵动的 Future Bass、Kawaii 电子与律动浩室曲风为主。',
    timeline: [],
    glossary: [
      ['群码县萨法里市', '捏他自现实日本地名的虚构城市，会说人话的动物市民与人类在此平等共居。']
    ],
    chapters: ['萨法里市居民录']
  },
  {
    id: 'irodori-midori',
    nameCn: '彩绿（イロドリミドリ）',
    nameJp: 'イロドリミドリ',
    tag: 'SCHOOL BAND',
    accent: '#22c55e',
    summary: '诞生于 CHUNITHM 的原创女子学园乐队企划（角色设计：Hisasi）。讲述舞原音乐大学附属舞原高中的少女们因「在学园祭做出优异演出就能拿学分」的传闻集结组队，历经学园祭、学园 MVP 对决、三送会与第二季新成员合宿的青春成长故事。',
    musicStyle: '青春女子乐队摇滚、爵士融合、小提琴协奏与合成器流行，全员由实力声优献声演唱。',
    timeline: [
      ['第一季', '学园祭篇 · 学园MVP篇 · 三送会篇', '明坂芹菜、御形艾丽希安娜、天王洲荠、小佛凪、箱部鸣五人组成「彩绿」，随后卷入天才小提琴家月铃那知与妹妹月铃白奈的学园 MVP 舞台风波，七草全员集结。'],
      ['第二季', '新生篇 · 夏季合宿篇 · 合成器研篇 · 我们的学园祭篇', '升入新学年后的彩绿迎来学妹与合成器研究社的新挑战，在合宿与新一届学园祭中奏响集大成乐章。']
    ],
    glossary: [
      ['春之七草命名', '初代七名成员的姓氏与名字分别取材自日本春季七草：水芹（芹菜）、鼠曲草（御形）、荠菜（荠）、宝盖草（小佛）、繁缕（箱部）、蔓菁（那知）与萝卜（白奈）。']
    ],
    chapters: ['学园祭篇', '学园MVP篇', '舞原高校乐队录']
  },
  {
    id: 'penguin',
    nameCn: 'Linked VERSE & 企鹅秘话',
    nameJp: 'Linked VERSE / チュウニペンギン',
    tag: 'META & ANNIVERSARY',
    accent: '#eab308',
    summary: '收录连接多元次元的「Linked VERSE（UHUNITHM 向导 AI 尤尼与旋律异化之门）」完整官方剧情记录、吉祥物「中二企鹅」背后隐藏的历代开发组幕后秘话，以及 CHUNITHM 九周年与十周年制作人/画师纪念特辑。',
    musicStyle: '涵盖历代版本主题曲、Linked GATE 隐藏解禁 Boss 曲与十周年纪念曲目。',
    timeline: [],
    glossary: [
      ['UHUNITHM & 尤尼', '连接不同次元（VERSE）提取故事与情感生成乐曲的异次元娱乐系统；因与玩家次元干涉引发「旋律异化」错误，向导 AI 尤尼（ユニ）向玩家发起修复 Linked GATE 的求助。'],
      ['中二企鹅开发秘话', '官方在吉祥物中二企鹅的角色故事栏中特别刊载的开发团队幕后随笔、版本秘辛与纪念杂谈。']
    ],
    chapters: ['Linked VERSE <记录>', '十周年纪念专页', '中二企鹅开发秘话']
  },
  {
    id: 'cardmaker',
    nameCn: 'CARD MAKER 原创典藏',
    nameJp: 'カードメイカー',
    tag: 'CARD ARCHIVE',
    accent: '#f97316',
    summary: '收录 CHUNITHM 与 CARD MAKER 联动的季节限定、节日盛装与平行日常原创立绘角色档案，展现各世界观人气角色在本篇严肃剧情之外的别样一面。',
    musicStyle: '跨世界观特别立绘企划。',
    timeline: [],
    glossary: [],
    chapters: ['CARD MAKER 限定立绘']
  },
  {
    id: 'other',
    nameCn: '特别收录与联动角色',
    nameJp: 'その他',
    tag: 'SPECIAL & COLLAB',
    accent: '#94a3b8',
    summary: '收录音击（オンゲキ）、maimai 联动原创角色及特别企划登场角色立绘与台词档案。',
    musicStyle: '跨企划与特别纪念曲目。',
    timeline: [],
    glossary: [],
    chapters: ['特别收录']
  }
];

// Build all 657 SEGA official characters catalog + story linkage
const characters = [];
const charByKey = new Map();

for (const item of segaList) {
  const key = `${item.page}/${item.id}`;
  const av = avatarByOfficialKey.get(key);
  const rm = readmeMetaByOfficialKey.get(key);
  const rawStoryIds = storiesByOfficialKey.get(key) || [];
  // Prefer exact self-arc story first (where story's primary officialKey===key or exact nameJp===item.name)
  const storyIds = [...rawStoryIds].sort((a, b) => {
    const sa = storyList.find(s => s.id === a), sb = storyList.find(s => s.id === b);
    const exactA = (sa?.officialKeys?.[0] === key && sa?.officialKeys?.length === 1 ? 2 : 0) + (normJp(sa?.nameJp) === normJp(item.name) ? 3 : 0);
    const exactB = (sb?.officialKeys?.[0] === key && sb?.officialKeys?.length === 1 ? 2 : 0) + (normJp(sb?.nameJp) === normJp(item.name) ? 3 : 0);
    return exactB - exactA;
  });
  let wvId = labelToWorldviewId[item.label] || rm?.worldviewId || 'other';
  if (key === 'chunithm/c1' || key === 'chunithm/cr54' || key === 'chunithm-x-verse/v_1_42' || key === 'chunithm-x-verse/v_1_34' || item.name.includes('チュウニペンギン')) {
    if (storyIds.length) wvId = 'penguin';
  }
  const mapUnlock = mapUnlockByNormName.get(normJp(item.name));
  let chapter = rm?.chapter || '';
  if (!chapter) {
    if (item.label === 'Metaverse' && metaverseSubtitleMap[item.label_id]) {
      chapter = metaverseSubtitleMap[item.label_id];
    } else if (item.ctg_name && item.ctg_name !== 'その他のキャラクター') {
      chapter = item.ctg_name;
    } else {
      chapter = item.label || '特别收录';
    }
  }
  const primaryStoryMeta = storyIds.length ? storyList.find(s => s.id === storyIds[0]) : null;
  const nameCn = primaryStoryMeta?.titleCn || rm?.nameCn || (av?.aliases?.[0] && !av.aliases[0].includes('SEGA') ? av.aliases[0] : '') || '';
  const song = primaryStoryMeta?.song || rm?.song || mapUnlock?.song || '';

  const entry = {
    key,
    avatarId: av?.id || null,
    gameId: Number.isInteger(av?.gameId) ? av.gameId : null,
    nameJp: item.name,
    nameCn,
    worldviewId: wvId,
    chapter,
    label: item.label || '',
    ctgName: item.ctg_name || '',
    artist: item.artist || '',
    release: item.release || '',
    song,
    mapName: mapUnlock?.mapName || '',
    quotes: Array.isArray(item.text) ? item.text.filter(Boolean) : [],
    storyId: storyIds[0] || null,
    relatedStoryIds: storyIds,
    epCount: primaryStoryMeta?.epCount || 0
  };
  characters.push(entry);
  charByKey.set(key, entry);
}

// Link related stories sharing the same base character name, combo (& / ＆) partners, or epithet-stripped tails
function extractMatchTokensJp(nameStr) {
  const head = String(nameStr || '').replace(/户/g, '戸').split(/[／/【]/)[0];
  const parts = head.split(/[＆&]/).map(s => s.trim()).filter(Boolean);
  const tokens = [];
  for (const p of parts) {
    const full = normJp(p);
    if (full.length >= 2) tokens.push(full);
    const sp = p.split(/[\s\u3000]+/).filter(Boolean);
    if (sp.length >= 2 && /[の・神王姫者師士竜龍魔聖冥蒼紅白黒真常熱砂裁暴憎天星月光闇戦歌]/.test(sp.slice(0, -1).join(''))) {
      const tail = normJp(sp[sp.length - 1]);
      if (tail.length >= 3) tokens.push(tail);
    }
    const noIdx = p.lastIndexOf('の');
    if (noIdx > 0 && noIdx < p.length - 1) {
      const tail = normJp(p.slice(noIdx + 1));
      if (tail.length >= 3) tokens.push(tail);
    }
    const kataTail = p.match(/^[\u4e00-\u9fff\u3040-\u309f]+([\u30a0-\u30ffー]{4,})$/);
    if (kataTail) {
      const tail = normJp(kataTail[1]);
      if (tail.length >= 4) tokens.push(tail);
    }
  }
  return [...new Set(tokens)];
}

const storiesByBaseJp = new Map();
for (const st of storyList) {
  for (const tok of extractMatchTokensJp(st.nameJp || '')) {
    if (!storiesByBaseJp.has(tok)) storiesByBaseJp.set(tok, []);
    if (!storiesByBaseJp.get(tok).includes(st.id)) storiesByBaseJp.get(tok).push(st.id);
  }
}
for (const ch of characters) {
  const famStories = [];
  for (const tok of extractMatchTokensJp(ch.nameJp || '')) {
    for (const sid of (storiesByBaseJp.get(tok) || [])) {
      if (!famStories.includes(sid)) famStories.push(sid);
    }
  }
  if (famStories.length) {
    ch.relatedStoryIds = [...new Set([...ch.relatedStoryIds, ...famStories])];
    if (!ch.storyId) {
      ch.storyId = famStories[0];
      const stMeta = storyList.find(s => s.id === ch.storyId);
      if (stMeta) ch.epCount = stMeta.epCount;
    }
  }
}

// Official cross-character shared & variant redirects (covering all 80 Wiki-verified variant/RPG/combo cards)
const sharedStoryCharRedirects = {
  'chunithm-mate/m_1': 'chunithm-x-verse/v_1_25',
  'irodori-midori/i97': 'irodori-midori/i23',
  'irodori-midori/i98': 'irodori-midori/i30',
  'irodori-midori/i99': 'irodori-midori/i32',
  'irodori-midori/i100': 'irodori-midori/i33',
  'irodori-midori/i101': 'irodori-midori/i46',
  'irodori-midori/i102': 'irodori-midori/i47',
  'irodori-midori/i103': 'irodori-midori/i54',
  'chunithm/cr13': 'chunithm/ca6',
  'chunithm/cr48': 'chunithm/cs2',
  'chunithm/p14': 'chunithm/c45',
  'chunithm-new/others_2': 'chunithm/cs22',
  'chunithm-sun/s_others_2': 'chunithm/cr1'
};
for (const [fromKey, toKey] of Object.entries(sharedStoryCharRedirects)) {
  const fromChar = charByKey.get(fromKey);
  const toChar = charByKey.get(toKey);
  if (fromChar && toChar && toChar.storyId && !fromChar.storyId) {
    fromChar.storyId = toChar.storyId;
    fromChar.relatedStoryIds = [...new Set([...fromChar.relatedStoryIds, ...toChar.relatedStoryIds])];
    fromChar.epCount = toChar.epCount;
  }
}
const charByGameId = new Map();
const charByBasePrefix = new Map();
for (const ch of characters) {
  if (Number.isInteger(ch.gameId)) charByGameId.set(ch.gameId, ch);
  const basePrefix = normJp((ch.nameJp || '').split(/[／/【]/)[0]);
  if (basePrefix && basePrefix.length >= 2 && !charByBasePrefix.has(basePrefix)) {
    charByBasePrefix.set(basePrefix, ch);
  }
}

const avatarMap = {};
let linkedAvatars = 0;
for (const av of avatarCatalog.avatars) {
  let matchedChar = av.officialKey ? charByKey.get(av.officialKey) : null;
  if (!matchedChar && Number.isInteger(av.gameId)) {
    matchedChar = charByGameId.get(av.gameId) || null;
  }
  if (!matchedChar && Number.isInteger(av.gameId)) {
    const baseGameId = Math.floor(av.gameId / 10) * 10;
    const baseCandidate = charByGameId.get(baseGameId);
    const avPrefix = normJp((av.name || '').split(/[／/【]/)[0]);
    const candPrefix = baseCandidate ? normJp((baseCandidate.nameJp || '').split(/[／/【]/)[0]) : '';
    if (baseCandidate && avPrefix && candPrefix && (avPrefix.includes(candPrefix) || candPrefix.includes(avPrefix))) {
      matchedChar = baseCandidate;
    }
  }
  if (!matchedChar) {
    const avPrefix = normJp((av.name || '').split(/[／/【]/)[0]);
    if (avPrefix && charByBasePrefix.has(avPrefix)) {
      matchedChar = charByBasePrefix.get(avPrefix);
    }
  }
  if (matchedChar) {
    linkedAvatars++;
    avatarMap[av.id] = {
      key: matchedChar.key,
      segaAvatarId: matchedChar.avatarId,
      worldviewId: matchedChar.worldviewId,
      storyId: matchedChar.storyId,
      nameCn: matchedChar.nameCn || ''
    };
  }
}

// Load DeepChuni fictional site-original characters (strictly excluded from CHUNITHM official characters & worldviews!)
const siteOriginals = [];
for (const origCandidate of [
  path.join(repoRoot, 'docs/stories-supplement/deepchuni-original/whalpen.json'),
  path.join(repoRoot, '.work/supplemental-stories/deepchuni-original/whalpen.json')
]) {
  try {
    const orig = JSON.parse(await fs.readFile(origCandidate, 'utf8'));
    if (orig && orig.id && Array.isArray(orig.episodes) && orig.episodes.length) {
      const shardId = 'deepchuni-original';
      if (!shards[shardId]) shards[shardId] = { stories: {} };
      shards[shardId].stories[orig.id] = {
        id: orig.id,
        isSiteOriginal: true,
        chapter: orig.chapter || 'DeepChuni 原创外传',
        titleCn: orig.titleCn,
        nameEn: orig.nameEn || '',
        author: orig.author || 'DeepChuni',
        profile: orig.profile || [],
        episodes: orig.episodes
      };
      const storyMeta = {
        id: orig.id,
        shard: shardId,
        isSiteOriginal: true,
        chapter: orig.chapter || 'DeepChuni 原创外传',
        titleCn: orig.titleCn,
        author: orig.author || 'DeepChuni',
        epCount: orig.episodes.length,
        leadQuote: orig.episodes[0]?.quote || orig.quotes?.[0] || ''
      };
      siteOriginals.push({
        id: orig.id,
        isSiteOriginal: true,
        originBadge: orig.originBadge || 'DeepChuni 站点原创虚构角色（非 CHUNITHM 官方角色）',
        author: orig.author || 'DeepChuni',
        titleCn: orig.titleCn,
        nameEn: orig.nameEn || '',
        avatarIds: orig.avatarIds || ['avatar-blue-whale-reference'],
        chapter: orig.chapter || 'DeepChuni 原创外传',
        quotes: orig.quotes || [],
        profile: orig.profile || [],
        storyMeta
      });
      for (const aid of (orig.avatarIds || [])) {
        avatarMap[aid] = {
          siteOriginalKey: orig.id,
          isSiteOriginal: true,
          nameCn: orig.titleCn
        };
      }
      break;
    }
  } catch {}
}

// Update worldview counts (strictly CHUNITHM official characters & stories only!)
for (const wv of worldviews) {
  wv.characterCount = characters.filter(c => c.worldviewId === wv.id).length;
  wv.storyCount = storyList.filter(s => s.worldviewId === wv.id).length;
}

const output = {
  meta: {
    generatedAt: '2026-11-25',
    worldviewCount: worldviews.length,
    officialCharacterCount: characters.length,
    translatedStoryCount: storyList.length,
    siteOriginalCount: siteOriginals.length,
    linkedAvatarCount: linkedAvatars
  },
  index: {
    worldviews,
    characters,
    stories: storyList,
    siteOriginals,
    avatarMap
  },
  shards
};

const outPath = path.join(repoRoot, 'src/chunithm-stories139.json');
await fs.writeFile(outPath, JSON.stringify(output), 'utf8');

const indexStr = JSON.stringify(output.index);
console.log('Built src/chunithm-stories139.json successfully!');
console.log('Meta:', output.meta);
console.log(`Index size: ${(Buffer.byteLength(indexStr) / 1024).toFixed(1)} KB raw, ${(gzipSync(indexStr).byteLength / 1024).toFixed(1)} KB gzip`);
for (const [k, v] of Object.entries(shards)) {
  const s = JSON.stringify(v);
  console.log(`  Shard [${k}]: ${Object.keys(v.stories).length} stories, ${(Buffer.byteLength(s) / 1024).toFixed(1)} KB raw, ${(gzipSync(s).byteLength / 1024).toFixed(1)} KB gzip`);
}
