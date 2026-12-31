const clamp = (v, lo, hi) => Math.max(lo, Math.min(v, hi));
const normTime = (dt, max) => Math.log1p(clamp(dt, 0, max)) / Math.log1p(max);
const mid = n => (clamp(n.l, 0, 16) + clamp(n.r + 1, 0, 16)) * 0.5;
const sustain = n => (n.kind === 'hold' || n.kind === 'slide') && n.endMs > n.ms;

export function activeNotes(pc) {
  return pc.notes.filter(n => !n.visualOnly && n.requiresContact !== false && n.comboCount !== 0)
    .sort((a,b) => a.ms - b.ms || a.l - b.l || a.id - b.id);
}

export function extractNoteFeatures(pc) {
  const notes = activeNotes(pc), count = notes.length;
  const feats = new Float32Array(count * 24), eventMs = new Float32Array(count);
  const mines = pc.notes.filter(n => n.kind === 'mine').sort((a,b) => a.ms - b.ms);
  const ends = notes.filter(sustain).map(n => n.endMs).sort((a,b) => a-b);
  let left = 0, right = 0, mine = 0, started = 0, ended = 0, cursor = 0;
  for (let i = 0; i < count; i++) {
    const n = notes[i], prev = notes[i-1], next = notes[i+1];
    const {ms, l, r, kind, nodes} = n, x = mid(n), dir = String(n.airDir || '');
    eventMs[i] = ms;
    // Include simultaneous starts, exclude the current sustain and all closed tails.
    while (cursor < count && notes[cursor].ms <= ms) started += +sustain(notes[cursor++]);
    while (ended < ends.length && ends[ended] <= ms) ended++;
    while (left < i && ms - notes[left].ms > 2) left++;
    while (right < count && notes[right].ms - ms <= 2) right++;
    while (mine < mines.length && ms - mines[mine].ms > 80) mine++;
    let near = 0, curve = 0;
    for (let k = mine; k < mines.length && mines[k].ms - ms <= 80; k++) {
      if (mines[k].r + 1 >= l - 1 && mines[k].l <= r + 2) { near = 1; break; }
    }
    for (let j = 1; j < (nodes?.length || 0); j++) curve += Math.abs(mid(nodes[j]) - mid(nodes[j-1]));
    feats.set([
      prev ? normTime(ms - prev.ms, 2000) : 1, next ? normTime(next.ms - ms, 2000) : 1,
      normTime((n.endMs ?? ms) - ms, 4000), clamp(l,0,16)/16, clamp(r+1,0,16)/16,
      x/16, clamp(r-l+1,0,16)/16, +(kind === 'tap'), +!!n.isEx, +(kind === 'hold'),
      +(kind === 'slide'), +(kind === 'flick'), +(kind === 'air'),
      +['airhold','airslide','crush'].includes(kind), +(kind === 'mine'),
      dir.includes('left') ? -1 : dir.includes('right') ? 1 : 0,
      dir.startsWith('down') ? -1 : n.airDir ? 1 : 0,
      (nodes?.length >= 2 ? mid(nodes.at(-1)) : x)/16, clamp(curve,0,32)/16,
      clamp(started-ended-Number(sustain(n)),0,4)/4,
      prev ? clamp((x-mid(prev))/16,-1,1) : 0, next ? clamp((mid(next)-x)/16,-1,1) : 0,
      clamp(right-left,1,4)/4, near
    ], i*24);
  }
  if (!eventMs.every(Number.isFinite) || !feats.every(Number.isFinite)) throw Error('Invalid chart geometry');
  return { notes, feats, eventMs, count };
}
