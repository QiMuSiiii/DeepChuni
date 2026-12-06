import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const root = path.resolve(import.meta.dirname, '..');
const auditDir = 'C:/Users/Cheems/.gemini/antigravity/brain/5a08d48e-911b-4f08-8e24-89ab9271cb80/scratch/audit_sources';

const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const catPath = path.join(root, 'src/catalog-24000.json');
const delPath = path.join(root, 'src/deleted-songs-jp.json');
const histPath = path.join(root, 'src/history-snapshots.json');
const chartlePath = path.join(root, 'src/chartle-slices151.json');
const chartIdxPath = path.join(root, 'src/sdvxin-charts151.json');

const cat = readJson(catPath);
const del = readJson(delPath);
const hist = readJson(histPath);
const chartle = readJson(chartlePath);
const chartIdx = readJson(chartIdxPath);

// Optional external verification snapshots if present (for backfilling 294 deleted charts & 3083 EXP)
const sdvxAll = fs.existsSync(path.join(auditDir, 'sdvxin_all.json')) ? readJson(path.join(auditDir, 'sdvxin_all.json')) : null;
const zetaraku = fs.existsSync(path.join(auditDir, 'zetaraku.json')) ? readJson(path.join(auditDir, 'zetaraku.json')) : null;

// 1. Explicitly verified in-game displayed BPM overrides (cross-checked against CHUNITHM Wiki + Zetaraku + SDVX.in + otoge-db)
const VERIFIED_BPM_OVERRIDES = new Map([
  [594, 210],   // ゴーストルール (JP25 had 137; CHUNITHM Wiki / Zetaraku / SDVX.in / chunirec = 210)
  [2072, 180],  // 妖怪ですから (JP25 had 120; CHUNITHM Wiki / Zetaraku / SDVX.in = 180)
  [3070, 181],  // ふたりのスタートボタン (JP25 had 0; otoge-db / Zetaraku / SDVX.in = 181)
  [3071, 270],  // Amusing Flavor (JP25 had 0; otoge-db / Zetaraku / SDVX.in = 270)
  [904, 132],   // お願いマッスル (deleted; had 0; Zetaraku / SDVX.in = 132)
  [907, 175],   // 五等分の気持ち (deleted; had 0; Zetaraku / SDVX.in = 175)
  [963, 141],   // チャージマン研！ (deleted; had 0; Zetaraku / SDVX.in = 141)
  [1053, 155],  // もってけ!セーラーふく (deleted; had 0; CHUNITHM Wiki / Zetaraku = 155)
  [2076, 150],  // FIRE BIRD (deleted; had 80; CHUNITHM Wiki / Zetaraku / SDVX.in = 150)
  [2095, 154],  // 天空カフェテリア (deleted; had 153; CHUNITHM Wiki / Zetaraku / SDVX.in = 154)
  [2141, 164],  // 永遠のAria (deleted; had 162; CHUNITHM Wiki / Zetaraku / SDVX.in = 164)
  [2142, 170],  // うまぴょい伝説 (deleted; had 0; Zetaraku / SDVX.in = 170)
]);

// 2. Explicitly verified broken/truncated/placeholder note_designer fixes (key = `${songId}:${difficulty}`)
const VERIFIED_DESIGNER_FIXES = new Map([
  ['37:3', 'START”ＡＩＲ”'],                              // 鳥の詩 MAS (was "11.3")
  ['105:3', '【自称】きれいなはっぴー'],                      // overcome MAS (was truncated "【自称")
  ['471:3', '【暴龍天】dj TAKANASHI'],                       // 極圏 MAS (was truncated "【暴龍天")
  ['787:3', '【Fires】 Gt:ミストルティン Dr:すきやき'],         // GIGA DRIVE MAS (was truncated "【Fires")
  ['974:3', '【せーい】Techno Kitchen【いぇーい!!】'],         // みんな Happy!! MAS (was truncated "【せーい")
  ['1039:3', 'ミストルティン@401円(税込)'],                    // 恋はりんりん☆あーりんベル MAS (mismatched paren in CN)
  ['1040:3', '【HARMONY奏でよう】Redarrow'],                  // LINK LINK FEVER!!! MAS (was truncated "【HARMONY奏でよう")
  ['2132:3', '【CHUNITHM】小鳥遊さん【本店だよ！！】'],          // ぽっぴっぽー MAS (was truncated "【CHUNITHM")
  ['2945:2', 'そらいろカリン'],                               // 無敵的ハピネス！(SOS団5人Ver.) EXP (was "?")
  ['2946:2', 'みぞれヤナギ'],                                 // Chasing destiny EXP (was "?")
  ['2947:2', 'ロシェ＠ペンギン'],                              // Colorful Starting Line EXP (was "?")
  ['2955:2', 'ロシェ＠ペンギン'],                              // Future Refrain EXP (was "?")
  ['3051:2', 'サファ太'],                                     // JACKY [Remix] EXP (was "?")
  ['3051:3', 'JACKY LEMON'],                                 // JACKY [Remix] MAS (was "?")
  ['3067:2', 'じゃこレモン'],                                  // さっきゅんライト（2025） EXP (was "?")
]);

// 3. Build canonical BPM map from JP 25000 (verified in-game BPMs) + deleted-songs-jp + VERIFIED_BPM_OVERRIDES
const snap25 = JSON.parse(zlib.gunzipSync(Buffer.from(hist['25000'].gzip, 'base64')).toString('utf8'));
const canonicalBpm = new Map();
for (const s of del.songs || []) {
  if (s.id < 8000 && Number(s.bpm) > 0) canonicalBpm.set(s.id, Number(s.bpm));
}
for (const s of snap25.songs || []) {
  if (s.id < 8000 && Number(s.bpm) > 0) canonicalBpm.set(s.id, Number(s.bpm));
}
for (const [id, bpm] of VERIFIED_BPM_OVERRIDES.entries()) {
  canonicalBpm.set(id, bpm);
}

// Canonical WE BPM map (derived from base song's canonical BPM when origin_id matches, plus JP 25000 WE BPMs)
const canonicalWeBpm = new Map();
for (const we of snap25.worldsEndSongs || []) {
  const originId = we.difficulties?.[0]?.origin_id;
  if (originId && canonicalBpm.has(originId)) canonicalWeBpm.set(we.id, canonicalBpm.get(originId));
  else if (Number(we.bpm) > 0) canonicalWeBpm.set(we.id, Number(we.bpm));
}

// 4. Canonical note fixes for active songs (JP25 authoritative notes for 2477:1, 2630:2, 2741:0; Zetaraku for 3083:2)
const canonicalNotesFix = new Map();
for (const [sid, diff] of [[2477, 1], [2630, 2], [2741, 0]]) {
  const s = snap25.songs.find((x) => x.id === sid);
  const d = s?.difficulties?.find((x) => x.difficulty === diff);
  if (d?.notes?.total) canonicalNotesFix.set(`${sid}:${diff}`, { ...d.notes });
}
if (zetaraku?.songs) {
  const z3083 = zetaraku.songs.find((x) => x.title === 'Zitronectar');
  const zExp = z3083?.sheets?.find((sh) => sh.difficulty === 'expert');
  if (zExp?.noteCounts?.total) {
    const nc = zExp.noteCounts;
    const notesObj = { total: Number(nc.total) };
    for (const k of ['tap', 'hold', 'slide', 'air', 'flick']) {
      if (nc[k] != null) notesObj[k] = Number(nc[k]);
    }
    canonicalNotesFix.set('3083:2', notesObj);
  }
}

// Helper to apply canonical BPM, designer fixes, and note fixes to any song array
const stats = {
  catBpmFixed: 0, catWeBpmFixed: 0, catDesignerFixed: 0, catNotesFixed: 0,
  delBpmFixed: 0, delNotesFilled: 0, delDesignerFilled: 0,
  histSnapshotsUpdated: 0, histBpmFixed: 0, histWeBpmFixed: 0, histDesignerFixed: 0, histNotesFixed: 0,
  chartleBpmFixed: 0,
  catBpmSamples: [],
};

function repairSongList(list, bucket) {
  let changed = false;
  for (const s of list || []) {
    if (s.id >= 8000) {
      const originId = s.difficulties?.[0]?.origin_id;
      const targetWeBpm = canonicalWeBpm.get(s.id) || (originId ? canonicalBpm.get(originId) : null);
      if (targetWeBpm && Number(s.bpm || 0) !== targetWeBpm) {
        s.bpm = targetWeBpm;
        changed = true;
        stats[`${bucket}WeBpmFixed`]++;
      }
      continue;
    }
    const targetBpm = canonicalBpm.get(s.id);
    if (targetBpm && Number(s.bpm || 0) !== targetBpm) {
      if (bucket === 'cat') stats.catBpmSamples.push({ id: s.id, title: s.title, from: s.bpm, to: targetBpm });
      s.bpm = targetBpm;
      changed = true;
      stats[`${bucket}BpmFixed`]++;
    }
    for (const d of s.difficulties || []) {
      const key = `${s.id}:${d.difficulty}`;
      const fixDes = VERIFIED_DESIGNER_FIXES.get(key);
      if (fixDes && d.note_designer !== fixDes) {
        d.note_designer = fixDes;
        changed = true;
        stats[`${bucket}DesignerFixed`]++;
      }
      const fixNotes = canonicalNotesFix.get(key);
      if (fixNotes && (!d.notes?.total || Number(d.notes.total) !== Number(fixNotes.total))) {
        d.notes = { ...fixNotes };
        changed = true;
        stats[`${bucket}NotesFixed`]++;
      }
    }
  }
  return changed;
}

// A. Repair src/catalog-24000.json
repairSongList(cat.songs, 'cat');
fs.writeFileSync(catPath, JSON.stringify(cat, null, 2) + '\n');

// B. Repair src/deleted-songs-jp.json (BPM + backfill 294 missing EXP/MAS/ULT notes & designers from SDVX.in)
const sdvxById = new Map();
const sdvxByTitle = new Map();
const normStr = (s) => String(s || '').normalize('NFKC').toLowerCase().replace(/[\s\u3000]+/g, '').replace(/[’'`´‘]/g, "'").replace(/[“”"]/g, '"').replace(/[‐‑‒–—―−-]/g, '-').replace(/[～〜~]/g, '~');
if (sdvxAll?.norm) {
  for (const it of sdvxAll.norm) {
    if (it.id && (!sdvxById.has(it.id) || (sdvxById.get(it.id)._deleted && !it._deleted))) sdvxById.set(it.id, it);
    const k = normStr(it.title);
    (sdvxByTitle.get(k) || (sdvxByTitle.set(k, []), sdvxByTitle.get(k))).push(it);
  }
}

for (const s of del.songs || []) {
  const targetBpm = canonicalBpm.get(s.id);
  if (targetBpm && Number(s.bpm || 0) !== targetBpm) {
    s.bpm = targetBpm;
    stats.delBpmFixed++;
  }
  const mapped = chartIdx.bySong[s.id];
  const sv = (mapped && sdvxById.get(mapped[0]))
    || (() => {
      const cands = sdvxByTitle.get(normStr(s.title)) || [];
      return cands.length === 1 ? cands[0] : (cands.find((c) => normStr(c.artist) === normStr(s.artist)) || cands[0] || null);
    })();
  if (sv) {
    for (const d of s.difficulties || []) {
      const part = d.difficulty === 2 ? 'exp' : d.difficulty === 3 ? 'mst' : d.difficulty === 4 ? 'ult' : null;
      if (!part) continue;
      if (!d.notes?.total && sv[part]) {
        const parsed = {};
        for (const k of ['tap', 'hold', 'slide', 'air', 'flick']) {
          if (sv[part][k] != null && /^\d+$/.test(String(sv[part][k]))) parsed[k] = Number(sv[part][k]);
        }
        if (['tap', 'hold', 'slide', 'air'].every((k) => k in parsed)) {
          const total = Object.values(parsed).reduce((a, b) => a + b, 0);
          if (total > 0) {
            d.notes = { total, ...parsed };
            stats.delNotesFilled++;
          }
        }
      }
      if ((!d.note_designer || !String(d.note_designer).trim()) && sv.designer?.[part]) {
        d.note_designer = String(sv.designer[part]).trim();
        stats.delDesignerFilled++;
      }
    }
  }
}
fs.writeFileSync(delPath, JSON.stringify(del, null, 2) + '\n');

// C. Repair ALL 14 gzipped snapshots inside src/history-snapshots.json
for (const [ver, snap] of Object.entries(hist)) {
  if (!snap?.gzip) continue;
  const parsed = JSON.parse(zlib.gunzipSync(Buffer.from(snap.gzip, 'base64')).toString('utf8'));
  const c1 = repairSongList(parsed.songs, 'hist');
  const c2 = repairSongList(parsed.worldsEndSongs, 'hist');
  if (c1 || c2) {
    snap.gzip = zlib.gzipSync(JSON.stringify(parsed), { level: 9 }).toString('base64');
    stats.histSnapshotsUpdated++;
  }
}
fs.writeFileSync(histPath, JSON.stringify(hist) + '\n');

// D. Repair embedded BPM in src/chartle-slices151.json
for (const sl of chartle.slices || []) {
  const targetBpm = canonicalBpm.get(Number(sl.songId));
  if (targetBpm && Number(sl.bpm || 0) !== targetBpm) {
    sl.bpm = targetBpm;
    stats.chartleBpmFixed++;
  }
}
fs.writeFileSync(chartlePath, JSON.stringify(chartle) + '\n');

console.log(JSON.stringify({
  ...stats,
  catBpmSamplesCount: stats.catBpmSamples.length,
  catBpmSamplesFirst20: stats.catBpmSamples.slice(0, 20),
  has978: stats.catBpmSamples.find((x) => x.id === 978),
  has1035: stats.catBpmSamples.find((x) => x.id === 1035),
}, null, 2));
