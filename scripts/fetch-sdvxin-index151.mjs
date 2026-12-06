import fs from 'node:fs/promises';
import path from 'node:path';
import { gunzipSync } from 'node:zlib';

const root = path.resolve(import.meta.dirname, '..');

function normTitle(s) {
  return String(s || '')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[～〜~]/g, '~')
    .replace(/[’‘`'´]/g, "'")
    .replace(/[“”"]/g, '"')
    .replace(/[‐‑‒–—―−-]/g, '-')
    .replace(/[\s\u3000]+/g, '');
}

function looseTitle(s) {
  return normTitle(s).replace(/[^\p{L}\p{N}]+/gu, '');
}

function normArtist(s) {
  return looseTitle(s);
}

function parseKanjiStar(lv) {
  const clean = String(lv || '').replace(/^_+/, '').trim();
  const m = clean.match(/^([^\d\s☆★]+)\s*[☆★]?\s*(\d+)?$/);
  return { kanji: m ? m[1] : clean, star: m && m[2] ? Number(m[2]) : 0 };
}

async function fetchJsonSafe(url) {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'DeepChuni/v151 ChartIndexBuilder' },
    signal: AbortSignal.timeout(15000)
  });
  const ct = res.headers.get('content-type') || '';
  if (!res.ok || !ct.includes('json')) return null;
  return await res.json();
}

async function main() {
  // 1. Load all DeepChuni song sources (CN base, JP 25000 MATE, Deleted JP)
  const baseCat = JSON.parse(await fs.readFile(path.join(root, 'src/catalog-24000.json'), 'utf8'));
  const delCat = JSON.parse(await fs.readFile(path.join(root, 'src/deleted-songs-jp.json'), 'utf8'));
  const hist = JSON.parse(await fs.readFile(path.join(root, 'src/history-snapshots.json'), 'utf8'));
  const jp25000 = JSON.parse(gunzipSync(Buffer.from(hist['25000'].gzip, 'base64')).toString('utf8'));

  const dcNormSongs = new Map();
  const dcWeSongs = new Map();
  for (const list of [jp25000.worldsEndSongs || [], baseCat.songs || [], jp25000.songs || [], delCat.songs || []]) {
    for (const s of list) {
      const hasWE = (s.difficulties || []).some((d) => d.difficulty === 5);
      const hasNorm = (s.difficulties || []).some((d) => d.difficulty >= 0 && d.difficulty < 5);
      if (hasNorm && !dcNormSongs.has(s.id)) dcNormSongs.set(s.id, s);
      if (hasWE && !dcWeSongs.has(s.id)) dcWeSongs.set(s.id, s);
    }
  }

  // 2. Fetch all sdvx.in JSON lists (normal 01..12 + del + WE)
  const normFiles = [
    ...Array.from({ length: 12 }, (_, i) => `songs${String(i + 1).padStart(2, '0')}`),
    'songs_del', 'songs_update'
  ];
  const weFiles = ['songs_we', 'songs_wedel', 'songs_wecourse', 'songs_weuso'];

  const sdvxNorm = [];
  const sdvxWe = [];
  for (const f of normFiles) {
    const arr = await fetchJsonSafe(`https://sdvx.in/chunithm/_/json/${f}.json`);
    if (Array.isArray(arr)) {
      for (const item of arr) {
        sdvxNorm.push({ ...item, _deleted: f === 'songs_del' });
      }
    }
  }
  for (const f of weFiles) {
    const arr = await fetchJsonSafe(`https://sdvx.in/chunithm/_/json/${f}.json`);
    if (Array.isArray(arr)) {
      for (const item of arr) {
        sdvxWe.push({ ...item, _deleted: f === 'songs_wedel', _kind: f });
      }
    }
  }

  // Index sdvx.in normal entries
  const byExact = new Map();
  const byLoose = new Map();
  for (const item of sdvxNorm) {
    const k1 = normTitle(item.title);
    const k2 = looseTitle(item.title);
    if (!byExact.has(k1)) byExact.set(k1, []);
    byExact.get(k1).push(item);
    if (k2) {
      if (!byLoose.has(k2)) byLoose.set(k2, []);
      byLoose.get(k2).push(item);
    }
  }

  function pickBest(cands, song) {
    if (!cands || !cands.length) return null;
    if (cands.length === 1) return cands[0];
    const wantArt = normArtist(song.artist);
    const wantBpm = Number(song.bpm) || 0;
    const scored = cands.map((c) => {
      let sc = 0;
      const ca = normArtist(c.artist);
      if (wantArt && ca && (ca === wantArt || ca.includes(wantArt) || wantArt.includes(ca))) sc += 10;
      const cbpm = parseFloat(String(c.bpm || '').match(/\d+(?:\.\d+)?/)?.[0] || '0');
      if (wantBpm && cbpm && Math.abs(wantBpm - cbpm) <= 2) sc += 5;
      if (!c._deleted) sc += 1;
      return { c, sc };
    });
    scored.sort((a, b) => b.sc - a.sc);
    return scored[0].c;
  }

  // Build compact normal map: songId -> [sdvxId, mask] (bit 1=EXP, 2=MAS, 4=ULT)
  const bySong = {};
  let expCount = 0, mstCount = 0, ultCount = 0;
  for (const [sid, song] of dcNormSongs) {
    const k1 = normTitle(song.title);
    const k2 = looseTitle(song.title);
    const hit = pickBest(byExact.get(k1), song) || pickBest(byLoose.get(k2), song);
    if (!hit) continue;
    const rawId = String(hit.id || '').padStart(5, '0');
    if (!/^\d{5}$/.test(rawId)) continue;
    const lv = hit.levels || {};
    const hasExp = Boolean(lv.exp && !String(lv.exp).startsWith('_'));
    const hasMst = Boolean(lv.mst && !String(lv.mst).startsWith('_'));
    const hasUlt = Boolean(lv.ult && !String(lv.ult).startsWith('_'));
    const mask = (hasExp ? 1 : 0) | (hasMst ? 2 : 0) | (hasUlt ? 4 : 0);
    if (!mask) continue;
    bySong[String(sid)] = [rawId, mask];
    if (hasExp) expCount++;
    if (hasMst) mstCount++;
    if (hasUlt) ultCount++;
  }

  // Build compact WE catalog (strictly charts that actually exist on sdvx.in, i.e. levels doesn't start with '_')
  // Match to dcWeSongs (by title + kanji) and origin dcNormSongs (by title)
  const dcNormByTitle = new Map();
  for (const [sid, s] of dcNormSongs) {
    const k = normTitle(s.title);
    if (!dcNormByTitle.has(k)) dcNormByTitle.set(k, sid);
  }
  const dcWeByKey = new Map();
  const dcWeByTitle = new Map();
  for (const [sid, s] of dcWeSongs) {
    const wd = (s.difficulties || []).find((d) => d.difficulty === 5);
    const k = normTitle(s.title) + '|' + String(wd?.kanji || '');
    dcWeByKey.set(k, sid);
    const kt = normTitle(s.title);
    if (!dcWeByTitle.has(kt)) dcWeByTitle.set(kt, sid);
  }

  const weBySong = {};
  const weList = [];
  const seenWeIds = new Set();
  for (const w of sdvxWe) {
    const rawLv = String(w.levels || '').trim();
    if (!rawLv || rawLv.startsWith('_')) continue; // chart image not uploaded yet on sdvx.in
    const wid = String(w.id || '').trim();
    if (!/^[a-z0-9_-]{1,12}$/i.test(wid) || seenWeIds.has(wid)) continue;
    seenWeIds.add(wid);
    const { kanji, star } = parseKanjiStar(rawLv);
    const tk = normTitle(w.title);
    const dcWeId = dcWeByKey.get(tk + '|' + kanji) || dcWeByTitle.get(tk) || 0;
    const originId = dcNormByTitle.get(tk) || 0;
    const label = kanji + (star ? '☆' + star : '');
    const entry = [
      wid,
      String(w.title || ''),
      String(w.artist || ''),
      label,
      String(w.bpm || ''),
      String(w.designer || ''),
      dcWeId,
      originId,
      w._deleted ? 1 : 0
    ];
    weList.push(entry);
    if (dcWeId && !weBySong[String(dcWeId)]) weBySong[String(dcWeId)] = wid;
  }

  const outPath = path.join(root, 'src/sdvxin-charts151.json');
  const output = {
    source: 'https://sdvx.in/chunithm/',
    generatedAt: new Date().toISOString(),
    stats: {
      dcNormTotal: dcNormSongs.size,
      mappedNorm: Object.keys(bySong).length,
      exp: expCount,
      mst: mstCount,
      ult: ultCount,
      weCharts: weList.length,
      weMappedToCatalog: Object.keys(weBySong).length
    },
    bySong,
    weBySong,
    weList
  };

  const raw = JSON.stringify(output);
  await fs.writeFile(outPath, raw);
  console.log('Wrote src/sdvxin-charts151.json:', Buffer.byteLength(raw), 'bytes', output.stats);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
