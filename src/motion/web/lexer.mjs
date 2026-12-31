/**
 * DeepChuni Chart Feel Lab — High-Precision lxchu/1 AST, Millisecond Timeline & True Combo Compiler
 * Pure ES Module, zero external dependencies, < 2 ms per chart.
 *
 * Resolution constants:
 * - 384 ticks = 1 measure in 4/4
 * - 96 ticks  = 1 quarter note (1 beat)
 * - deltaMs   = (deltaTick / 96) * (60000 / BPM) = deltaTick * (625 / BPM)
 *
 * Dual-Contract Output (Round 2 Upgraded):
 * - Full `lxchu/1` structured AST & timeline (`timeline`, `objects`, `combo`, `resolution`, `judgeEvents`)
 * - Direct `CONTRACT.md` & Round 2 Normalized Chart IR (`ParsedChart`: `blindId`, `durationMs`,
 *   `physicalStartTick`, `physicalEndTick`, `physicalStartMs`, `physicalEndMs`, `physicalDurationMs`,
 *   `activePlayDurationMs`, `totalCombo`, `bpms`, `beats`, `measures`, `speedEvents`, `visualSegments`,
 *   `notes`, `judgments`, `slaHints`, `tickToMs`, `bpmAt`, `tickToMeasure`, `visualAtTick`, `visualAtMs`)
 */

export const TICKS_PER_QUARTER = 96;
export const TICKS_PER_WHOLE = 384;

const VALID_EX_DIRS = new Set([
  'up',
  'down',
  'center',
  'lside',
  'rside',
  'both',
  'lcircle',
  'rcircle',
]);

const VALID_AIR_DIRS = new Set([
  'up',
  'down',
  'upleft',
  'upright',
  'downleft',
  'downright',
]);

const VALID_COLORS = new Set([
  'cyan',
  'aqua',
  'orange',
  'red',
  'yellow',
  'green',
  'blue',
  'purple',
  'lime',
  'violet',
  'pink',
  'black',
  'gray',
  'darkgreen',
  'white',
  'magenta',
]);

/**
 * Parse a CHUNITHM 16-subdivision lane token (`0..15`, or extended off-field coordinates like `-13-2`, `-16--1`).
 * Lane `0` has `l=0, r=0, w=1, center=0`; full width `0-15` has `l=0, r=15, w=16, center=7.5` (arcade midline = 7.5).
 */
export function parseLaneSpec(token) {
  const len = token.length;
  if (len === 0) {
    throw new SyntaxError('Empty lane token');
  }

  // Find range separator '-' that is NOT a leading minus sign at index 0
  let sepIdx = -1;
  for (let i = 1; i < len; i++) {
    if (token.charCodeAt(i) === 45 /* '-' */) {
      sepIdx = i;
      break;
    }
  }

  let l;
  let r;
  if (sepIdx === -1) {
    l = Number(token);
    r = l;
  } else {
    l = Number(token.slice(0, sepIdx));
    r = Number(token.slice(sepIdx + 1));
  }

  if (!Number.isFinite(l) || !Number.isFinite(r)) {
    throw new SyntaxError(`Invalid lane token: "${token}"`);
  }
  if (r < l) {
    const tmp = l;
    l = r;
    r = tmp;
  }

  const w = r - l + 1;
  const center = (l + r) * 0.5;
  return { l, r, w, center };
}

function parseTickRange(token) {
  const dotIdx = token.indexOf('..');
  if (dotIdx <= 0) {
    throw new SyntaxError(`Invalid tick range token: "${token}"`);
  }
  const startTick = Number(token.slice(0, dotIdx));
  const endTick = Number(token.slice(dotIdx + 2));
  if (!Number.isFinite(startTick) || !Number.isFinite(endTick)) {
    throw new SyntaxError(`Non-numeric tick range token: "${token}"`);
  }
  return { startTick, endTick };
}

function parseModifierTickOrRange(token) {
  const dotIdx = token.indexOf('..');
  if (dotIdx === -1) {
    if (token.length === 0) {
      throw new SyntaxError('Empty modifier tick token');
    }
    const startTick = Number(token);
    if (!Number.isFinite(startTick)) {
      throw new SyntaxError(`Non-numeric modifier tick token: "${token}"`);
    }
    return { startTick, endTick: startTick, openEnded: true };
  }
  const { startTick, endTick } = parseTickRange(token);
  if (endTick < startTick) {
    throw new SyntaxError(`Reversed modifier tick range "${token}" (${endTick} < ${startTick})`);
  }
  return { startTick, endTick, openEnded: false };
}

/**
 * Piecewise-linear geometry interpolation in ticks across consecutive path knots (`slide` / `airslide` / `crush`).
 * Both sharp (`->`) and curve (`~>`) knots pass through written control coordinates `(l, r, h)`.
 */
/**
 * Fast in-place / zero-allocation path geometry evaluator across consecutive knots (`slide` / `airslide` / `crush`).
 * Writes `{ l, r, w, center, height }` into `out` and returns `out`.
 */
const _sharedGeo = { l: 0, r: 0, w: 0, center: 0, height: 0 };

function evalPathAtTickInto(pts, tick, defaultHeight, out) {
  const n = pts.length;
  if (n === 0) {
    out.l = 0;
    out.r = 15;
    out.w = 16;
    out.center = 7.5;
    out.height = defaultHeight;
    return out;
  }
  if (n === 1 || (tick <= pts[0].tick && (tick < pts[0].tick || pts[1].tick > pts[0].tick))) {
    const p0 = pts[0];
    const l = p0.l;
    const r = p0.r;
    out.l = l;
    out.r = r;
    out.w = r - l + 1;
    out.center = (l + r) * 0.5;
    out.height = p0.h !== undefined ? p0.h : defaultHeight;
    return out;
  }
  if (tick >= pts[n - 1].tick) {
    const pn = pts[n - 1];
    const l = pn.l;
    const r = pn.r;
    out.l = l;
    out.r = r;
    out.w = r - l + 1;
    out.center = (l + r) * 0.5;
    out.height = pn.h !== undefined ? pn.h : defaultHeight;
    return out;
  }

  let k = 0;
  if (n <= 8) {
    while (k < n - 2 && pts[k + 1].tick <= tick) {
      k++;
    }
  } else {
    let lo = 0;
    let hi = n - 2;
    while (lo <= hi) {
      const mid = (lo + hi) >>> 1;
      if (pts[mid].tick <= tick) {
        k = mid;
        lo = mid + 1;
      } else {
        hi = mid - 1;
      }
    }
  }

  const a = pts[k];
  const b = pts[k + 1];
  const span = b.tick - a.tick;
  if (span <= 0 || tick === a.tick) {
    const node = span <= 0 ? b : a;
    const l = node.l;
    const r = node.r;
    out.l = l;
    out.r = r;
    out.w = r - l + 1;
    out.center = (l + r) * 0.5;
    out.height = node.h !== undefined ? node.h : defaultHeight;
    return out;
  }

  const alpha = (tick - a.tick) / span;
  const l = a.l + (b.l - a.l) * alpha;
  const r = a.r + (b.r - a.r) * alpha;
  const ah = a.h !== undefined ? a.h : defaultHeight;
  const bh = b.h !== undefined ? b.h : defaultHeight;
  out.l = l;
  out.r = r;
  out.w = r - l + 1;
  out.center = (l + r) * 0.5;
  out.height = ah + (bh - ah) * alpha;
  return out;
}

export function interpolatePathAtTick(pts, tick, defaultHeight = 0) {
  return evalPathAtTickInto(pts, tick, defaultHeight, {
    l: 0,
    r: 0,
    w: 0,
    center: 0,
    height: 0,
  });
}

function parseHeightToken(token) {
  if (!token || token.charCodeAt(0) !== 104 /* 'h' */) {
    throw new SyntaxError(`Invalid height token: "${token}"`);
  }
  const h = Number(token.slice(1));
  if (!Number.isFinite(h)) {
    throw new SyntaxError(`Non-numeric height token: "${token}"`);
  }
  return h;
}

/**
 * CHUNITHM official c2s hold/slide/airhold/airslide tick quantization step for a given BPM.
 * Base step = 48 ticks (1/8 note) for BPM in [120, 240).
 * Doubles every octave >= 240, halves every octave < 120.
 */
export function comboStepForBpm(bpm) {
  if (!(bpm > 0) || !Number.isFinite(bpm)) return 48;
  let step = 48;
  while (bpm >= 240 * (step / 48)) {
    step *= 2;
  }
  while (bpm < 120 * (step / 48) && step > 1) {
    step = Math.floor(step / 2);
  }
  return step > 1 ? step : 1;
}

/**
 * Build piecewise-linear BPM timeline functions (`bpmAt`, `tickToMs`, `msToTick`) using binary search.
 */
function buildBpmTimeline(rawBpmEvents) {
  const sorted = rawBpmEvents.slice().sort((a, b) => a.tick - b.tick);
  const segments = [];

  if (sorted.length === 0 || sorted[0].tick > 0) {
    const fallbackBpm = sorted.length > 0 ? sorted[0].bpm : 120;
    segments.push({ tick: 0, bpm: fallbackBpm, ms: 0, msPerTick: 625 / fallbackBpm });
  }

  for (let i = 0; i < sorted.length; i++) {
    const ev = sorted[i];
    if (!(ev.bpm > 0) || !Number.isFinite(ev.bpm)) {
      throw new SyntaxError(`Invalid BPM value ${ev.bpm} at tick ${ev.tick}`);
    }
    if (segments.length > 0 && segments[segments.length - 1].tick === ev.tick) {
      segments[segments.length - 1].bpm = ev.bpm;
      segments[segments.length - 1].msPerTick = 625 / ev.bpm;
    } else if (segments.length === 0) {
      segments.push({ tick: ev.tick, bpm: ev.bpm, ms: 0, msPerTick: 625 / ev.bpm });
    } else {
      const prev = segments[segments.length - 1];
      const ms = prev.ms + (ev.tick - prev.tick) * prev.msPerTick;
      segments.push({ tick: ev.tick, bpm: ev.bpm, ms, msPerTick: 625 / ev.bpm });
    }
  }

  const n = segments.length;

  function findSegmentIndexByTick(tick) {
    if (n === 1 || tick <= segments[0].tick) return 0;
    let lo = 0;
    let hi = n - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >>> 1;
      if (segments[mid].tick <= tick) {
        lo = mid + 1;
      } else {
        hi = mid - 1;
      }
    }
    return hi >= 0 ? hi : 0;
  }

  function bpmAt(tick) {
    return segments[findSegmentIndexByTick(tick)].bpm;
  }

  function tickToMs(tick) {
    const seg = segments[findSegmentIndexByTick(tick)];
    return seg.ms + (tick - seg.tick) * seg.msPerTick;
  }

  function msToTick(ms) {
    if (n === 1 || ms <= segments[0].ms) {
      return segments[0].tick + (ms - segments[0].ms) / segments[0].msPerTick;
    }
    let lo = 0;
    let hi = n - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >>> 1;
      if (segments[mid].ms <= ms) {
        lo = mid + 1;
      } else {
        hi = mid - 1;
      }
    }
    const seg = segments[hi >= 0 ? hi : 0];
    return seg.tick + (ms - seg.ms) / seg.msPerTick;
  }

  return { bpmSegments: segments, bpmAt, tickToMs, msToTick };
}

/**
 * Build measure boundary table `measures[]` and `tickToMeasure(tick)` from `beat <tick> <num>/<den>`.
 * Supports CHUNITHM barline-suppression directives (`0/4`, `4/0`, `0/0`) via `barlineHidden: true`.
 */
function buildMeasureTable(rawBeatEvents, maxChartTick, tickToMs) {
  const sorted = rawBeatEvents.slice().sort((a, b) => a.tick - b.tick);
  const sigChanges = [];

  if (sorted.length === 0 || sorted[0].tick > 0) {
    sigChanges.push({
      tick: 0,
      ms: 0,
      num: 4,
      den: 4,
      barlineHidden: false,
    });
  }
  for (let i = 0; i < sorted.length; i++) {
    const ev = sorted[i];
    const barlineHidden = ev.num === 0 || ev.den === 0;
    const item = {
      tick: ev.tick,
      ms: tickToMs(ev.tick),
      num: ev.num,
      den: ev.den,
      barlineHidden,
    };
    if (sigChanges.length > 0 && sigChanges[sigChanges.length - 1].tick === ev.tick) {
      sigChanges[sigChanges.length - 1] = item;
    } else {
      sigChanges.push(item);
    }
  }

  const measures = [];
  const targetMaxTick = Math.max(TICKS_PER_WHOLE, maxChartTick);
  let prevPositiveMeasureTicks = TICKS_PER_WHOLE;

  for (let i = 0; i < sigChanges.length; i++) {
    const sig = sigChanges[i];
    const nextSigTick = i + 1 < sigChanges.length ? sigChanges[i + 1].tick : Infinity;
    const barlineHidden = sig.barlineHidden;
    const rawLen = !barlineHidden ? (TICKS_PER_WHOLE * sig.num) / sig.den : 0;
    const measureTicks =
      rawLen > 0 && Number.isFinite(rawLen) ? rawLen : prevPositiveMeasureTicks;
    if (rawLen > 0 && Number.isFinite(rawLen)) {
      prevPositiveMeasureTicks = rawLen;
    }

    let curTick = sig.tick;
    while (curTick < nextSigTick) {
      const endTick = Math.min(curTick + measureTicks, nextSigTick);
      const index = measures.length;
      measures.push({
        index,
        startTick: curTick,
        endTick,
        lengthTicks: endTick - curTick,
        startMs: tickToMs(curTick),
        endMs: tickToMs(endTick),
        num: sig.num,
        den: sig.den,
        signature: `${sig.num}/${sig.den}`,
        barlineHidden,
      });
      curTick = endTick;
      if (nextSigTick === Infinity && curTick > targetMaxTick) {
        break;
      }
    }
  }

  const lastMeasure = measures[measures.length - 1];
  const lastLen = lastMeasure.lengthTicks || TICKS_PER_WHOLE;

  function tickToMeasure(tick) {
    if (tick <= 0) {
      const m0 = measures[0];
      return {
        measureIndex: 0,
        progress: m0.lengthTicks > 0 ? Math.max(0, tick / m0.lengthTicks) : 0,
        measure: m0,
      };
    }
    if (tick >= lastMeasure.endTick) {
      const extra = tick - lastMeasure.endTick;
      const extraMeasures = Math.floor(extra / lastLen) + 1;
      const mIdx = lastMeasure.index + extraMeasures;
      const mStart = lastMeasure.endTick + (extraMeasures - 1) * lastLen;
      return {
        measureIndex: mIdx,
        progress: (tick - mStart) / lastLen,
        measure: lastMeasure,
      };
    }

    let lo = 0;
    let hi = measures.length - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >>> 1;
      if (measures[mid].startTick <= tick) {
        lo = mid + 1;
      } else {
        hi = mid - 1;
      }
    }
    const idx = hi >= 0 ? hi : 0;
    const m = measures[idx];
    return {
      measureIndex: idx,
      progress: m.lengthTicks > 0 ? (tick - m.startTick) / m.lengthTicks : 0,
      measure: m,
    };
  }

  return { beatEvents: sigChanges, measures, tickToMeasure };
}

/**
 * Convert range-based `speed`/`speed:k`/`scroll` directives (`startTick..endTick ratio` or point `tick ratio`)
 * into point-transition events `{ kind, layer, tick, ms, value, startTick, endTick, startMs, endMs, isReset }`
 * so point-sampling consumers see both the onset `ratio` at `startTick` and the recovery to `1.0` at `endTick`.
 */
function buildNormalizedSpeedTransitions(speedRanges, scrollRanges) {
  if (speedRanges.length === 0 && scrollRanges.length === 0) return [];
  const transitions = [];

  const pushRanges = (ranges, baseKind) => {
    // Group by layer so contiguous segments on the same layer don't emit a spurious 1.0 reset
    const byLayer = new Map();
    for (let i = 0; i < ranges.length; i++) {
      const r = ranges[i];
      let list = byLayer.get(r.layer);
      if (!list) {
        list = [];
        byLayer.set(r.layer, list);
      }
      list.push(r);
    }

    for (const [layer, list] of byLayer.entries()) {
      list.sort((a, b) => a.startTick - b.startTick || a.endTick - b.endTick);
      const kind =
        baseKind === 'scroll'
          ? layer === 0
            ? 'scroll'
            : `scroll:${layer}`
          : layer === 0
            ? 'speed'
            : `speed:${layer}`;

      for (let i = 0; i < list.length; i++) {
        const cur = list[i];
        transitions.push({
          kind,
          layer,
          tick: cur.startTick,
          ms: cur.startMs,
          value: cur.ratio,
          startTick: cur.startTick,
          endTick: cur.endTick,
          startMs: cur.startMs,
          endMs: cur.endMs,
          isReset: false,
        });

        if (!cur.openEnded) {
          const next = i + 1 < list.length ? list[i + 1] : null;
          if (!next || next.startTick > cur.endTick) {
            transitions.push({
              kind,
              layer,
              tick: cur.endTick,
              ms: cur.endMs,
              value: 1.0,
              startTick: cur.endTick,
              endTick: cur.endTick,
              startMs: cur.endMs,
              endMs: cur.endMs,
              isReset: true,
            });
          }
        }
      }
    }
  };

  pushRanges(speedRanges, 'speed');
  pushRanges(scrollRanges, 'scroll');

  transitions.sort((a, b) => {
    if (a.tick !== b.tick) return a.tick - b.tick;
    return (a.isReset ? 0 : 1) - (b.isReset ? 0 : 1);
  });

  return transitions;
}

function sameSignedVisualValue(a, b) {
  return a === b && (a !== 0 || 1 / a === 1 / b);
}

/**
 * Compile multi-layer `speed` / `speed:1..N` and `scroll` / `scroll:1..N` modifiers into a
 * right-continuous, adjacent-merged signed visual velocity segment table:
 * `visualSegments: Array<{ startTick, endTick, startMs, endMs, speedMult, scrollMult, effProduct }>`
 *
 * State machine rules (Round 2 §1 & §3 Camera clock):
 * - Right-continuous intervals `[startTick, endTick)` for ranged directives `a..b ratio`, or `[startTick, Infinity)` for open-ended point directives.
 * - At each distinct boundary tick `τ`, expiring intervals (`endTick === τ`) revert their layer to `1.0` BEFORE new intervals (`startTick === τ`) activate.
 * - Active layers combine multiplicatively: `speedMult = Π_k speedLayer[k]`, `scrollMult = Π_k scrollLayer[k]`, `effProduct = speedMult * scrollMult`.
 * - Adjacent segments with identical `(speedMult, scrollMult, effProduct)` (preserving zero sign) are merged atomically so split intervals never produce false transitions.
 */
export function buildVisualSegments(speedRanges, scrollRanges, horizonTick, tickToMs, msToTick) {
  const safeHorizonTick = Math.max(TICKS_PER_WHOLE, Number.isFinite(horizonTick) ? horizonTick : 0);
  const horizonMs = tickToMs(safeHorizonTick);

  if (speedRanges.length === 0 && scrollRanges.length === 0) {
    const defaultSeg = {
      startTick: 0,
      endTick: safeHorizonTick,
      startMs: 0,
      endMs: horizonMs,
      speedMult: 1,
      scrollMult: 1,
      effProduct: 1,
    };
    const visualSegments = [defaultSeg];
    return {
      visualSegments,
      visualAtTick: () => defaultSeg,
      visualAtMs: () => defaultSeg,
    };
  }

  // Events per tick: process resets (order=0) strictly before starts (order=1), preserving declaration order
  const events = [];
  for (let i = 0; i < speedRanges.length; i++) {
    const r = speedRanges[i];
    if (!r.openEnded && r.endTick <= r.startTick) continue;
    events.push({
      tick: r.startTick,
      isReset: false,
      channel: 0, // speed
      layer: r.layer,
      seq: i,
      ratio: r.ratio,
    });
    if (!r.openEnded) {
      events.push({
        tick: r.endTick,
        isReset: true,
        channel: 0,
        layer: r.layer,
        seq: i,
        ratio: 1,
      });
    }
  }

  const seqOffset = speedRanges.length;
  for (let i = 0; i < scrollRanges.length; i++) {
    const r = scrollRanges[i];
    if (!r.openEnded && r.endTick <= r.startTick) continue;
    const seq = seqOffset + i;
    events.push({
      tick: r.startTick,
      isReset: false,
      channel: 1, // scroll
      layer: r.layer,
      seq,
      ratio: r.ratio,
    });
    if (!r.openEnded) {
      events.push({
        tick: r.endTick,
        isReset: true,
        channel: 1,
        layer: r.layer,
        seq,
        ratio: 1,
      });
    }
  }

  if (events.length === 0) {
    const defaultSeg = {
      startTick: 0,
      endTick: safeHorizonTick,
      startMs: 0,
      endMs: horizonMs,
      speedMult: 1,
      scrollMult: 1,
      effProduct: 1,
    };
    return {
      visualSegments: [defaultSeg],
      visualAtTick: () => defaultSeg,
      visualAtMs: () => defaultSeg,
    };
  }

  events.sort((a, b) => {
    if (a.tick !== b.tick) return a.tick - b.tick;
    if (a.isReset !== b.isReset) return a.isReset ? -1 : 1;
    return a.seq - b.seq;
  });

  // Per-layer active directive tracker `{ seq, ratio }` so overlapping ranges on the same layer don't get prematurely reset by an older range ending
  const activeSpeedLayers = new Map();
  const activeScrollLayers = new Map();

  const computeMultipliers = () => {
    let speedMult = 1;
    for (const st of activeSpeedLayers.values()) {
      speedMult *= st.ratio;
    }
    let scrollMult = 1;
    for (const st of activeScrollLayers.values()) {
      scrollMult *= st.ratio;
    }
    // Normalize -0 to +0 so zero always has a canonical sign representation (0)
    if (speedMult === 0) speedMult = 0;
    if (scrollMult === 0) scrollMult = 0;
    let effProduct = speedMult * scrollMult;
    if (effProduct === 0) effProduct = 0;
    return { speedMult, scrollMult, effProduct };
  };

  const rawSegments = [];
  let maxBoundaryTick = safeHorizonTick;
  for (let i = 0; i < events.length; i++) {
    if (events[i].tick > maxBoundaryTick) maxBoundaryTick = events[i].tick;
  }

  const firstEventTick = events[0].tick;
  if (firstEventTick > 0) {
    rawSegments.push({
      startTick: 0,
      endTick: firstEventTick,
      speedMult: 1,
      scrollMult: 1,
      effProduct: 1,
    });
  }

  let idx = 0;
  while (idx < events.length) {
    const tau = events[idx].tick;
    while (idx < events.length && events[idx].tick === tau) {
      const ev = events[idx];
      const map = ev.channel === 0 ? activeSpeedLayers : activeScrollLayers;
      if (ev.isReset) {
        const cur = map.get(ev.layer);
        if (cur && cur.seq === ev.seq) {
          map.delete(ev.layer);
        }
      } else {
        map.set(ev.layer, { seq: ev.seq, ratio: ev.ratio });
      }
      idx++;
    }

    const nextTick = idx < events.length ? events[idx].tick : Math.max(tau, maxBoundaryTick);
    const { speedMult, scrollMult, effProduct } = computeMultipliers();

    if (nextTick > tau || idx === events.length) {
      const endTick = nextTick > tau ? nextTick : tau;
      rawSegments.push({
        startTick: tau,
        endTick,
        speedMult,
        scrollMult,
        effProduct,
      });
    }
  }

  // Merge adjacent segments whose effective multipliers are unchanged, dropping zero-width transient boundaries
  const visualSegments = [];
  for (let i = 0; i < rawSegments.length; i++) {
    const seg = rawSegments[i];
    if (seg.endTick <= seg.startTick && i < rawSegments.length - 1) {
      continue;
    }
    if (visualSegments.length > 0) {
      const prev = visualSegments[visualSegments.length - 1];
      if (
        prev.endTick === seg.startTick &&
        sameSignedVisualValue(prev.speedMult, seg.speedMult) &&
        sameSignedVisualValue(prev.scrollMult, seg.scrollMult) &&
        sameSignedVisualValue(prev.effProduct, seg.effProduct)
      ) {
        prev.endTick = seg.endTick;
        continue;
      }
      if (seg.endTick <= seg.startTick) {
        // Trailing point-state at the exact horizon with no change needed if already covered, otherwise keep point tail
        if (
          sameSignedVisualValue(prev.speedMult, seg.speedMult) &&
          sameSignedVisualValue(prev.scrollMult, seg.scrollMult) &&
          sameSignedVisualValue(prev.effProduct, seg.effProduct)
        ) {
          continue;
        }
      }
    }
    visualSegments.push({
      startTick: seg.startTick,
      endTick: seg.endTick,
      startMs: 0,
      endMs: 0,
      speedMult: seg.speedMult,
      scrollMult: seg.scrollMult,
      effProduct: seg.effProduct,
    });
  }

  if (visualSegments.length === 0) {
    visualSegments.push({
      startTick: 0,
      endTick: maxBoundaryTick,
      startMs: 0,
      endMs: 0,
      speedMult: 1,
      scrollMult: 1,
      effProduct: 1,
    });
  } else {
    const last = visualSegments[visualSegments.length - 1];
    if (last.endTick < maxBoundaryTick) {
      last.endTick = maxBoundaryTick;
    }
  }

  for (let i = 0; i < visualSegments.length; i++) {
    const seg = visualSegments[i];
    seg.startMs = tickToMs(seg.startTick);
    seg.endMs = tickToMs(seg.endTick);
  }

  const segCount = visualSegments.length;
  function visualAtTick(tick) {
    if (segCount === 1 || tick < visualSegments[0].startTick) {
      if (tick < visualSegments[0].startTick) {
        return {
          startTick: -Infinity,
          endTick: visualSegments[0].startTick,
          startMs: -Infinity,
          endMs: visualSegments[0].startMs,
          speedMult: 1,
          scrollMult: 1,
          effProduct: 1,
        };
      }
      return visualSegments[0];
    }
    let lo = 0;
    let hi = segCount - 1;
    let ans = 0;
    while (lo <= hi) {
      const mid = (lo + hi) >>> 1;
      if (visualSegments[mid].startTick <= tick) {
        ans = mid;
        lo = mid + 1;
      } else {
        hi = mid - 1;
      }
    }
    return visualSegments[ans];
  }

  function visualAtMs(ms) {
    return visualAtTick(msToTick(ms));
  }

  return { visualSegments, visualAtTick, visualAtMs };
}

function splitWhitespace(line) {
  const out = [];
  const len = line.length;
  let i = 0;
  while (i < len) {
    while (i < len && line.charCodeAt(i) <= 32) i++;
    if (i >= len) break;
    const start = i;
    while (i < len && line.charCodeAt(i) > 32) i++;
    out.push(line.slice(start, i));
  }
  return out;
}

/**
 * Compile an `lxchu/1` chart body into a complete AST, millisecond timeline,
 * speed/scroll visual timeline, `CONTRACT.md` `ParsedChart` primitives, and exact CHUNITHM combo breakdown.
 *
 * @param {string} chartBody Raw `lxchu/1` chart body (`bpm 0 ...\nbeat 0 4/4\n...`)
 * @param {object} [options]
 * @param {string} [options.blindId=''] Optional anonymous blind chart ID
 * @param {boolean} [options.includeJudgeEvents=false] Emit sorted individual judge point events `(tick, ms, kind, lanes)`
 * @param {number|null} [options.comboBpmOverride=null] Override BPM used strictly for hold/slide/air tick quantization (e.g. `&combo_bpm_5`)
 */
export function compileChart(chartBody, options = {}) {
  if (typeof chartBody !== 'string') {
    throw new TypeError('chartBody must be a string');
  }
  const blindId = typeof options.blindId === 'string' ? options.blindId : '';
  const includeJudgeEvents = Boolean(options.includeJudgeEvents);
  const comboBpmOverride =
    options.comboBpmOverride != null && Number(options.comboBpmOverride) > 0
      ? Number(options.comboBpmOverride)
      : null;

  const rawLines = chartBody.split('\n');

  const rawBpmEvents = [];
  const rawBeatEvents = [];
  const speedRanges = [];
  const scrollRanges = [];

  const groundNotes = [];
  const slaRegions = [];
  const crushNotes = [];

  let maxChartTick = 0;
  let currentParent = null;

  for (let lineIdx = 0; lineIdx < rawLines.length; lineIdx++) {
    let line = rawLines[lineIdx];
    const lineLen = line.length;
    if (lineLen === 0) continue;
    if (line.charCodeAt(lineLen - 1) === 13 /* '\r' */) {
      line = line.slice(0, -1);
      if (line.length === 0) continue;
    }

    const firstCode = line.charCodeAt(0);
    const isIndented = firstCode === 32 /* ' ' */ || firstCode === 9 /* '\t' */;
    const tokens = splitWhitespace(line);
    if (tokens.length === 0) continue;

    const cmd = tokens[0];
    const lineNo = lineIdx + 1;

    if (!isIndented) {
      currentParent = null;

      if (cmd === 'bpm') {
        if (tokens.length !== 3) {
          throw new SyntaxError(`Line ${lineNo}: invalid bpm syntax "${line}"`);
        }
        const tick = Number(tokens[1]);
        const bpm = Number(tokens[2]);
        if (!Number.isFinite(tick) || !(bpm > 0)) {
          throw new SyntaxError(`Line ${lineNo}: invalid bpm values "${line}"`);
        }
        rawBpmEvents.push({ tick, bpm });
        if (tick > maxChartTick) maxChartTick = tick;
        continue;
      }

      if (cmd === 'beat') {
        if (tokens.length !== 3) {
          throw new SyntaxError(`Line ${lineNo}: invalid beat syntax "${line}"`);
        }
        const tick = Number(tokens[1]);
        const slashIdx = tokens[2].indexOf('/');
        if (!Number.isFinite(tick) || slashIdx <= 0) {
          throw new SyntaxError(`Line ${lineNo}: invalid beat values "${line}"`);
        }
        const num = Number(tokens[2].slice(0, slashIdx));
        const den = Number(tokens[2].slice(slashIdx + 1));
        if (!Number.isFinite(num) || !Number.isFinite(den) || num < 0 || den < 0) {
          throw new SyntaxError(`Line ${lineNo}: invalid beat signature "${line}"`);
        }
        rawBeatEvents.push({ tick, num, den });
        if (tick > maxChartTick) maxChartTick = tick;
        continue;
      }

      if (cmd === 'speed' || cmd.startsWith('speed:')) {
        if (tokens.length !== 3) {
          throw new SyntaxError(`Line ${lineNo}: invalid speed syntax "${line}"`);
        }
        const layer = cmd === 'speed' ? 0 : Number(cmd.slice(6));
        if (!Number.isInteger(layer) || layer < 0) {
          throw new SyntaxError(`Line ${lineNo}: invalid speed layer "${cmd}"`);
        }
        const { startTick, endTick, openEnded } = parseModifierTickOrRange(tokens[1]);
        const ratio = Number(tokens[2]);
        if (!Number.isFinite(ratio)) {
          throw new SyntaxError(`Line ${lineNo}: invalid speed ratio "${line}"`);
        }
        speedRanges.push({
          type: 'speed',
          layer,
          startTick,
          endTick,
          openEnded,
          startMs: 0,
          endMs: 0,
          ratio,
        });
        if (endTick > maxChartTick) maxChartTick = endTick;
        continue;
      }

      if (cmd === 'scroll' || cmd.startsWith('scroll:')) {
        if (tokens.length !== 3) {
          throw new SyntaxError(`Line ${lineNo}: invalid scroll syntax "${line}"`);
        }
        const layer = cmd === 'scroll' ? 0 : Number(cmd.slice(7));
        if (!Number.isInteger(layer) || layer < 0) {
          throw new SyntaxError(`Line ${lineNo}: invalid scroll layer "${cmd}"`);
        }
        const { startTick, endTick, openEnded } = parseModifierTickOrRange(tokens[1]);
        const ratio = Number(tokens[2]);
        if (!Number.isFinite(ratio)) {
          throw new SyntaxError(`Line ${lineNo}: invalid scroll ratio "${line}"`);
        }
        scrollRanges.push({
          type: 'scroll',
          layer,
          startTick,
          endTick,
          openEnded,
          startMs: 0,
          endMs: 0,
          ratio,
        });
        if (endTick > maxChartTick) maxChartTick = endTick;
        continue;
      }

      if (cmd === 'tap') {
        if (tokens.length !== 3 && tokens.length !== 5) {
          throw new SyntaxError(`Line ${lineNo}: invalid tap syntax "${line}"`);
        }
        const tick = Number(tokens[1]);
        if (!Number.isFinite(tick)) {
          throw new SyntaxError(`Line ${lineNo}: invalid tap tick "${line}"`);
        }
        const lane = parseLaneSpec(tokens[2]);
        let isEx = false;
        let exDir = null;
        if (tokens.length === 5) {
          if (tokens[3] !== 'ex' || !VALID_EX_DIRS.has(tokens[4])) {
            throw new SyntaxError(`Line ${lineNo}: invalid tap ex modifier "${line}"`);
          }
          isEx = true;
          exDir = tokens[4];
        }
        const node = {
          type: 'tap',
          tick,
          endTick: tick,
          ms: 0,
          endMs: 0,
          l: lane.l,
          r: lane.r,
          w: lane.w,
          center: lane.center,
          isEx,
          exDir,
          children: [],
        };
        groundNotes.push(node);
        currentParent = node;
        if (tick > maxChartTick) maxChartTick = tick;
        continue;
      }

      if (cmd === 'flick') {
        if (tokens.length !== 3 && tokens.length !== 5) {
          throw new SyntaxError(`Line ${lineNo}: invalid flick syntax "${line}"`);
        }
        const tick = Number(tokens[1]);
        if (!Number.isFinite(tick)) {
          throw new SyntaxError(`Line ${lineNo}: invalid flick tick "${line}"`);
        }
        const lane = parseLaneSpec(tokens[2]);
        let isEx = false;
        let exDir = null;
        if (tokens.length === 5) {
          if (tokens[3] !== 'ex' || !VALID_EX_DIRS.has(tokens[4])) {
            throw new SyntaxError(`Line ${lineNo}: invalid flick ex modifier "${line}"`);
          }
          isEx = true;
          exDir = tokens[4];
        }
        const node = {
          type: 'flick',
          tick,
          endTick: tick,
          ms: 0,
          endMs: 0,
          l: lane.l,
          r: lane.r,
          w: lane.w,
          center: lane.center,
          isEx,
          exDir,
          children: [],
        };
        groundNotes.push(node);
        currentParent = node;
        if (tick > maxChartTick) maxChartTick = tick;
        continue;
      }

      if (cmd === 'mine') {
        if (tokens.length !== 3) {
          throw new SyntaxError(`Line ${lineNo}: invalid mine syntax "${line}"`);
        }
        const tick = Number(tokens[1]);
        if (!Number.isFinite(tick)) {
          throw new SyntaxError(`Line ${lineNo}: invalid mine tick "${line}"`);
        }
        const lane = parseLaneSpec(tokens[2]);
        const node = {
          type: 'mine',
          tick,
          endTick: tick,
          ms: 0,
          endMs: 0,
          l: lane.l,
          r: lane.r,
          w: lane.w,
          center: lane.center,
          children: [],
        };
        groundNotes.push(node);
        currentParent = node;
        if (tick > maxChartTick) maxChartTick = tick;
        continue;
      }

      if (cmd === 'hold') {
        if (tokens.length !== 3 && tokens.length !== 5) {
          throw new SyntaxError(`Line ${lineNo}: invalid hold syntax "${line}"`);
        }
        const { startTick, endTick } = parseTickRange(tokens[1]);
        const lane = parseLaneSpec(tokens[2]);
        let isEx = false;
        let exDir = null;
        if (tokens.length === 5) {
          if (tokens[3] !== 'ex' || !VALID_EX_DIRS.has(tokens[4])) {
            throw new SyntaxError(`Line ${lineNo}: invalid hold ex modifier "${line}"`);
          }
          isEx = true;
          exDir = tokens[4];
        }
        const node = {
          type: 'hold',
          startTick,
          endTick,
          startMs: 0,
          endMs: 0,
          l: lane.l,
          r: lane.r,
          w: lane.w,
          center: lane.center,
          isEx,
          exDir,
          holdTicksCount: 0,
          children: [],
        };
        groundNotes.push(node);
        currentParent = node;
        if (endTick > maxChartTick) maxChartTick = endTick;
        continue;
      }

      if (cmd === 'slide') {
        if (tokens.length < 6) {
          throw new SyntaxError(`Line ${lineNo}: invalid slide syntax "${line}"`);
        }
        const startTick = Number(tokens[1]);
        if (!Number.isFinite(startTick)) {
          throw new SyntaxError(`Line ${lineNo}: invalid slide startTick "${line}"`);
        }
        const headLane = parseLaneSpec(tokens[2]);
        let cursor = 3;
        let isEx = false;
        let exDir = null;
        if (tokens[cursor] === 'ex') {
          if (!VALID_EX_DIRS.has(tokens[cursor + 1])) {
            throw new SyntaxError(`Line ${lineNo}: invalid slide ex dir "${line}"`);
          }
          isEx = true;
          exDir = tokens[cursor + 1];
          cursor += 2;
        }

        const points = [
          {
            tick: startTick,
            ms: 0,
            l: headLane.l,
            r: headLane.r,
            w: headLane.w,
            center: headLane.center,
            h: 0,
            join: 'sharp',
            joinType: 'head',
          },
        ];

        while (cursor < tokens.length) {
          const joinTok = tokens[cursor];
          if ((joinTok !== '->' && joinTok !== '~>') || cursor + 2 >= tokens.length) {
            throw new SyntaxError(`Line ${lineNo}: invalid slide segment at "${joinTok}" in "${line}"`);
          }
          const ptTick = Number(tokens[cursor + 1]);
          if (!Number.isFinite(ptTick)) {
            throw new SyntaxError(`Line ${lineNo}: invalid slide point tick in "${line}"`);
          }
          const ptLane = parseLaneSpec(tokens[cursor + 2]);
          const jt = joinTok === '->' ? 'sharp' : 'curve';
          points.push({
            tick: ptTick,
            ms: 0,
            l: ptLane.l,
            r: ptLane.r,
            w: ptLane.w,
            center: ptLane.center,
            h: 0,
            join: jt,
            joinType: jt,
          });
          cursor += 3;
        }

        if (points.length < 2) {
          throw new SyntaxError(`Line ${lineNo}: slide requires at least 2 control points "${line}"`);
        }

        const endTick = points[points.length - 1].tick;
        const node = {
          type: 'slide',
          startTick,
          endTick,
          startMs: 0,
          endMs: 0,
          isEx,
          exDir,
          points,
          slideTicksCount: 0,
          children: [],
        };
        groundNotes.push(node);
        currentParent = node;
        if (endTick > maxChartTick) maxChartTick = endTick;
        continue;
      }

      if (cmd === 'sla') {
        if (tokens.length !== 4) {
          throw new SyntaxError(`Line ${lineNo}: invalid sla syntax "${line}"`);
        }
        const { startTick, endTick } = parseTickRange(tokens[1]);
        const lane = parseLaneSpec(tokens[2]);
        const flag = Number(tokens[3]);
        if (!Number.isFinite(flag)) {
          throw new SyntaxError(`Line ${lineNo}: invalid sla flag "${line}"`);
        }
        slaRegions.push({
          type: 'sla',
          startTick,
          endTick,
          startMs: 0,
          endMs: 0,
          l: lane.l,
          r: lane.r,
          w: lane.w,
          center: lane.center,
          flag,
        });
        if (endTick > maxChartTick) maxChartTick = endTick;
        continue;
      }

      if (cmd === 'crush') {
        if (tokens.length < 8) {
          throw new SyntaxError(`Line ${lineNo}: invalid crush syntax "${line}"`);
        }
        const startTick = Number(tokens[1]);
        if (!Number.isFinite(startTick)) {
          throw new SyntaxError(`Line ${lineNo}: invalid crush startTick "${line}"`);
        }
        const headLane = parseLaneSpec(tokens[2]);
        const h1 = parseHeightToken(tokens[3]);

        let cursor = 4;
        let every = null;
        let lineNone = false;
        let color = null;

        while (cursor < tokens.length && tokens[cursor] !== '->' && tokens[cursor] !== '~>') {
          const tok = tokens[cursor];
          if (tok === 'every') {
            every = Number(tokens[cursor + 1]);
            if (!Number.isFinite(every) || every < 0) {
              throw new SyntaxError(`Line ${lineNo}: invalid crush every step "${line}"`);
            }
            cursor += 2;
          } else if (tok === 'none') {
            lineNone = true;
            cursor += 1;
          } else if (VALID_COLORS.has(tok)) {
            color = tok;
            cursor += 1;
          } else {
            throw new SyntaxError(`Line ${lineNo}: unrecognized crush modifier "${tok}" in "${line}"`);
          }
        }

        const points = [
          {
            tick: startTick,
            ms: 0,
            l: headLane.l,
            r: headLane.r,
            w: headLane.w,
            center: headLane.center,
            h: h1,
            join: 'sharp',
            joinType: 'head',
          },
        ];

        while (cursor < tokens.length) {
          const joinTok = tokens[cursor];
          if ((joinTok !== '->' && joinTok !== '~>') || cursor + 3 >= tokens.length) {
            throw new SyntaxError(`Line ${lineNo}: invalid crush segment at "${joinTok}" in "${line}"`);
          }
          const ptTick = Number(tokens[cursor + 1]);
          if (!Number.isFinite(ptTick)) {
            throw new SyntaxError(`Line ${lineNo}: invalid crush point tick "${line}"`);
          }
          const ptLane = parseLaneSpec(tokens[cursor + 2]);
          const ptH = parseHeightToken(tokens[cursor + 3]);
          const jt = joinTok === '->' ? 'sharp' : 'curve';
          points.push({
            tick: ptTick,
            ms: 0,
            l: ptLane.l,
            r: ptLane.r,
            w: ptLane.w,
            center: ptLane.center,
            h: ptH,
            join: jt,
            joinType: jt,
          });
          cursor += 4;
        }

        if (points.length < 2) {
          throw new SyntaxError(`Line ${lineNo}: crush requires at least 2 points "${line}"`);
        }

        const endTick = points[points.length - 1].tick;
        crushNotes.push({
          type: 'crush',
          startTick,
          endTick,
          startMs: 0,
          endMs: 0,
          every,
          lineNone,
          color,
          points,
          judgeCount: 0,
        });
        if (endTick > maxChartTick) maxChartTick = endTick;
        continue;
      }

      throw new SyntaxError(`Line ${lineNo}: unrecognized top-level instruction "${cmd}" in "${line}"`);
    }

    // Indented attached air object
    if (!currentParent) {
      throw new SyntaxError(`Line ${lineNo}: indented "${cmd}" without preceding ground parent note`);
    }

    if (cmd === 'air') {
      if (tokens.length !== 2 && tokens.length !== 3) {
        throw new SyntaxError(`Line ${lineNo}: invalid air syntax "${line}"`);
      }
      const dir = tokens[1];
      if (!VALID_AIR_DIRS.has(dir)) {
        throw new SyntaxError(`Line ${lineNo}: invalid air direction "${dir}"`);
      }
      let color = null;
      if (tokens.length === 3) {
        if (!VALID_COLORS.has(tokens[2])) {
          throw new SyntaxError(`Line ${lineNo}: invalid air color "${tokens[2]}"`);
        }
        color = tokens[2];
      }
      currentParent.children.push({
        type: 'air',
        dir,
        color,
        tick: currentParent.endTick,
        ms: 0,
      });
      continue;
    }

    if (cmd === 'airhold') {
      let cursor = 1;
      let color = null;
      if (cursor < tokens.length && VALID_COLORS.has(tokens[cursor])) {
        color = tokens[cursor];
        cursor++;
      }
      const joinTok = tokens[cursor];
      if ((joinTok !== '->' && joinTok !== '~>') || cursor + 2 !== tokens.length) {
        throw new SyntaxError(`Line ${lineNo}: invalid airhold syntax "${line}"`);
      }
      const endTick = Number(tokens[cursor + 1]);
      if (!Number.isFinite(endTick)) {
        throw new SyntaxError(`Line ${lineNo}: invalid airhold endTick "${line}"`);
      }
      currentParent.children.push({
        type: 'airhold',
        color,
        joinType: joinTok === '->' ? 'sharp' : 'curve',
        startTick: 0,
        endTick,
        startMs: 0,
        endMs: 0,
        judgeCount: 0,
      });
      if (endTick > maxChartTick) maxChartTick = endTick;
      continue;
    }

    if (cmd === 'airslide') {
      if (tokens.length < 6) {
        throw new SyntaxError(`Line ${lineNo}: invalid airslide syntax "${line}"`);
      }
      const h1 = parseHeightToken(tokens[1]);
      let cursor = 2;
      let color = null;
      if (cursor < tokens.length && VALID_COLORS.has(tokens[cursor])) {
        color = tokens[cursor];
        cursor++;
      }

      const segments = [];
      while (cursor < tokens.length) {
        const joinTok = tokens[cursor];
        if ((joinTok !== '->' && joinTok !== '~>') || cursor + 3 >= tokens.length) {
          throw new SyntaxError(`Line ${lineNo}: invalid airslide segment at "${joinTok}" in "${line}"`);
        }
        const ptTick = Number(tokens[cursor + 1]);
        if (!Number.isFinite(ptTick)) {
          throw new SyntaxError(`Line ${lineNo}: invalid airslide tick "${line}"`);
        }
        const ptLane = parseLaneSpec(tokens[cursor + 2]);
        const ptH = parseHeightToken(tokens[cursor + 3]);
        const jt = joinTok === '->' ? 'sharp' : 'curve';
        segments.push({
          tick: ptTick,
          ms: 0,
          l: ptLane.l,
          r: ptLane.r,
          w: ptLane.w,
          center: ptLane.center,
          h: ptH,
          join: jt,
          joinType: jt,
        });
        cursor += 4;
      }

      if (segments.length === 0) {
        throw new SyntaxError(`Line ${lineNo}: airslide requires at least 1 target point "${line}"`);
      }
      const endTick = segments[segments.length - 1].tick;
      currentParent.children.push({
        type: 'airslide',
        startTick: 0,
        endTick,
        startMs: 0,
        endMs: 0,
        startHeight: h1,
        color,
        points: [],
        rawSegments: segments,
        judgeCount: 0,
      });
      if (endTick > maxChartTick) maxChartTick = endTick;
      continue;
    }

    throw new SyntaxError(`Line ${lineNo}: unrecognized indented instruction "${cmd}" in "${line}"`);
  }

  // Build exact millisecond timeline & measure boundaries
  const { bpmSegments, bpmAt, tickToMs, msToTick } = buildBpmTimeline(rawBpmEvents);
  const { beatEvents, measures, tickToMeasure } = buildMeasureTable(
    rawBeatEvents,
    maxChartTick,
    tickToMs
  );

  const stepAtTick =
    comboBpmOverride !== null
      ? () => comboStepForBpm(comboBpmOverride)
      : (tick) => comboStepForBpm(bpmAt(tick));

  // Populate timestamps on speed, scroll, and sla events
  for (let i = 0; i < speedRanges.length; i++) {
    const ev = speedRanges[i];
    ev.startMs = tickToMs(ev.startTick);
    ev.endMs = tickToMs(ev.endTick);
  }
  for (let i = 0; i < scrollRanges.length; i++) {
    const ev = scrollRanges[i];
    ev.startMs = tickToMs(ev.startTick);
    ev.endMs = tickToMs(ev.endTick);
  }
  for (let i = 0; i < slaRegions.length; i++) {
    const s = slaRegions[i];
    s.startMs = tickToMs(s.startTick);
    s.endMs = tickToMs(s.endTick);
  }

  const normalizedSpeedEvents = buildNormalizedSpeedTransitions(speedRanges, scrollRanges);

  // True combo counters matching CHUNITHM hardware & catalog breakdown
  let comboTap = 0;
  let comboHold = 0;
  let comboSlide = 0;
  let comboAir = 0;
  let comboFlick = 0;

  const detailCounts = {
    plainTaps: 0,
    exTaps: 0,
    mines: 0,
    holdHeads: 0,
    holdBodyAndTailTicks: 0,
    slideHeads: 0,
    slideBodyRelayAndTailTicks: 0,
    flicks: 0,
    airSlashes: 0,
    airHoldTicks: 0,
    airSlideTicks: 0,
    crushTraceLines: 0,
    crushJudgeParticles: 0,
  };

  const judgeEvents = includeJudgeEvents ? [] : null;
  let firstJudgeTick = Infinity;
  let lastJudgeTick = 0;
  const markJudgeTick = (t) => {
    if (t < firstJudgeTick) firstJudgeTick = t;
    if (t > lastJudgeTick) lastJudgeTick = t;
  };

  // Flat CONTRACT.md `NotePrimitive` array (pre-sort temporary `_origId` & `_parentOrigId`)
  const irNotes = [];
  // Always-emitted Round 2 flat per-judgment array (temporarily keyed by `_origNoteId` before remapping)
  const rawJudgments = [];

  const emitJudgment = (origNoteId, ordinal, tick, ms, role, kind, l, r, height, canRedJustice) => {
    rawJudgments.push({
      id: 0,
      noteId: origNoteId,
      ordinal,
      tick,
      ms,
      role,
      kind,
      l,
      r,
      w: r - l + 1,
      center: (l + r) * 0.5,
      height,
      canRedJustice,
    });
  };

  function collectGroundSpanTicks(a, b, outTicks) {
    let t = a;
    while (true) {
      const st = stepAtTick(t);
      const next = t + st;
      if (next < b) {
        outTicks.push(next);
        t = next;
      } else {
        break;
      }
    }
    outTicks.push(b);
  }

  function evalAirSegmentTicks(a, b, isCurveEnd, outTicks) {
    let t = a;
    let count = 0;
    let stepNum = 0;
    while (true) {
      const st = stepAtTick(t);
      const next = t + st;
      stepNum++;
      const limit = isCurveEnd ? b - st : b - 1;
      if (next <= limit) {
        if (stepNum > 1) {
          count++;
          if (outTicks) outTicks.push(next);
        }
        t = next;
      } else {
        break;
      }
    }
    if (!isCurveEnd) {
      count++;
      if (outTicks) outTicks.push(b);
    }
    return count;
  }

  const reusableTicks = [];

  for (let i = 0; i < groundNotes.length; i++) {
    const g = groundNotes[i];
    const hasChildren = g.children.length > 0;
    const parentOrigId = irNotes.length;

    if (g.type === 'tap') {
      const ms = tickToMs(g.tick);
      g.ms = ms;
      g.endMs = ms;
      g.comboCount = 1;
      g.visualOnly = false;
      g.requiresContact = true;
      const canRedJ = !g.isEx;
      comboTap++;
      detailCounts.plainTaps++;
      if (g.isEx) detailCounts.exTaps++;
      markJudgeTick(g.tick);
      emitJudgment(parentOrigId, 0, g.tick, ms, 'head', 'tap', g.l, g.r, 0, canRedJ);
      if (judgeEvents) {
        judgeEvents.push({
          tick: g.tick,
          ms,
          category: 'tap',
          kind: g.isEx ? 'extap' : 'tap',
          l: g.l,
          r: g.r,
        });
      }
      irNotes.push({
        id: parentOrigId,
        kind: 'tap',
        isEx: g.isEx,
        exDir: g.exDir,
        canRedJustice: canRedJ,
        tick: g.tick,
        ms,
        endTick: g.tick,
        endMs: ms,
        l: g.l,
        r: g.r,
        w: g.w,
        center: g.center,
        airDir: null,
        height: 0,
        color: null,
        parentId: null,
        nodes: null,
        comboCount: 1,
        visualOnly: false,
        requiresContact: true,
      });
    } else if (g.type === 'mine') {
      const ms = tickToMs(g.tick);
      g.ms = ms;
      g.endMs = ms;
      g.comboCount = 1;
      g.visualOnly = false;
      g.requiresContact = false;
      comboTap++;
      detailCounts.mines++;
      markJudgeTick(g.tick);
      emitJudgment(parentOrigId, 0, g.tick, ms, 'avoidance', 'mine', g.l, g.r, 0, false);
      if (judgeEvents) {
        judgeEvents.push({
          tick: g.tick,
          ms,
          category: 'tap',
          kind: 'mine',
          l: g.l,
          r: g.r,
        });
      }
      irNotes.push({
        id: parentOrigId,
        kind: 'mine',
        isEx: true,
        exDir: null,
        canRedJustice: false,
        tick: g.tick,
        ms,
        endTick: g.tick,
        endMs: ms,
        l: g.l,
        r: g.r,
        w: g.w,
        center: g.center,
        airDir: null,
        height: 0,
        color: null,
        parentId: null,
        nodes: null,
        comboCount: 1,
        visualOnly: false,
        requiresContact: false,
      });
    } else if (g.type === 'flick') {
      const ms = tickToMs(g.tick);
      g.ms = ms;
      g.endMs = ms;
      g.comboCount = 1;
      g.visualOnly = false;
      g.requiresContact = true;
      comboFlick++;
      detailCounts.flicks++;
      markJudgeTick(g.tick);
      emitJudgment(parentOrigId, 0, g.tick, ms, 'head', 'flick', g.l, g.r, 0, false);
      if (judgeEvents) {
        judgeEvents.push({
          tick: g.tick,
          ms,
          category: 'flick',
          kind: 'flick',
          l: g.l,
          r: g.r,
        });
      }
      irNotes.push({
        id: parentOrigId,
        kind: 'flick',
        isEx: g.isEx,
        exDir: g.exDir,
        canRedJustice: false,
        tick: g.tick,
        ms,
        endTick: g.tick,
        endMs: ms,
        l: g.l,
        r: g.r,
        w: g.w,
        center: g.center,
        airDir: null,
        height: 0,
        color: null,
        parentId: null,
        nodes: null,
        comboCount: 1,
        visualOnly: false,
        requiresContact: true,
      });
    } else if (g.type === 'hold') {
      g.startMs = tickToMs(g.startTick);
      g.endMs = tickToMs(g.endTick);

      const headCanRedJ = !g.isEx;
      comboTap++;
      detailCounts.holdHeads++;
      if (g.isEx) detailCounts.exTaps++;
      markJudgeTick(g.startTick);
      emitJudgment(parentOrigId, 0, g.startTick, g.startMs, 'head', 'hold', g.l, g.r, 0, headCanRedJ);
      if (judgeEvents) {
        judgeEvents.push({
          tick: g.startTick,
          ms: g.startMs,
          category: 'tap',
          kind: g.isEx ? 'exhold_head' : 'hold_head',
          l: g.l,
          r: g.r,
        });
      }

      reusableTicks.length = 0;
      collectGroundSpanTicks(g.startTick, g.endTick, reusableTicks);
      const endSt = stepAtTick(g.endTick > g.startTick ? g.endTick - 1 : g.startTick);
      const cutoff = hasChildren ? g.endTick - endSt : Infinity;

      let hCount = 0;
      for (let k = 0; k < reusableTicks.length; k++) {
        const tk = reusableTicks[k];
        if (tk <= cutoff) {
          hCount++;
          const tkMs = tk === g.endTick ? g.endMs : tickToMs(tk);
          markJudgeTick(tk);
          emitJudgment(parentOrigId, hCount, tk, tkMs, 'tick', 'hold', g.l, g.r, 0, false);
          if (judgeEvents) {
            judgeEvents.push({
              tick: tk,
              ms: tkMs,
              category: 'hold',
              kind: 'hold_tick',
              l: g.l,
              r: g.r,
            });
          }
        }
      }
      g.holdTicksCount = hCount;
      g.comboCount = 1 + hCount;
      g.visualOnly = false;
      g.requiresContact = true;
      comboHold += hCount;
      detailCounts.holdBodyAndTailTicks += hCount;

      irNotes.push({
        id: parentOrigId,
        kind: 'hold',
        isEx: g.isEx,
        exDir: g.exDir,
        canRedJustice: headCanRedJ,
        tick: g.startTick,
        ms: g.startMs,
        endTick: g.endTick,
        endMs: g.endMs,
        l: g.l,
        r: g.r,
        w: g.w,
        center: g.center,
        airDir: null,
        height: 0,
        color: null,
        parentId: null,
        nodes: null,
        comboCount: 1 + hCount,
        visualOnly: false,
        requiresContact: true,
      });
    } else if (g.type === 'slide') {
      const pts = g.points;
      for (let p = 0; p < pts.length; p++) {
        pts[p].ms = tickToMs(pts[p].tick);
      }
      g.startMs = pts[0].ms;
      g.endMs = pts[pts.length - 1].ms;

      const headCanRedJ = !g.isEx;
      comboTap++;
      detailCounts.slideHeads++;
      if (g.isEx) detailCounts.exTaps++;
      markJudgeTick(g.startTick);
      emitJudgment(
        parentOrigId,
        0,
        g.startTick,
        g.startMs,
        'head',
        'slide',
        pts[0].l,
        pts[0].r,
        0,
        headCanRedJ
      );
      if (judgeEvents) {
        judgeEvents.push({
          tick: g.startTick,
          ms: g.startMs,
          category: 'tap',
          kind: g.isEx ? 'exslide_head' : 'slide_head',
          l: pts[0].l,
          r: pts[0].r,
        });
      }

      reusableTicks.length = 0;
      let segStart = g.startTick;
      let lastSegStart = g.startTick;
      for (let p = 1; p < pts.length; p++) {
        if (pts[p].joinType === 'sharp' || p === pts.length - 1) {
          lastSegStart = segStart;
          collectGroundSpanTicks(segStart, pts[p].tick, reusableTicks);
          segStart = pts[p].tick;
        }
      }

      const endSt = stepAtTick(g.endTick > lastSegStart ? g.endTick - 1 : lastSegStart);
      const cutoff = hasChildren ? g.endTick - endSt : Infinity;

      let sCount = 0;
      for (let k = 0; k < reusableTicks.length; k++) {
        const tk = reusableTicks[k];
        if (tk <= cutoff) {
          sCount++;
          const tkMs = tk === g.endTick ? g.endMs : tickToMs(tk);
          const geo = evalPathAtTickInto(pts, tk, 0, _sharedGeo);
          markJudgeTick(tk);
          emitJudgment(parentOrigId, sCount, tk, tkMs, 'tick', 'slide', geo.l, geo.r, 0, false);
          if (judgeEvents) {
            judgeEvents.push({
              tick: tk,
              ms: tkMs,
              category: 'slide',
              kind: 'slide_tick',
              l: geo.l,
              r: geo.r,
            });
          }
        }
      }
      g.slideTicksCount = sCount;
      g.comboCount = 1 + sCount;
      g.visualOnly = false;
      g.requiresContact = true;
      comboSlide += sCount;
      detailCounts.slideBodyRelayAndTailTicks += sCount;

      irNotes.push({
        id: parentOrigId,
        kind: 'slide',
        isEx: g.isEx,
        exDir: g.exDir,
        canRedJustice: headCanRedJ,
        tick: g.startTick,
        ms: g.startMs,
        endTick: g.endTick,
        endMs: g.endMs,
        l: pts[0].l,
        r: pts[0].r,
        w: pts[0].w,
        center: pts[0].center,
        airDir: null,
        height: 0,
        color: null,
        parentId: null,
        nodes: pts,
        comboCount: 1 + sCount,
        visualOnly: false,
        requiresContact: true,
      });
    }

    // Process attached aerial children on `g`
    if (hasChildren) {
      let curTick = g.endTick;
      let curLane =
        g.type === 'slide'
          ? g.points[g.points.length - 1]
          : { l: g.l, r: g.r, w: g.w, center: g.center };
      let airChainStarted = false;
      let prevChildOrigId = parentOrigId;

      for (let c = 0; c < g.children.length; c++) {
        const child = g.children[c];
        const childOrigId = irNotes.length;

        if (child.type === 'air') {
          child.tick = g.endTick;
          child.ms = g.endMs;
          child.l = curLane.l;
          child.r = curLane.r;
          child.w = curLane.w;
          child.center = curLane.center;
          child.comboCount = 1;
          child.visualOnly = false;
          child.requiresContact = true;
          comboAir++;
          detailCounts.airSlashes++;
          markJudgeTick(child.tick);
          emitJudgment(childOrigId, 0, child.tick, child.ms, 'wave', 'air', curLane.l, curLane.r, 4, false);
          if (judgeEvents) {
            judgeEvents.push({
              tick: child.tick,
              ms: child.ms,
              category: 'air',
              kind: 'air',
              l: curLane.l,
              r: curLane.r,
            });
          }
          irNotes.push({
            id: childOrigId,
            kind: 'air',
            isEx: true,
            exDir: null,
            canRedJustice: false,
            tick: child.tick,
            ms: child.ms,
            endTick: child.tick,
            endMs: child.ms,
            l: curLane.l,
            r: curLane.r,
            w: curLane.w,
            center: curLane.center,
            airDir: child.dir,
            height: 4,
            color: child.color,
            parentId: parentOrigId,
            nodes: null,
            comboCount: 1,
            visualOnly: false,
            requiresContact: true,
          });
        } else if (child.type === 'airhold') {
          child.startTick = curTick;
          child.startMs = tickToMs(curTick);
          child.endMs = tickToMs(child.endTick);
          child.l = curLane.l;
          child.r = curLane.r;
          child.w = curLane.w;
          child.center = curLane.center;

          let ahCount = 0;
          if (!airChainStarted) {
            airChainStarted = true;
            emitJudgment(childOrigId, ahCount, curTick, child.startMs, 'wave', 'airhold', curLane.l, curLane.r, 5, false);
            ahCount += 1;
            markJudgeTick(curTick);
            if (judgeEvents) {
              judgeEvents.push({
                tick: curTick,
                ms: child.startMs,
                category: 'air',
                kind: 'airhold_start',
                l: curLane.l,
                r: curLane.r,
              });
            }
          }

          reusableTicks.length = 0;
          const segAdded = evalAirSegmentTicks(
            curTick,
            child.endTick,
            child.joinType === 'curve',
            reusableTicks
          );
          for (let k = 0; k < reusableTicks.length; k++) {
            const tk = reusableTicks[k];
            const tkMs = tk === child.endTick ? child.endMs : tickToMs(tk);
            markJudgeTick(tk);
            emitJudgment(childOrigId, ahCount + k, tk, tkMs, 'tick', 'airhold', curLane.l, curLane.r, 5, false);
            if (judgeEvents) {
              judgeEvents.push({
                tick: tk,
                ms: tkMs,
                category: 'air',
                kind: 'airhold_tick',
                l: curLane.l,
                r: curLane.r,
              });
            }
          }
          ahCount += segAdded;
          markJudgeTick(child.endTick);

          child.judgeCount = ahCount;
          child.comboCount = ahCount;
          child.visualOnly = false;
          child.requiresContact = true;
          comboAir += ahCount;
          detailCounts.airHoldTicks += ahCount;

          irNotes.push({
            id: childOrigId,
            kind: 'airhold',
            isEx: true,
            exDir: null,
            canRedJustice: false,
            tick: child.startTick,
            ms: child.startMs,
            endTick: child.endTick,
            endMs: child.endMs,
            l: curLane.l,
            r: curLane.r,
            w: curLane.w,
            center: curLane.center,
            airDir: null,
            height: 5,
            color: child.color,
            parentId: prevChildOrigId,
            nodes: null,
            comboCount: ahCount,
            visualOnly: false,
            requiresContact: true,
          });

          curTick = child.endTick;
          prevChildOrigId = childOrigId;
        } else if (child.type === 'airslide') {
          child.startTick = curTick;
          child.startMs = tickToMs(curTick);
          child.endMs = tickToMs(child.endTick);

          const rawSegs = child.rawSegments;
          const pts = [
            {
              tick: curTick,
              ms: child.startMs,
              l: curLane.l,
              r: curLane.r,
              w: curLane.w,
              center: curLane.center,
              h: child.startHeight,
              join: 'sharp',
              joinType: 'head',
            },
          ];
          for (let sIdx = 0; sIdx < rawSegs.length; sIdx++) {
            const seg = rawSegs[sIdx];
            seg.ms = tickToMs(seg.tick);
            pts.push(seg);
          }
          child.points = pts;
          delete child.rawSegments;

          let asCount = 0;
          if (!airChainStarted) {
            airChainStarted = true;
            emitJudgment(
              childOrigId,
              asCount,
              curTick,
              child.startMs,
              'wave',
              'airslide',
              curLane.l,
              curLane.r,
              child.startHeight,
              false
            );
            asCount += 1;
            markJudgeTick(curTick);
            if (judgeEvents) {
              judgeEvents.push({
                tick: curTick,
                ms: child.startMs,
                category: 'air',
                kind: 'airslide_start',
                l: curLane.l,
                r: curLane.r,
              });
            }
          }

          let segStart = curTick;
          for (let p = 1; p < pts.length; p++) {
            if (pts[p].joinType === 'sharp' || p === pts.length - 1) {
              const isCurveEnd = pts[p].joinType === 'curve';
              reusableTicks.length = 0;
              const segAdded = evalAirSegmentTicks(
                segStart,
                pts[p].tick,
                isCurveEnd,
                reusableTicks
              );
              for (let k = 0; k < reusableTicks.length; k++) {
                const tk = reusableTicks[k];
                const tkMs = tk === child.endTick ? child.endMs : tickToMs(tk);
                const geo = evalPathAtTickInto(pts, tk, child.startHeight, _sharedGeo);
                markJudgeTick(tk);
                emitJudgment(
                  childOrigId,
                  asCount + k,
                  tk,
                  tkMs,
                  'tick',
                  'airslide',
                  geo.l,
                  geo.r,
                  geo.height,
                  false
                );
                if (judgeEvents) {
                  judgeEvents.push({
                    tick: tk,
                    ms: tkMs,
                    category: 'air',
                    kind: 'airslide_tick',
                    l: geo.l,
                    r: geo.r,
                  });
                }
              }
              asCount += segAdded;
              segStart = pts[p].tick;
            }
          }

          markJudgeTick(child.endTick);
          child.judgeCount = asCount;
          child.comboCount = asCount;
          child.visualOnly = false;
          child.requiresContact = true;
          comboAir += asCount;
          detailCounts.airSlideTicks += asCount;

          irNotes.push({
            id: childOrigId,
            kind: 'airslide',
            isEx: true,
            exDir: null,
            canRedJustice: false,
            tick: child.startTick,
            ms: child.startMs,
            endTick: child.endTick,
            endMs: child.endMs,
            l: curLane.l,
            r: curLane.r,
            w: curLane.w,
            center: curLane.center,
            airDir: null,
            height: child.startHeight,
            color: child.color,
            parentId: prevChildOrigId,
            nodes: pts,
            comboCount: asCount,
            visualOnly: false,
            requiresContact: true,
          });

          curTick = child.endTick;
          curLane = pts[pts.length - 1];
          prevChildOrigId = childOrigId;
        }
      }
    }
  }

  // Process standalone `crush` aerial objects
  for (let i = 0; i < crushNotes.length; i++) {
    const cr = crushNotes[i];
    const pts = cr.points;
    for (let p = 0; p < pts.length; p++) {
      pts[p].ms = tickToMs(pts[p].tick);
    }
    cr.startMs = pts[0].ms;
    cr.endMs = pts[pts.length - 1].ms;

    const crOrigId = irNotes.length;
    if (cr.every !== null && cr.every > 0) {
      const span = cr.endTick - cr.startTick;
      if (span < 0) {
        throw new SyntaxError(`Invalid negative crush span ${cr.startTick}..${cr.endTick}`);
      }
      let pCount = 0;
      for (let tk = cr.startTick; tk <= cr.endTick; tk += cr.every) {
        const tkMs = tk === cr.startTick ? cr.startMs : tk === cr.endTick ? cr.endMs : tickToMs(tk);
        const geo = evalPathAtTickInto(pts, tk, pts[0].h, _sharedGeo);
        markJudgeTick(tk);
        emitJudgment(crOrigId, pCount, tk, tkMs, 'particle', 'crush', geo.l, geo.r, geo.height, false);
        if (judgeEvents) {
          judgeEvents.push({
            tick: tk,
            ms: tkMs,
            category: 'air',
            kind: 'crush_particle',
            l: geo.l,
            r: geo.r,
          });
        }
        pCount++;
      }
      cr.judgeCount = pCount;
      cr.comboCount = pCount;
      cr.visualOnly = pCount === 0;
      cr.requiresContact = pCount > 0;
      comboAir += pCount;
      detailCounts.crushJudgeParticles += pCount;
    } else {
      // Pure visual 0-combo crush trace (missing `every` or `every 0`)
      cr.judgeCount = 0;
      cr.comboCount = 0;
      cr.visualOnly = true;
      cr.requiresContact = false;
      detailCounts.crushTraceLines++;
    }

    irNotes.push({
      id: crOrigId,
      kind: 'crush',
      isEx: true,
      exDir: null,
      canRedJustice: false,
      tick: cr.startTick,
      ms: cr.startMs,
      endTick: cr.endTick,
      endMs: cr.endMs,
      l: pts[0].l,
      r: pts[0].r,
      w: pts[0].w,
      center: pts[0].center,
      airDir: null,
      height: pts[0].h,
      color: cr.color,
      every: cr.every,
      lineNone: cr.lineNone,
      parentId: null,
      nodes: pts,
      comboCount: cr.comboCount,
      visualOnly: cr.visualOnly,
      requiresContact: cr.requiresContact,
    });
  }

  // Sort `irNotes` chronologically by `ms` (preserving parent-before-child on ties) and remap `id` & `parentId`
  // `note.id` currently holds `origId` (`0..noteLen-1`) and `note.parentId` holds `parentOrigId` (`null` or `0..noteLen-1`)
  const noteLen = irNotes.length;
  const origToSortedId = new Int32Array(noteLen);
  irNotes.sort((a, b) => (a.ms !== b.ms ? a.ms - b.ms : a.id - b.id));
  for (let i = 0; i < noteLen; i++) {
    const n = irNotes[i];
    origToSortedId[n.id] = i;
    n.id = i;
  }
  for (let i = 0; i < noteLen; i++) {
    const n = irNotes[i];
    if (n.parentId !== null) {
      n.parentId = origToSortedId[n.parentId];
    }
  }

  // Remap `rawJudgments` to sorted `noteId`, sort chronologically `(ms, tick, noteId, ordinal)`, and assert strict invariants
  for (let i = 0; i < rawJudgments.length; i++) {
    const j = rawJudgments[i];
    j.noteId = origToSortedId[j.noteId];
  }
  rawJudgments.sort((a, b) => {
    if (a.ms !== b.ms) return a.ms - b.ms;
    if (a.tick !== b.tick) return a.tick - b.tick;
    if (a.noteId !== b.noteId) return a.noteId - b.noteId;
    return a.ordinal - b.ordinal;
  });

  const rowsPerNote = new Int32Array(irNotes.length);
  for (let i = 0; i < rawJudgments.length; i++) {
    const j = rawJudgments[i];
    j.id = i;
    rowsPerNote[j.noteId]++;
  }

  const totalCombo = comboTap + comboHold + comboSlide + comboAir + comboFlick;
  if (rawJudgments.length !== totalCombo) {
    throw new Error(
      `Lexer invariant violation: judgments.length (${rawJudgments.length}) !== totalCombo (${totalCombo})`
    );
  }
  for (let i = 0; i < irNotes.length; i++) {
    if (rowsPerNote[i] !== irNotes[i].comboCount) {
      throw new Error(
        `Lexer invariant violation on note[${i}] (${irNotes[i].kind}): judgment rows (${rowsPerNote[i]}) !== comboCount (${irNotes[i].comboCount})`
      );
    }
  }
  if (options.rejectEmptyCombo === true && totalCombo === 0) {
    throw new Error('EMPTY: chart has zero totalCombo (N=0)');
  }

  if (judgeEvents) {
    judgeEvents.sort((a, b) => a.tick - b.tick);
  }

  // Compute true physical obligation span (`requiresContact !== false`, excluding visualOnly 0-combo crush & avoidance mines)
  let physicalStartTick = Infinity;
  let physicalEndTick = 0;
  let lastPhysicalStartTick = 0;
  for (let i = 0; i < irNotes.length; i++) {
    const n = irNotes[i];
    if (n.requiresContact !== false) {
      if (n.tick < physicalStartTick) physicalStartTick = n.tick;
      if (n.tick > lastPhysicalStartTick) lastPhysicalStartTick = n.tick;
      if (n.kind === 'crush') {
        // For scored crush with `every > 0`, physical presence ends at its final scored particle tick `a + k_max * e`
        const lastParticleTick =
          n.comboCount > 0 && n.every > 0 ? n.tick + (n.comboCount - 1) * n.every : n.endTick;
        if (lastParticleTick > physicalEndTick) physicalEndTick = lastParticleTick;
      } else {
        if (n.endTick > physicalEndTick) physicalEndTick = n.endTick;
      }
    }
  }

  const firstNoteTick = firstJudgeTick === Infinity ? 0 : firstJudgeTick;
  const lastNoteTick = lastJudgeTick;
  const firstNoteMs = tickToMs(firstNoteTick);
  const lastNoteMs = tickToMs(lastNoteTick);

  if (physicalStartTick === Infinity) {
    physicalStartTick = firstNoteTick;
    physicalEndTick = lastNoteTick;
    lastPhysicalStartTick = lastNoteTick;
  }
  const physicalStartMs = tickToMs(physicalStartTick);
  const physicalEndMs = tickToMs(physicalEndTick);
  const lastPhysicalOnsetTick = lastPhysicalStartTick;
  const lastPhysicalOnsetMs = tickToMs(lastPhysicalOnsetTick);
  const physicalDurationMs = Math.max(0, physicalEndMs - physicalStartMs);
  const activePlayDurationMs = physicalDurationMs;
  const durationMs = Math.max(lastNoteMs, tickToMs(maxChartTick));

  const { visualSegments, visualAtTick, visualAtMs } = buildVisualSegments(
    speedRanges,
    scrollRanges,
    Math.max(maxChartTick, lastNoteTick),
    tickToMs,
    msToTick
  );

  return {
    // CONTRACT.md & Round 2 `ParsedChart` top-level normalized IR fields
    blindId,
    durationMs,
    activeDurationMs: Math.max(0, lastNoteMs - firstNoteMs),
    physicalStartTick,
    physicalEndTick,
    physicalStartMs,
    physicalEndMs,
    lastPhysicalOnsetTick,
    lastPhysicalOnsetMs,
    physicalDurationMs,
    activePlayDurationMs,
    totalCombo,
    bpms: bpmSegments,
    beats: beatEvents,
    measures,
    speedEvents: normalizedSpeedEvents,
    visualSegments,
    notes: irNotes,
    judgments: rawJudgments,
    slaHints: slaRegions,

    // Top-level timeline & camera query helpers
    bpmAt,
    tickToMs,
    msToTick,
    tickToMeasure,
    visualAtTick,
    visualAtMs,

    // Full lxchu/1 structured AST, timeline & hardware combo breakdown
    resolution: {
      ticksPerQuarter: TICKS_PER_QUARTER,
      ticksPerWhole: TICKS_PER_WHOLE,
    },
    timeline: {
      bpmEvents: bpmSegments,
      beatEvents,
      measures,
      speedEvents: speedRanges,
      scrollEvents: scrollRanges,
      speedTransitions: normalizedSpeedEvents,
      visualSegments,
      maxTick: maxChartTick,
      firstNoteTick,
      lastNoteTick,
      firstNoteMs,
      lastNoteMs,
      physicalStartTick,
      physicalEndTick,
      physicalStartMs,
      physicalEndMs,
      physicalDurationMs,
      activePlayDurationMs,
      durationMs,
      activeDurationMs: Math.max(0, lastNoteMs - firstNoteMs),
      bpmAt,
      tickToMs,
      msToTick,
      tickToMeasure,
      visualAtTick,
      visualAtMs,
    },
    objects: {
      groundNotes,
      crushNotes,
      slaRegions,
    },
    combo: {
      total: totalCombo,
      tap: comboTap,
      hold: comboHold,
      slide: comboSlide,
      air: comboAir,
      flick: comboFlick,
      justiceLossScore: totalCombo > 0 ? 10000 / totalCombo : 0,
      attackLossScore: totalCombo > 0 ? 500000 / totalCombo : 0,
      missLossScore: totalCombo > 0 ? 1010000 / totalCombo : 0,
      details: detailCounts,
    },
    judgeEvents,
  };
}

// Alias for CONTRACT.md consumers
export const parseChart = compileChart;
