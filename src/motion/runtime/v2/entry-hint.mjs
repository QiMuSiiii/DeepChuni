// Optional hint inside detectSweep's already recognized tail branch.
// Pass only the visible rows and history. null leaves the original choice intact.
export function entryHint(rows, i, run, beat, continued, preferred) {
  if (continued || !['L', 'R'].includes(preferred) || !i || run.length < 5) return null;
  const pre = rows[i - 1], start = run[0], end = run.at(-1);
  const lead = preferred, support = lead === 'L' ? 'R' : 'L';
  const sign = lead === 'L' ? 1 : -1;
  const yellow = j => j.n.kind === 'tap' && j.n.isEx;
  const up = (row, j) => row.as.length === 1 && !row.as[0].sustain &&
    row.as[0].n.kind === 'air' && row.as[0].n.airDir === 'up' &&
    row.as[0].n.parentId === j.n.id;
  if (!beat || beat !== rows[i + run.length] || !(beat.t <= start.t + Math.min(start.read, 510)) ||
      beat.js.length !== 1 || !yellow(beat.js[0]) || beat.as.length ||
      beat.js[0].fixed || !up(rows[i + run.length - 1], end) ||
      rows[i + run.length - 1].as[0].fixed) return null;
  const gap = start.t - pre.t;
  if (gap < 200 || gap > 320 || pre.js.length !== 2 || !pre.js.every(yellow)) return null;
  const a = pre.js.find(j => j.h === lead), b = pre.js.find(j => j.h === support);
  if (!a || !b || !up(pre, a) || pre.as[0].h !== lead ||
      sign * (b.x - a.x) < 5 || Math.abs(start.x - a.x) >= Math.abs(start.x - b.x) ||
      sign * (beat.js[0].x - end.x) >= 0) return null;
  // Reject occupied approaches, including a rail ending on the pickup.
  if (rows.slice(0, i).some(r => [...r.js, ...r.as].some(j =>
      (j.sustain || ['airhold','airslide','hold','slide'].includes(j.n.kind)) &&
      j.n.endMs >= pre.t))) return null;
  for (const [k, j] of run.entries()) {
    const row = rows[i + k], p = run[k - 1];
    if (row.js.length !== 1 || row.js[0] !== j || j.n.kind !== 'tap' || j.n.isEx ||
        j.fixed || row.held.length || (j !== end && row.as.length) ||
        (p && (sign * (j.x - p.x) <= 0 ||
          (sign > 0 ? j.n.l !== p.n.r + 1 : j.n.r + 1 !== p.n.l)))) return null;
  }
  return lead;
}
