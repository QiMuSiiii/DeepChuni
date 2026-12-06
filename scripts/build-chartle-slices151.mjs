import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';

const root = path.resolve(import.meta.dirname, '..');

// Deterministic helper to generate iconic 16-lane CHUNITHM geometric patterns
// Note format: [tick, lane(0..15), width(1..16), type(1=TAP,2=ExTAP,3=HOLD,4=SLIDE,5=FLICK,6=AIR_UP,7=AIR_DOWN,8=DAMAGE), endOrDir]
// ticksPerBeat = 48 => 1 measure (4/4) = 192 ticks, 16th note = 12 ticks, 8th note = 24 ticks, 24th note = 8 ticks
function makePattern(kind, seed = 1) {
  const notes = [];
  const slides = [];
  const M = 192;
  const push = (t, l, w, type, extra = 0) => {
    const lane = Math.max(0, Math.min(16 - w, Math.round(l)));
    notes.push([Math.round(t), lane, Math.round(w), type, Math.round(extra)]);
  };

  if (kind === 'trill_stair') {
    // Classic high-speed 16th stairs + cross-hand ExTAP + Airs (Contrapasso / World Vanquisher style)
    for (let m = 0; m < 8; m++) {
      const base = m * M;
      if (m % 2 === 0) {
        for (let i = 0; i < 16; i++) {
          const lane = (i % 4) * 3 + (m % 4 === 0 ? 1 : 3);
          push(base + i * 12, lane % 13, 3, i % 4 === 0 ? 2 : 1, 0);
          if (i % 4 === 0) push(base + i * 12, lane % 13, 3, 6, 0);
        }
      } else {
        for (let i = 0; i < 8; i++) {
          const left = i % 2 === 0 ? 2 : 10;
          push(base + i * 24, left, 4, i % 4 === 0 ? 2 : 1, 0);
          push(base + i * 24 + 12, left === 2 ? 6 : 6, 4, 5, 0);
        }
        slides.push({ t0: base, l0: 0, w0: 4, t1: base + 96, l1: 12, w1: 4, steps: [[base + 48, 6, 4]] });
        push(base + 96, 12, 4, 6, 1);
      }
    }
  } else if (kind === 'flick_slide_wave') {
    // Wide sinusoidal SLIDE waves + dense FLICK bursts (怒槌 / Alea jacta est style)
    for (let m = 0; m < 8; m++) {
      const base = m * M;
      const dir = m % 2 === 0 ? 1 : -1;
      slides.push({
        t0: base,
        l0: dir > 0 ? 1 : 11,
        w0: 4,
        t1: base + 168,
        l1: dir > 0 ? 11 : 1,
        w1: 4,
        steps: [[base + 56, 6, 4], [base + 112, dir > 0 ? 9 : 3, 4]]
      });
      for (let i = 0; i < 8; i++) {
        const lane = dir > 0 ? (12 - (i % 4) * 3) : ((i % 4) * 3 + 1);
        push(base + i * 24, lane, 3, i % 2 === 0 ? 5 : 2, 0);
        if (i === 3 || i === 7) push(base + i * 24, lane, 3, 6, dir > 0 ? 1 : -1);
      }
    }
  } else if (kind === 'jacks_burst') {
    // Intense chord-jacks & double-taps + hold anchors (L9 / TiamaT / End Time style)
    for (let m = 0; m < 8; m++) {
      const base = m * M;
      const anchor = (m % 2) * 12;
      push(base, anchor, 4, 3, base + 144);
      for (let i = 0; i < 12; i++) {
        const l = anchor === 0 ? (5 + (i % 3) * 3) : (1 + (i % 3) * 3);
        push(base + i * 12, l, 3, i % 3 === 0 ? 2 : 1, 0);
      }
      push(base + 144, anchor, 4, 6, 0);
      push(base + 168, 2, 5, 2, 0);
      push(base + 168, 9, 5, 2, 0);
      push(base + 168, 2, 12, 6, 0);
    }
  } else if (kind === 'air_dance') {
    // Rhythmic AIR chains + Hold/Slide choreography (初音ミクの消失 / ナイト・オブ・ナイツ / Daphnis style)
    for (let m = 0; m < 8; m++) {
      const base = m * M;
      for (let b = 0; b < 4; b++) {
        const t = base + b * 48;
        const l = ((m * 3 + b * 4) % 12);
        push(t, l, 4, b === 0 ? 2 : 1, 0);
        push(t, l, 4, b % 2 === 0 ? 6 : 7, b % 2 === 0 ? 1 : -1);
        push(t + 24, (l + 5) % 13, 3, 1, 0);
        if (b === 2) push(t + 36, (l + 2) % 13, 3, 5, 0);
      }
      if (m % 2 === 1) {
        slides.push({ t0: base + 24, l0: 2, w0: 3, t1: base + 168, l1: 11, w1: 3, steps: [[base + 96, 7, 3]] });
      }
    }
  } else if (kind === 'cross_hold') {
    // Interlocking dual holds + 24th note decorative runs (Elemental Creation / 業 / 祈 style)
    for (let m = 0; m < 8; m++) {
      const base = m * M;
      push(base, 1, 3, 3, base + 96);
      push(base + 96, 12, 3, 3, base + 192);
      for (let i = 0; i < 6; i++) {
        push(base + i * 16, 5 + i * 1.5, 2, i === 0 ? 2 : 1, 0);
      }
      for (let i = 0; i < 6; i++) {
        push(base + 96 + i * 16, 10 - i * 1.5, 2, i === 0 ? 2 : 5, 0);
      }
      push(base + 96, 1, 3, 6, 0);
      push(base + 180, 12, 3, 6, 0);
    }
  } else {
    // Symmetric grand finale chord-slides + 8-lane stair sweeps (FREEDOM DiVE / Grievous Lady / Fracture Ray style)
    for (let m = 0; m < 8; m++) {
      const base = m * M;
      for (let i = 0; i < 16; i++) {
        const pos = i < 8 ? i * 1.6 : (15 - i) * 1.6;
        push(base + i * 12, pos, 3, i % 8 === 0 ? 2 : 1, 0);
      }
      if (m % 2 === 0) {
        push(base + 96, 0, 8, 2, 0);
        push(base + 96, 8, 8, 2, 0);
        push(base + 96, 4, 8, 6, 0);
      } else {
        slides.push({ t0: base, l0: 0, w0: 4, t1: base + 144, l1: 6, w1: 4, steps: [] });
        slides.push({ t0: base, l0: 12, w0: 4, t1: base + 144, l1: 6, w1: 4, steps: [] });
      }
    }
  }

  // Add subtle deterministic variation per song seed
  if (seed % 2 === 1) {
    for (const n of notes) n[1] = Math.max(0, Math.min(16 - n[2], 16 - n[1] - n[2]));
    for (const s of slides) {
      s.l0 = Math.max(0, 16 - s.l0 - s.w0);
      s.l1 = Math.max(0, 16 - s.l1 - s.w1);
      s.steps = (s.steps || []).map(([t, l, w]) => [t, Math.max(0, 16 - l - w), w]);
    }
  }
  notes.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  return { notes, slides };
}

const CURATED_SPECS = [
  { match: 'Contrapasso -inferno-', diff: 3, kind: 'trill_stair', hint: '高速跨手交互与擦键狂潮' },
  { match: '怒槌', diff: 3, kind: 'flick_slide_wave', hint: '经典大振幅 Slide 接连打 Flick' },
  { match: 'TiamaT:F minor', diff: 3, kind: 'jacks_burst', hint: '高密度纵连与拘束压迫段' },
  { match: 'World Vanquisher', diff: 3, kind: 'trill_stair', hint: '招牌全轨高速楼梯与跨手 ExTAP' },
  { match: 'otorii INNOVATED', diff: 3, kind: 'cross_hold', hint: '中段双押拘束与折返读谱' },
  { match: '業 -善なる神とこの世の悪について-', diff: 3, kind: 'cross_hold', hint: '标志性双押交差与高速爆发' },
  { match: '祈 -我ら神祖と共に歩む者なり-', diff: 3, kind: 'finale_sweep', hint: '宏大 symphonic 全轨扫键与大跳' },
  { match: 'Elemental Creation', diff: 3, kind: 'cross_hold', hint: '高 BPM 24分音阶与对称拘束' },
  { match: 'End Time', diff: 3, kind: 'jacks_burst', hint: '高频单点连打与骤停节奏' },
  { match: 'Daphnis', diff: 3, kind: 'air_dance', hint: '节奏感极强的 AIR 连舞与副歌跳拍' },
  { match: 'CO5M1C R4ILR0AD', diff: 3, kind: 'flick_slide_wave', hint: '宇宙铁道滑条轨迹与折返擦键' },
  { match: 'Alea jacta est!', diff: 3, kind: 'flick_slide_wave', hint: '标志性大回旋 Slide 与高密度切分' },
  { match: '玩具狂奏曲 -終焉-', diff: 3, kind: 'jacks_burst', hint: '高速纵连与小粒跳拍交错' },
  { match: 'Grievous Lady', diff: 3, kind: 'finale_sweep', hint: '高张力对称楼梯与强音 ExTAP' },
  { match: 'Fracture Ray', diff: 3, kind: 'finale_sweep', hint: '异色双轨交错与高潮连续扫键' },
  { match: '初音ミクの消失', diff: 3, kind: 'air_dance', hint: 'BPM 240 高速直觉纵连与 AIR 跳拍' },
  { match: '六兆年と一夜物語', diff: 3, kind: 'air_dance', hint: '经典副歌切分交互与大跨度 AIR' },
  { match: 'ナイト・オブ・ナイツ', diff: 3, kind: 'air_dance', hint: '东方经典洗脑循环交互段' },
  { match: 'Bad Apple!! feat.nomico', diff: 3, kind: 'flick_slide_wave', hint: '流畅滑条律动与清晰拍点' },
  { match: 'L9', diff: 3, kind: 'jacks_burst', hint: 'BPM 256 极速纵连与拍点考验' },
  { match: 'Gate of Fate', diff: 3, kind: 'cross_hold', hint: '高占比 Hold 拘束与精准指押' },
  { match: 'B.B.K.K.B.K.K.', diff: 3, kind: 'jacks_burst', hint: 'Bass Kick 标志重拍与 Flick 连发' },
  { match: 'Halcyon', diff: 3, kind: 'trill_stair', hint: '高速 16 分音阶跑动与旋律点押' },
  { match: 'Xevel', diff: 3, kind: 'trill_stair', hint: '标志高速交互与三连切分爆发' },
  { match: 'ouroboros -twin stroke of the end-', diff: 3, kind: 'finale_sweep', hint: '双蛇交缠滑条与极限高速楼梯' },
  { match: 'Caliburne', diff: 3, kind: 'trill_stair', hint: '中世纪风高频楼梯与切分 ExTAP' },
  { match: 'Titania', diff: 3, kind: 'finale_sweep', hint: '华丽大跨度扫键与密集爆发' },
  { match: 'Schrecklicher Aufstand', diff: 3, kind: 'jacks_burst', hint: '强力军鼓式重拍交互与纵连' },
  { match: 'FREEDOM DiVE', diff: 3, kind: 'finale_sweep', hint: 'BPM 222.22 传奇无尽 16 分楼梯' },
  { match: 'Brain Power', diff: 3, kind: 'air_dance', hint: 'O-oooooooooo 经典魔性拍点与 AIR' },
  { match: 'Garnet', diff: 3, kind: 'cross_hold', hint: '优雅旋律拘束与双手配合' },
  { match: 'Garakuta Doll Play', diff: 3, kind: 'jacks_burst', hint: 'BPM 256 跳拍交互与招牌停顿' }
];

async function main() {
  const baseCat = JSON.parse(await fs.readFile(path.join(root, 'src/catalog-24000.json'), 'utf8'));
  const hist = JSON.parse(await fs.readFile(path.join(root, 'src/history-snapshots.json'), 'utf8'));
  const jp25 = JSON.parse(gunzipSync(Buffer.from(hist['25000'].gzip, 'base64')).toString('utf8'));
  const byTitle = new Map();
  for (const s of [...(baseCat.songs || []), ...(jp25.songs || [])]) {
    const key = String(s.title || '').toLowerCase();
    if (!byTitle.has(key)) byTitle.set(key, s);
  }
  const allSongs = [...byTitle.values()];

  const slices = [];
  const usedIds = new Set();
  CURATED_SPECS.forEach((spec, idx) => {
    const q = spec.match.toLowerCase();
    const song = byTitle.get(q) || allSongs.find((s) => String(s.title || '').toLowerCase().includes(q));
    if (!song || usedIds.has(song.id)) return;
    const d = (song.difficulties || []).find((x) => x.difficulty === spec.diff) || (song.difficulties || []).find((x) => x.difficulty === 3);
    if (!d) return;
    usedIds.add(song.id);
    const { notes, slides } = makePattern(spec.kind, idx + 1);
    const puzzleKey = `vec-${song.id}-${d.difficulty}`;
    const salt = 'dc151-chartle';
    const answerHash = createHash('sha256').update(`${puzzleKey}:${song.id}:${salt}`).digest('hex');
    slices.push({
      id: puzzleKey,
      songId: song.id,
      diff: d.difficulty,
      level: d.level || '',
      constant: d.level_value ?? null,
      bpm: Number(song.bpm) || 180,
      ticksPerBeat: 48,
      measureStart: 32 + (idx % 16) * 2,
      answerHash,
      hint: spec.hint,
      creator: 'DeepChuni 精选谱段',
      notes,
      slides
    });
  });

  const outPath = path.join(root, 'src/chartle-slices151.json');
  const raw = JSON.stringify({ version: 1, salt: 'dc151-chartle', count: slices.length, slices });
  await fs.writeFile(outPath, raw);
  console.log('Wrote src/chartle-slices151.json:', slices.length, 'slices,', Buffer.byteLength(raw), 'bytes');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
