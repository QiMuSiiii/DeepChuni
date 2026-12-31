// DeepChuni's chart-feel-lab hand overlay, adapted for the offline editor.
// Original module: eval/realistic-hand-renderer.mjs (MIT, see LICENSE).
// The pose comes from the same rig as the slider. Grounded pads use the
// sensor predicate even when the palm itself is raised. Swipe paths and
// scalable labels are painted by local-stage after projection.
import {onDeck} from '../../air-physics/air-sensor-refined.mjs';

const HAND_THEME = {
  L: {
    rim: '#38bdf8',
    rimBright: '#7dd3fc',
    rimDeep: '#0284c7',
    rgb: [56, 189, 248],
    sleeveAccent: '#38bdf8',
    labelBg: 'rgba(8, 30, 52, 0.90)',
    tagCn: '左',
  },
  R: {
    rim: '#fb7185',
    rimBright: '#fda4af',
    rimDeep: '#e11d48',
    rgb: [251, 113, 133],
    sleeveAccent: '#fb7185',
    labelBg: 'rgba(54, 14, 28, 0.90)',
    tagCn: '右',
  },
};

function getFingerColor(hand, num) {
  if (num === 1) {
    return { hex: '#fbbf24', light: '#fde68a', deep: '#d97706', rgb: [251, 191, 36] };
  }
  if (num === 2) {
    return hand === 'L'
      ? { hex: '#38bdf8', light: '#bae6fd', deep: '#0284c7', rgb: [56, 189, 248] }
      : { hex: '#fb7185', light: '#fecdd3', deep: '#e11d48', rgb: [251, 113, 133] };
  }
  if (num === 3) {
    return hand === 'L'
      ? { hex: '#60a5fa', light: '#bfdbfe', deep: '#2563eb', rgb: [96, 165, 250] }
      : { hex: '#f472b6', light: '#fbcfe8', deep: '#db2777', rgb: [244, 114, 182] };
  }
  if (num === 4) {
    return { hex: '#a78bfa', light: '#ddd6fe', deep: '#7c3aed', rgb: [167, 139, 250] };
  }
  return { hex: '#34d399', light: '#a7f3d0', deep: '#059669', rgb: [52, 211, 153] };
}

const HOLD_GOLD = {
  hex: '#f59e0b',
  light: '#fef08a',
  mid: '#fbbf24',
  deep: '#b45309',
  rgb: [245, 158, 11],
};

const SLIDE_CYAN = {
  hex: '#38bdf8',
  light: '#bae6fd',
  mid: '#0ea5e9',
  deep: '#0284c7',
  rgb: [56, 189, 248],
};

const TAP_GLIDE = {
  kind: 'TAP_SLIDE',
  hex: '#ff9838',
  light: '#ffe6a1',
  mid: '#fb923c',
  deep: '#ff435e',
  rgb: [255, 152, 56],
};

const JC_WIPE = {
  kind: 'JC_SCRUB',
  hex: '#10e6a5',
  light: '#a7fff1',
  mid: '#34d399',
  deep: '#22d3ee',
  rgb: [16, 230, 165],
};

function gestureColor(role) {
  return role === 'TAP_SLIDE' ? TAP_GLIDE : role === 'JC_SCRUB' ? JC_WIPE : null;
}

const FINGER_WIDTH_MULT = {
  1: 1.15,
  2: 0.96,
  3: 1.00,
  4: 0.93,
  5: 0.82,
};

const FINGER_CN_DEFAULT = {
  1: '拇',
  2: '食',
  3: '中',
  4: '无',
  5: '小',
};

const FONT_SANS = '"Segoe UI", "PingFang SC", "Microsoft YaHei", system-ui, -apple-system, sans-serif';
const FONT_MONO = '"JetBrains Mono", "Cascadia Code", "Consolas", ui-monospace, monospace';

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function rgba(rgb, a) {
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${clamp(a, 0, 1).toFixed(3)})`;
}

function dist2d(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  return Math.hypot(dx, dy);
}

function sub2d(a, b) {
  return { x: a.x - b.x, y: a.y - b.y };
}

function add2d(a, b) {
  return { x: a.x + b.x, y: a.y + b.y };
}

function scale2d(v, s) {
  return { x: v.x * s, y: v.y * s };
}

function lerp2d(a, b, t) {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

function norm2d(v, fallbackX = 0, fallbackY = -1) {
  const len = Math.hypot(v.x, v.y);
  if (len < 1e-5 || !Number.isFinite(len)) {
    return { x: fallbackX, y: fallbackY, len: 0 };
  }
  return { x: v.x / len, y: v.y / len, len };
}

function dot2d(a, b) {
  return a.x * b.x + a.y * b.y;
}

function drawRoundedRectPath(ctx, x, y, w, h, r) {
  const rr = Math.max(0, Math.min(r, w * 0.5, h * 0.5));
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.arcTo(x + w, y, x + w, y + rr, rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.arcTo(x + w, y + h, x + w - rr, y + h, rr);
  ctx.lineTo(x + rr, y + h);
  ctx.arcTo(x, y + h, x, y + h - rr, rr);
  ctx.lineTo(x, y + rr);
  ctx.arcTo(x, y, x + rr, y, rr);
  ctx.closePath();
}

function traceEllipse(ctx, cx, cy, rx, ry, rot = 0) {
  if (rx <= 0.1 || ry <= 0.1) return;
  if (typeof ctx.ellipse === 'function') {
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, rot, 0, Math.PI * 2);
  } else {
    ctx.save();
    ctx.translate(cx, cy);
    if (rot) ctx.rotate(rot);
    ctx.scale(rx, ry);
    ctx.beginPath();
    ctx.arc(0, 0, 1, 0, Math.PI * 2);
    ctx.restore();
  }
}

function measureTextWidth(ctx, text, approxPx = 7) {
  if (!text) return 0;
  if (typeof ctx.measureText === 'function') {
    const m = ctx.measureText(text);
    if (m && Number.isFinite(m.width) && m.width > 0) return m.width;
  }
  let w = 0;
  for (let i = 0; i < text.length; i++) {
    w += text.charCodeAt(i) > 255 ? approxPx * 1.45 : approxPx * 0.85;
  }
  return w;
}

function resolveDeckV(pt) {
  if (Number.isFinite(pt?.deckV)) return pt.deckV;
  return 0.42 + Math.max(0, -(Number(pt?.p) || 0)) * 5.2;
}

function projectPoint(geom, pt, forceZ = null) {
  const x = Number.isFinite(pt?.x) ? pt.x : 8;
  const p = Number.isFinite(pt?.p) ? pt.p : 0;
  const z = forceZ !== null ? forceZ : (Number.isFinite(pt?.z) ? pt.z : 0);
  const useDeck = typeof geom.projectDeck === 'function';
  const deckV = resolveDeckV(pt);
  const res = useDeck ? geom.projectDeck(x, deckV, z) : geom.project(x, p, z);
  const px = Number.isFinite(res?.x) ? res.x : (geom.centerX || (geom.width || 960) * 0.5);
  const fallbackY = useDeck && Number.isFinite(geom.sliderMidSeamY)
    ? geom.sliderMidSeamY
    : (geom.judgeY || (geom.height || 640) * 0.78);
  const py = Number.isFinite(res?.y) ? res.y : fallbackY;
  const scale = Number.isFinite(res?.scale) && res.scale > 0.05 ? res.scale : 1;
  const baseLaneW = Number.isFinite(geom.colWidth) && geom.colWidth > 2
    ? geom.colWidth
    : ((geom.botHalfW || (geom.width || 960) * 0.42) * 2) / 16;
  const rawLaneW = Number.isFinite(res?.laneW) && res.laneW > 2
    ? res.laneW
    : (Number.isFinite(res?.halfW) && res.halfW > 4)
      ? (res.halfW * 2) / 16
      : baseLaneW * scale;
  const maxLaneW = Math.max(48, (geom.width || 960) * 0.14);
  const laneW = clamp(rawLaneW, 6, maxLaneW);
  return {
    x: px,
    y: py,
    scale,
    laneW,
    z,
    rawX: x,
    rawP: p,
    deckV,
    isDeck: useDeck,
  };
}

function getContactStyle(ph, f) {
  if (f.holding || f.role === 'HOLD') {
    return {
      kind: 'HOLD',
      hex: HOLD_GOLD.hex,
      light: HOLD_GOLD.light,
      rgb: HOLD_GOLD.rgb,
    };
  }
  const gesture = gestureColor(f.role);
  if (gesture) return gesture;
  if (f.role === 'SLIDE' || f.role === 'SWEEP' || f.role === 'PALM_SLIDE') {
    return {
      kind: 'SLIDE',
      hex: SLIDE_CYAN.hex,
      light: SLIDE_CYAN.light,
      rgb: SLIDE_CYAN.rgb,
    };
  }
  return {
    kind: 'TAP',
    hex: ph.theme.rim,
    light: ph.theme.rimBright,
    rgb: ph.theme.rgb,
  };
}

function getFingerDisplayNames(hand, f, idx) {
  const num = f?.num || (idx + 1);
  const id = f?.id || `${hand}${num}`;
  const nameCn = f?.nameCn || FINGER_CN_DEFAULT[num] || String(num);
  const fullCn = f?.fullCn || `${hand === 'L' ? '左' : '右'}${nameCn}`;
  return { num, id, nameCn, fullCn };
}

function getHandDepthElevation(handPose) {
  if (!handPose) return 0;
  const palmZ = Number.isFinite(handPose.palm?.z) ? handPose.palm.z : 0.3;
  const wristZ = Number.isFinite(handPose.wrist?.z) ? handPose.wrist.z : 0.35;
  let tipSum = 0;
  let tipCnt = 0;
  if (Array.isArray(handPose.fingers)) {
    for (const f of handPose.fingers) {
      if (Number.isFinite(f?.tip?.z)) {
        tipSum += f.tip.z;
        tipCnt++;
      }
    }
  }
  const avgTipZ = tipCnt > 0 ? tipSum / tipCnt : palmZ;
  return palmZ * 0.5 + wristZ * 0.35 + avgTipZ * 0.15 + (handPose.isAir ? 0.5 : 0);
}

function buildProjectedHand(geom, handPose) {
  const hand = handPose.hand === 'R' ? 'R' : 'L';
  const useDeck = typeof geom.projectDeck === 'function';
  const sideSign = hand === 'L' ? 1 : -1; // +1 = radial right (L), -1 = radial left (R)

  const palmRaw = handPose.palm || {
    x: hand === 'L' ? 5 : 11,
    p: -0.09,
    deckV: 1.48,
    z: 0.35,
  };
  const palmDeckV = resolveDeckV(palmRaw);
  const wristRaw = handPose.wrist || {
    x: palmRaw.x,
    p: (palmRaw.p ?? -0.09) - 0.08,
    deckV: palmDeckV + 0.40,
    z: (palmRaw.z ?? 0.35) + 0.04,
  };
  const wristDeckV = resolveDeckV(wristRaw);
  const elbowRaw = handPose.elbow || {
    x: wristRaw.x - sideSign * 1.4,
    p: (wristRaw.p ?? -0.17) - 0.21,
    deckV: wristDeckV + 1.32,
    z: (wristRaw.z ?? 0.39) + 0.04,
  };
  const elbowDeckV = resolveDeckV(elbowRaw);
  const shoulderRaw = handPose.shoulder || {
    x: elbowRaw.x - sideSign * 1.2,
    p: (elbowRaw.p ?? -0.38) - 0.20,
    deckV: elbowDeckV + 1.35,
    z: (elbowRaw.z ?? 0.43) + 0.04,
  };

  const palm = projectPoint(geom, palmRaw);
  const wrist = projectPoint(geom, wristRaw);
  const elbow = projectPoint(geom, elbowRaw);
  const shoulder = projectPoint(geom, shoulderRaw);

  const palmShadow = projectPoint(geom, palmRaw, 0);
  const wristShadow = projectPoint(geom, wristRaw, 0);
  const elbowShadow = projectPoint(geom, elbowRaw, 0);

  const rawFingers = Array.isArray(handPose.fingers) ? handPose.fingers : [];
  const defaultMcpOffsets = [1.18, 1.02, 0.34, -0.34, -1.02]; // radial -> ulnar
  const defaultMcpDeckV = [1.56, 1.18, 1.13, 1.16, 1.24];
  const fingers = [];
  for (let i = 0; i < 5; i++) {
    const f = rawFingers[i] || {};
    const names = getFingerDisplayNames(hand, f, i);
    const mcpRaw = f.mcp || {
      x: palmRaw.x + sideSign * defaultMcpOffsets[i],
      p: (palmRaw.p ?? -0.09) + (i === 0 ? -0.02 : 0.03),
      deckV: defaultMcpDeckV[i],
      z: palmRaw.z ?? 0.35,
    };
    const tipRaw = f.tip || {
      x: mcpRaw.x + (i === 0 ? sideSign * 0.45 : 0),
      p: 0.0,
      deckV: i === 0 ? 0.74 : 0.36,
      z: (mcpRaw.z ?? 0.35) * 0.65,
    };
    const hasDeckV = Number.isFinite(mcpRaw.deckV) && Number.isFinite(tipRaw.deckV);
    const pipRaw = f.pip || {
      x: lerp(mcpRaw.x, tipRaw.x, 0.42),
      p: lerp(mcpRaw.p ?? -0.06, tipRaw.p ?? 0, 0.42),
      deckV: hasDeckV ? lerp(mcpRaw.deckV, tipRaw.deckV, 0.42) : undefined,
      z: lerp(mcpRaw.z ?? 0.35, tipRaw.z ?? 0.25, 0.35) + 0.06,
    };
    const dipRaw = f.dip || {
      x: lerp(mcpRaw.x, tipRaw.x, 0.74),
      p: lerp(mcpRaw.p ?? -0.06, tipRaw.p ?? 0, 0.74),
      deckV: hasDeckV ? lerp(mcpRaw.deckV, tipRaw.deckV, 0.74) : undefined,
      z: lerp(mcpRaw.z ?? 0.35, tipRaw.z ?? 0.25, 0.68) + 0.03,
    };

    const mcp = projectPoint(geom, mcpRaw);
    const pip = projectPoint(geom, pipRaw);
    const dip = projectPoint(geom, dipRaw);
    const tip = projectPoint(geom, tipRaw);

    const mcpShadow = projectPoint(geom, mcpRaw, 0);
    const pipShadow = projectPoint(geom, pipRaw, 0);
    const dipShadow = projectPoint(geom, dipRaw, 0);
    const tipShadow = projectPoint(geom, tipRaw, 0);

    const pressure = clamp(
      Number.isFinite(f.pressure) ? f.pressure : (f.pressed || f.holding ? 1 : 0),
      0,
      1
    );
    const active = onDeck(f);

    fingers.push({
      raw: f,
      hand,
      idx: i,
      num: names.num,
      id: names.id,
      nameCn: names.nameCn,
      fullCn: names.fullCn,
      color: getFingerColor(hand, names.num),
      mcp,
      pip,
      dip,
      tip,
      mcpShadow,
      pipShadow,
      dipShadow,
      tipShadow,
      pressed: Boolean(f.pressed),
      holding: Boolean(f.holding),
      pressure,
      active,
      role: f.role || (f.holding ? 'HOLD' : f.pressed ? 'TAP' : 'IDLE'),
      targetLane: Number.isFinite(f.targetLane) ? f.targetLane : null,
      laneSpan: Array.isArray(f.laneSpan) ? f.laneSpan : null,

    });
  }

  const armAxis = norm2d(sub2d(palm, wrist), 0, -1);

  let screenRight = { x: -armAxis.y, y: armAxis.x };
  if (screenRight.x < 0) {
    screenRight = { x: -screenRight.x, y: -screenRight.y };
  }

  let radialVec = hand === 'L' ? screenRight : scale2d(screenRight, -1);

  const indexToPinky = sub2d(fingers[1].mcp, fingers[4].mcp);
  const checkVec = Math.hypot(indexToPinky.x, indexToPinky.y) > 4
    ? indexToPinky
    : sub2d(fingers[0].mcp, fingers[4].mcp);
  if (Math.hypot(checkVec.x, checkVec.y) > 4 && dot2d(checkVec, radialVec) < 0) {
    radialVec = scale2d(radialVec, -1);
  }
  const ulnarVec = scale2d(radialVec, -1);

  return {
    hand,
    raw: handPose,
    useDeck,
    theme: HAND_THEME[hand],
    shoulder,
    elbow,
    wrist,
    palm,
    palmShadow,
    wristShadow,
    elbowShadow,
    armAxis,
    radialVec,
    ulnarVec,
    fingers,
    elevation: getHandDepthElevation(handPose),
    isMultiFingerActive: Boolean(handPose.isMultiFingerActive),
    isAir: Boolean((handPose.isAir || palm.z >= 0.9) && !fingers.some(f => f.active)),
    isCross: Boolean(handPose.isCross),
    swipe: Boolean(handPose.swipe),
    yawRad: Number.isFinite(handPose.yawRad) ? handPose.yawRad : 0,
    airDir: handPose.airDir || null,
    technique: handPose.technique || 'NORMAL',
    activeSummaryCn: handPose.activeSummaryCn || '',
  };
}

function traceTaperedCapsule(ctx, p1, p2, r1, r2) {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const d = Math.hypot(dx, dy);
  ctx.beginPath();
  if (d < 0.75 || d <= Math.abs(r1 - r2) + 0.2) {
    const cx = (p1.x + p2.x) * 0.5;
    const cy = (p1.y + p2.y) * 0.5;
    ctx.arc(cx, cy, Math.max(r1, r2, 1.5), 0, Math.PI * 2);
    return;
  }
  const baseAngle = Math.atan2(dy, dx);
  const sinAlpha = clamp((r1 - r2) / d, -0.96, 0.96);
  const spread = Math.acos(sinAlpha);

  const a1Start = baseAngle + spread;
  const a1End = baseAngle - spread;
  const a2Start = baseAngle - spread;
  const a2End = baseAngle + spread;

  ctx.arc(p1.x, p1.y, r1, a1Start, a1End, false);
  ctx.arc(p2.x, p2.y, r2, a2Start, a2End, false);
  ctx.closePath();
}

function shiftPt(pt, offset) {
  if (!offset) return pt;
  return { ...pt, x: pt.x + offset.x, y: pt.y + offset.y };
}

function computePalmAnchors(ph, useShadow = false, offset = null) {
  const wrist = shiftPt(useShadow ? ph.wristShadow : ph.wrist, offset);
  const palm = shiftPt(useShadow ? ph.palmShadow : ph.palm, offset);
  const f = ph.fingers;
  const m0 = shiftPt(useShadow ? f[0].mcpShadow : f[0].mcp, offset); // Lower-radial thumb base (CMC/MCP)
  const m1 = shiftPt(useShadow ? f[1].mcpShadow : f[1].mcp, offset); // Index knuckle
  const m2 = shiftPt(useShadow ? f[2].mcpShadow : f[2].mcp, offset); // Middle knuckle
  const m3 = shiftPt(useShadow ? f[3].mcpShadow : f[3].mcp, offset); // Ring knuckle
  const m4 = shiftPt(useShadow ? f[4].mcpShadow : f[4].mcp, offset); // Pinky knuckle

  const wLane = wrist.laneW;
  const pLane = palm.laneW;
  const wristHalfW = wLane * 0.82;
  const radial = ph.radialVec;
  const ulnar = ph.ulnarVec;
  const axis = ph.armAxis;

  const wristRadial = add2d(wrist, scale2d(radial, wristHalfW));
  const wristUlnar = add2d(wrist, scale2d(ulnar, wristHalfW * 0.96));

  const m0Outer = add2d(m0, scale2d(radial, pLane * 0.21));
  const m1Radial = add2d(m1, scale2d(radial, pLane * 0.20));
  const m4Outer = add2d(m4, scale2d(ulnar, pLane * 0.18));

  const thenarCtrl = add2d(
    lerp2d(wristRadial, m0Outer, 0.48),
    add2d(scale2d(radial, pLane * 0.26), scale2d(axis, -pLane * 0.05))
  );

  const midThumbIndex = lerp2d(m0, m1, 0.46);
  const thumbWeb = lerp2d(midThumbIndex, palm, 0.22);

  const hypothenarCtrl = add2d(
    lerp2d(m4Outer, wristUlnar, 0.50),
    scale2d(ulnar, pLane * 0.20)
  );

  const k1 = add2d(m1, scale2d(axis, pLane * 0.10));
  const k2 = add2d(m2, scale2d(axis, pLane * 0.14));
  const k3 = add2d(m3, scale2d(axis, pLane * 0.11));
  const k4 = add2d(m4, scale2d(axis, pLane * 0.06));

  return {
    wristRadial,
    wristUlnar,
    thenarCtrl,
    m0Outer,
    thumbWeb,
    m1Radial,
    k1,
    k2,
    k3,
    k4,
    m4Outer,
    hypothenarCtrl,
  };
}

function tracePalmPath(ctx, anchors) {
  const a = anchors;
  ctx.beginPath();
  ctx.moveTo(a.wristRadial.x, a.wristRadial.y);

  ctx.quadraticCurveTo(a.thenarCtrl.x, a.thenarCtrl.y, a.m0Outer.x, a.m0Outer.y);

  ctx.quadraticCurveTo(a.thumbWeb.x, a.thumbWeb.y, a.m1Radial.x, a.m1Radial.y);

  const m12 = lerp2d(a.k1, a.k2, 0.5);
  const m23 = lerp2d(a.k2, a.k3, 0.5);
  const m34 = lerp2d(a.k3, a.k4, 0.5);
  ctx.quadraticCurveTo(a.k1.x, a.k1.y, m12.x, m12.y);
  ctx.quadraticCurveTo(a.k2.x, a.k2.y, m23.x, m23.y);
  ctx.quadraticCurveTo(a.k3.x, a.k3.y, m34.x, m34.y);
  ctx.quadraticCurveTo(a.k4.x, a.k4.y, a.m4Outer.x, a.m4Outer.y);

  ctx.quadraticCurveTo(a.hypothenarCtrl.x, a.hypothenarCtrl.y, a.wristUlnar.x, a.wristUlnar.y);
  ctx.closePath();
}

function drawHandGroundShadow(ctx, ph, baseOpacity) {
  const zPalm = Math.max(0, ph.palm.z);
  const isAir = ph.isAir;
  const shadowAlpha = isAir
    ? clamp(0.20 / (1 + zPalm * 0.48), 0.06, 0.17) * baseOpacity
    : clamp(0.28 / (1 + zPalm * 0.55), 0.08, 0.28) * baseOpacity;
  if (shadowAlpha < 0.015) return;

  ctx.save();

  const palmOffset = isAir
    ? {
        x: (ph.hand === 'L' ? -1 : 1) * clamp(zPalm * 1.8, 2, 7.5),
        y: clamp(7.5 + zPalm * 4.2, 9, 22),
      }
    : {
        x: clamp(zPalm * 3.5, 0.6, 2.6),
        y: clamp(2.0 + zPalm * 7.5, 2.2, 6.8),
      };

  const spread = isAir
    ? 1.24 + clamp((zPalm - 0.8) * 0.16, 0, 0.42)
    : 1.0 + clamp(zPalm * 0.14, 0, 0.25);

  const wS = shiftPt(ph.wristShadow, palmOffset);
  const eS = shiftPt(ph.elbowShadow, palmOffset);
  const armAxis = norm2d(sub2d(wS, eS), 0, -1);
  const armPerp = { x: -armAxis.y, y: armAxis.x };
  const wHalf = wS.laneW * 0.82 * spread;
  const eHalf = eS.laneW * 1.08 * spread;

  ctx.fillStyle = `rgba(2, 6, 18, ${(shadowAlpha * 0.65).toFixed(3)})`;
  ctx.beginPath();
  ctx.moveTo(wS.x - armPerp.x * wHalf, wS.y - armPerp.y * wHalf);
  ctx.lineTo(wS.x + armPerp.x * wHalf, wS.y + armPerp.y * wHalf);
  ctx.lineTo(eS.x + armPerp.x * eHalf, eS.y + armPerp.y * eHalf);
  ctx.lineTo(eS.x - armPerp.x * eHalf, eS.y - armPerp.y * eHalf);
  ctx.closePath();
  ctx.fill();

  const palmAnchors = computePalmAnchors(ph, true, palmOffset);
  if (isAir) {
    const outerOff = { x: palmOffset.x * 1.12, y: palmOffset.y + 3.5 };
    const outerAnchors = computePalmAnchors(ph, true, outerOff);
    ctx.fillStyle = `rgba(2, 6, 18, ${(shadowAlpha * 0.42).toFixed(3)})`;
    tracePalmPath(ctx, outerAnchors);
    ctx.fill();
  }
  ctx.fillStyle = `rgba(2, 6, 18, ${(shadowAlpha * 0.86).toFixed(3)})`;
  tracePalmPath(ctx, palmAnchors);
  ctx.fill();

  for (const f of ph.fingers) {
    const fz = Math.max(0, f.tip.z);
    const isContact = !isAir && (f.active || fz <= 0.12);
    const wMult = FINGER_WIDTH_MULT[f.num] || 1;

    if (isContact) {

      const cOff = { x: 0.3, y: 0.8 };
      const rM = f.mcpShadow.laneW * 0.185 * wMult;
      const rP = f.pipShadow.laneW * 0.168 * wMult;
      const rD = f.dipShadow.laneW * 0.152 * wMult;
      const rT = f.tipShadow.laneW * 0.142 * wMult;
      const cAlpha = clamp(0.36 * baseOpacity, 0.08, 0.38);

      const mPt = shiftPt(f.mcpShadow, palmOffset);
      const pPt = shiftPt(f.pipShadow, { x: lerp(palmOffset.x, cOff.x, 0.45), y: lerp(palmOffset.y, cOff.y, 0.45) });
      const dPt = shiftPt(f.dipShadow, { x: lerp(palmOffset.x, cOff.x, 0.78), y: lerp(palmOffset.y, cOff.y, 0.78) });
      const tPt = shiftPt(f.tipShadow, cOff);

      ctx.fillStyle = `rgba(2, 6, 18, ${(cAlpha * 0.78).toFixed(3)})`;
      traceTaperedCapsule(ctx, mPt, pPt, rM, rP);
      ctx.fill();
      traceTaperedCapsule(ctx, pPt, dPt, rP, rD);
      ctx.fill();
      traceTaperedCapsule(ctx, dPt, tPt, rD, rT);
      ctx.fill();

      ctx.fillStyle = `rgba(2, 6, 18, ${(cAlpha * 1.05).toFixed(3)})`;
      traceEllipse(ctx, tPt.x, tPt.y + 0.5, rT * 1.22, rT * 0.92);
      ctx.fill();
    } else {

      const fOff = isAir
        ? { x: palmOffset.x * 1.04, y: palmOffset.y + 2 }
        : {
            x: clamp(1.2 + fz * 3.8, 1.4, 3.2),
            y: clamp(3.8 + fz * 7.5, 4.2, 7.2),
          };
      const fSpread = isAir
        ? 1.28 + clamp((fz - 0.8) * 0.18, 0, 0.45)
        : 1.08 + clamp(fz * 0.24, 0.04, 0.22);
      const fAlpha = isAir
        ? clamp(0.15 / (1 + fz * 0.45), 0.04, 0.14) * baseOpacity
        : clamp(0.24 / (1 + fz * 0.85), 0.06, 0.22) * baseOpacity;

      const rM = f.mcpShadow.laneW * 0.175 * wMult * fSpread;
      const rP = f.pipShadow.laneW * 0.158 * wMult * fSpread;
      const rD = f.dipShadow.laneW * 0.142 * wMult * fSpread;
      const rT = f.tipShadow.laneW * 0.130 * wMult * fSpread;

      const mPt = shiftPt(f.mcpShadow, palmOffset);
      const pPt = shiftPt(f.pipShadow, lerp2d(palmOffset, fOff, 0.45));
      const dPt = shiftPt(f.dipShadow, lerp2d(palmOffset, fOff, 0.78));
      const tPt = shiftPt(f.tipShadow, fOff);

      ctx.fillStyle = `rgba(2, 6, 18, ${fAlpha.toFixed(3)})`;
      traceTaperedCapsule(ctx, mPt, pPt, rM, rP);
      ctx.fill();
      traceTaperedCapsule(ctx, pPt, dPt, rP, rD);
      ctx.fill();
      traceTaperedCapsule(ctx, dPt, tPt, rD, rT);
      ctx.fill();
    }
  }

  ctx.restore();
}

function drawGlassContactFx(ctx, ph, ms, baseOpacity, highlightMultiFinger) {
  if (ph.isAir) return;
  ctx.save();
  const pulse = 0.5 + 0.5 * Math.sin((ms || 0) * 0.011);
  const yRatio = ph.useDeck ? 0.80 : 0.56;

  for (const f of ph.fingers) {

    if (!f.active) continue;
    if (f.tip.z > 0.28 && !f.pressed && !f.holding) continue;

    const gPt = f.tipShadow;
    const rLane = f.tipShadow.laneW;
    const pInt = clamp(f.pressure, 0.35, 1);
    const contact = getContactStyle(ph, f);

    if (contact.kind === 'HOLD') {

      const outerR = rLane * (0.50 + pulse * 0.08);
      ctx.fillStyle = rgba(HOLD_GOLD.rgb, 0.26 * baseOpacity);
      traceEllipse(ctx, gPt.x, gPt.y, outerR * 1.24, outerR * 1.24 * yRatio);
      ctx.fill();

      ctx.fillStyle = rgba([254, 240, 138], 0.22 * baseOpacity);
      traceEllipse(ctx, gPt.x, gPt.y, outerR * 0.72, outerR * 0.72 * yRatio);
      ctx.fill();

      ctx.strokeStyle = rgba(HOLD_GOLD.rgb, 0.92 * baseOpacity);
      ctx.lineWidth = 2.4;
      traceEllipse(ctx, gPt.x, gPt.y, outerR, outerR * yRatio);
      ctx.stroke();

      ctx.strokeStyle = rgba([254, 249, 195], 0.95 * baseOpacity);
      ctx.lineWidth = 1.3;
      traceEllipse(ctx, gPt.x, gPt.y, outerR * 0.82, outerR * 0.82 * yRatio);
      ctx.stroke();
    } else if (contact.kind === 'TAP_SLIDE') {

      const r = rLane * 0.42;
      const alpha = pInt * baseOpacity;
      ctx.fillStyle = rgba([255, 67, 94], 0.20 * alpha);
      traceEllipse(ctx, gPt.x, gPt.y, r * 1.65, r * 0.83 * yRatio);
      ctx.fill();

      ctx.fillStyle = rgba(contact.rgb, 0.42 * alpha);
      traceEllipse(ctx, gPt.x, gPt.y, r * 1.23, r * 0.70 * yRatio);
      ctx.fill();

      ctx.fillStyle = rgba([255, 230, 161], 0.66 * alpha);
      traceEllipse(ctx, gPt.x, gPt.y, r * 0.76, r * 0.38 * yRatio);
      ctx.fill();
    } else if (contact.kind === 'JC_SCRUB') {

      const phase = ((ms || 0) * Math.PI * 2) / 200;
      const wave = 0.5 + 0.5 * Math.sin(phase);
      const r = rLane * 0.48;
      const alpha = pInt * baseOpacity;
      ctx.fillStyle = rgba([34, 211, 238], (0.16 + 0.08 * wave) * alpha);
      traceEllipse(ctx, gPt.x, gPt.y, r * (1.30 + 0.18 * wave), r * 1.16 * yRatio);
      ctx.fill();

      ctx.fillStyle = rgba(contact.rgb, 0.36 * alpha);
      traceEllipse(ctx, gPt.x, gPt.y, r * 1.02, r * 0.88 * yRatio);
      ctx.fill();

      ctx.fillStyle = rgba([167, 255, 241], 0.64 * alpha);
      traceEllipse(ctx, gPt.x, gPt.y, r * 0.58, r * 0.54 * yRatio);
      ctx.fill();
    } else if (contact.kind === 'SLIDE') {

      const slideR = rLane * (0.48 + pulse * 0.07);
      ctx.fillStyle = rgba(SLIDE_CYAN.rgb, 0.24 * pInt * baseOpacity);
      traceEllipse(ctx, gPt.x, gPt.y, slideR * 1.32, slideR * 1.18 * yRatio);
      ctx.fill();

      ctx.fillStyle = rgba([186, 230, 253], 0.26 * pInt * baseOpacity);
      traceEllipse(ctx, gPt.x, gPt.y, slideR * 0.72, slideR * 0.72 * yRatio);
      ctx.fill();

      ctx.strokeStyle = rgba([125, 211, 252], 0.92 * baseOpacity);
      ctx.lineWidth = 2.0;
      traceEllipse(ctx, gPt.x, gPt.y, slideR, slideR * yRatio);
      ctx.stroke();
    } else {

      const ringR = rLane * (0.42 + pInt * 0.14);
      ctx.fillStyle = rgba(contact.rgb, 0.24 * pInt * baseOpacity);
      traceEllipse(ctx, gPt.x, gPt.y, ringR * 1.26, ringR * 1.26 * yRatio);
      ctx.fill();

      ctx.strokeStyle = rgba(contact.rgb, 0.55 * pInt * baseOpacity);
      ctx.lineWidth = 1.4;
      traceEllipse(ctx, gPt.x, gPt.y, ringR * 1.18, ringR * 1.18 * yRatio);
      ctx.stroke();

      ctx.strokeStyle = rgba([255, 255, 255], 0.82 * pInt * baseOpacity);
      ctx.lineWidth = 1.8;
      traceEllipse(ctx, gPt.x, gPt.y, ringR * 0.86, ringR * 0.86 * yRatio);
      ctx.stroke();
    }
  }

  const continuousGesture = ph.technique === 'TAP_SLIDE' || ph.technique === 'JC_SCRUB';
  if (highlightMultiFinger && ph.isMultiFingerActive && !continuousGesture) {
    const activeFingers = ph.fingers.filter((f) => f.active && (f.tip.z <= 0.28 || f.pressed || f.holding));
    if (activeFingers.length >= 2) {
      const sorted = [...activeFingers].sort((a, b) => a.tipShadow.x - b.tipShadow.x);
      ctx.strokeStyle = rgba(ph.theme.rgb, 0.34 * baseOpacity);
      ctx.lineWidth = Math.max(1.5, ph.palm.laneW * 0.055);
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let i = 0; i < sorted.length; i++) {
        const pt = sorted[i].tipShadow;
        if (i === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.stroke();
    }
  }

  ctx.restore();
}

function drawAirMotionFx(ctx, ph, ms, baseOpacity, geom) {
  const z = ph.palm.z;
  const hasAirFinger = ph.fingers.some((f) => f.role === 'AIR');
  if (!ph.isAir && !hasAirFinger) return;

  ctx.save();
  const intensity = clamp((z - 0.55) / 1.7, 0.42, 1) * baseOpacity;
  const dir = String(ph.airDir || 'UP').toUpperCase();
  const isDown = dir.includes('DOWN');
  const airRgb = isDown ? [244, 114, 182] : [52, 211, 153]; // Magenta DOWN / Emerald UP
  const airCoreRgb = isDown ? [253, 242, 248] : [236, 253, 245];
  const shimmer = 0.5 + 0.5 * Math.sin((ms || 0) * 0.013);

  const deckTopY = Number.isFinite(geom?.deckTopY) ? geom.deckTopY : 0;
  const stageH = geom?.height || 640;
  const cx = ph.palm.x;
  const cy = ph.palm.y - ph.palm.laneW * 0.15;
  const baseR = ph.palm.laneW * 1.55;

  ctx.fillStyle = rgba(airRgb, 0.11 * intensity);
  traceEllipse(ctx, cx, cy, baseR * (1.28 + shimmer * 0.10), baseR * (1.06 + shimmer * 0.08));
  ctx.fill();

  ctx.fillStyle = rgba(airRgb, 0.09 * intensity);
  traceEllipse(ctx, cx, cy, baseR * 0.92, baseR * 0.78);
  ctx.fill();

  let startA = -Math.PI * 0.82;
  let endA = -Math.PI * 0.18;
  if (dir.includes('LEFT')) {
    startA -= 0.30;
    endA -= 0.30;
  } else if (dir.includes('RIGHT')) {
    startA += 0.30;
    endA += 0.30;
  }
  if (isDown) {
    startA = Math.PI * 0.18;
    endA = Math.PI * 0.82;
  }

  ctx.lineCap = 'round';
  for (let w = 0; w < 2; w++) {
    const waveR = baseR * (1.02 + w * 0.24 + shimmer * 0.12);
    ctx.strokeStyle = rgba(airRgb, (w === 0 ? 0.34 : 0.18) * intensity);
    ctx.lineWidth = Math.max(2.5, ph.palm.laneW * (w === 0 ? 0.16 : 0.09));
    ctx.beginPath();
    ctx.arc(cx, cy, waveR, startA, endA);
    ctx.stroke();
  }

  ctx.strokeStyle = rgba(airCoreRgb, 0.76 * intensity);
  ctx.lineWidth = Math.max(1.8, ph.palm.laneW * 0.055);
  ctx.beginPath();
  ctx.arc(cx, cy, baseR * (1.02 + shimmer * 0.12), startA + 0.14, endA - 0.14);
  ctx.stroke();

  const rawArrowY = cy + (isDown ? baseR * 0.88 : -baseR * 0.92);
  const arrowY = clamp(rawArrowY, deckTopY + 20, stageH - 18);
  const arrowSize = clamp(ph.palm.laneW * 0.24, 6, 12);
  ctx.strokeStyle = rgba(airRgb, 0.92 * intensity);
  ctx.lineWidth = Math.max(2.0, ph.palm.laneW * 0.065);
  ctx.lineJoin = 'round';
  for (let k = 0; k < 2; k++) {
    const oy = arrowY + (isDown ? k * arrowSize * 0.62 : -k * arrowSize * 0.62);
    const sgn = isDown ? -1 : 1;
    ctx.beginPath();
    ctx.moveTo(cx - arrowSize, oy + sgn * arrowSize * 0.55);
    ctx.lineTo(cx, oy);
    ctx.lineTo(cx + arrowSize, oy + sgn * arrowSize * 0.55);
    ctx.stroke();
  }

  ctx.restore();
}

function drawForearmAndWrist(ctx, ph, baseOpacity) {
  ctx.save();
  ctx.globalAlpha = clamp(baseOpacity * 0.97, 0.1, 1);

  const wrist = ph.wrist;
  const elbow = ph.elbow;
  const shoulder = ph.shoulder;

  const forearmVec = sub2d(wrist, elbow);
  const fDir = norm2d(forearmVec, 0, -1);
  let fRadial = { x: -fDir.y, y: fDir.x };
  if (dot2d(fRadial, ph.radialVec) < 0) {
    fRadial = scale2d(fRadial, -1);
  }
  const fUlnar = scale2d(fRadial, -1);

  const upperVec = sub2d(elbow, shoulder);
  const uDir = norm2d(upperVec, fDir.x, fDir.y);
  let uRadial = { x: -uDir.y, y: uDir.x };
  if (dot2d(uRadial, fRadial) < 0) {
    uRadial = scale2d(uRadial, -1);
  }

  const wristHalfW = wrist.laneW * 0.82;
  const bulgePt = lerp2d(wrist, elbow, 0.60);
  const bulgeLaneW = lerp(wrist.laneW, elbow.laneW, 0.60);
  const bulgeRadialW = bulgeLaneW * 1.16;
  const bulgeUlnarW = bulgeLaneW * 1.08;
  const elbowHalfW = elbow.laneW * 1.04;
  const shoulderHalfW = shoulder.laneW * 1.30;

  const wristCap = add2d(wrist, scale2d(fDir, wrist.laneW * 0.16));
  const wR = add2d(wristCap, scale2d(fRadial, wristHalfW));
  const wU = add2d(wristCap, scale2d(fUlnar, wristHalfW * 0.96));

  const bR = add2d(bulgePt, scale2d(fRadial, bulgeRadialW));
  const bU = add2d(bulgePt, scale2d(fUlnar, bulgeUlnarW));

  const eR = add2d(elbow, scale2d(fRadial, elbowHalfW));
  const eU = add2d(elbow, scale2d(fUlnar, elbowHalfW));

  const sR = add2d(shoulder, scale2d(uRadial, shoulderHalfW));
  const sU = add2d(shoulder, scale2d(uRadial, -shoulderHalfW));

  if (dist2d(elbow, shoulder) > 4) {
    ctx.beginPath();
    ctx.moveTo(eR.x, eR.y);
    ctx.lineTo(sR.x, sR.y);
    ctx.lineTo(sU.x, sU.y);
    ctx.lineTo(eU.x, eU.y);
    ctx.closePath();
    ctx.fillStyle = '#152035';
    ctx.fill();
  }

  const wristNeckR = add2d(lerp2d(wrist, bulgePt, 0.35), scale2d(fRadial, wristHalfW * 1.03));
  const wristNeckU = add2d(lerp2d(wrist, bulgePt, 0.32), scale2d(fUlnar, wristHalfW * 1.00));

  ctx.beginPath();
  ctx.moveTo(wR.x, wR.y);
  ctx.bezierCurveTo(wristNeckR.x, wristNeckR.y, bR.x, bR.y, eR.x, eR.y);
  ctx.lineTo(eU.x, eU.y);
  ctx.bezierCurveTo(bU.x, bU.y, wristNeckU.x, wristNeckU.y, wU.x, wU.y);
  ctx.closePath();

  ctx.fillStyle = ph.isAir ? '#e7baa0' : '#dba98e';
  ctx.fill();

  const hiTop = lerp2d(wrist, elbow, 0.08);
  const hiBot = lerp2d(wrist, elbow, 0.44);
  ctx.strokeStyle = 'rgba(255, 240, 228, 0.16)';
  ctx.lineWidth = Math.max(4, wristHalfW * 0.62);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(hiTop.x, hiTop.y);
  ctx.lineTo(hiBot.x, hiBot.y);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(wR.x, wR.y);
  ctx.bezierCurveTo(wristNeckR.x, wristNeckR.y, bR.x, bR.y, eR.x, eR.y);
  ctx.lineTo(eU.x, eU.y);
  ctx.bezierCurveTo(bU.x, bU.y, wristNeckU.x, wristNeckU.y, wU.x, wU.y);
  ctx.closePath();
  ctx.strokeStyle = '#090e1a';
  ctx.lineWidth = 2.6;
  ctx.stroke();

  const cuffTop = lerp2d(wrist, elbow, 0.48);
  const cuffLaneW = lerp(wrist.laneW, elbow.laneW, 0.48);
  const cR = add2d(cuffTop, scale2d(fRadial, cuffLaneW * 1.05));
  const cU = add2d(cuffTop, scale2d(fUlnar, cuffLaneW * 1.00));

  ctx.fillStyle = '#152035';
  ctx.beginPath();
  ctx.moveTo(cR.x, cR.y);
  ctx.lineTo(eR.x, eR.y);
  ctx.lineTo(eU.x, eU.y);
  ctx.lineTo(cU.x, cU.y);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = ph.theme.rim;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(cU.x, cU.y);
  ctx.lineTo(cR.x, cR.y);
  ctx.stroke();

  const isDownAir = String(ph.airDir || '').toUpperCase().includes('DOWN');
  const rimRgb = ph.isAir
    ? (isDownAir ? [244, 114, 182] : [52, 211, 153])
    : ph.theme.rgb;
  ctx.lineWidth = ph.isAir ? 2.0 : 1.3;
  ctx.strokeStyle = rgba(rimRgb, ph.isAir ? 0.72 : ph.isCross ? 0.65 : 0.42);
  ctx.beginPath();
  ctx.moveTo(wR.x, wR.y);
  ctx.bezierCurveTo(wristNeckR.x, wristNeckR.y, bR.x, bR.y, eR.x, eR.y);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(eU.x, eU.y);
  ctx.bezierCurveTo(bU.x, bU.y, wristNeckU.x, wristNeckU.y, wU.x, wU.y);
  ctx.stroke();

  ctx.restore();
}

function drawDorsalPalm(ctx, ph, baseOpacity) {
  ctx.save();
  ctx.globalAlpha = clamp(baseOpacity * 0.96, 0.1, 1);

  const hasActiveFinger = ph.fingers.some((f) => f.active);
  const anchors = computePalmAnchors(ph, false);

  tracePalmPath(ctx, anchors);
  ctx.fillStyle = ph.isAir ? '#eec2a8' : (hasActiveFinger ? '#e7b89c' : '#d6a489');
  ctx.fill();

  const palmCenter = lerp2d(ph.wrist, ph.fingers[2].mcp, 0.56);
  const palmAngle = Math.atan2(ph.armAxis.y, ph.armAxis.x);
  ctx.fillStyle = ph.isAir ? 'rgba(255, 245, 236, 0.20)' : 'rgba(255, 242, 232, 0.14)';
  traceEllipse(
    ctx,
    palmCenter.x,
    palmCenter.y,
    ph.palm.laneW * 0.72,
    ph.palm.laneW * 0.96,
    palmAngle
  );
  ctx.fill();

  const thenarPos = lerp2d(anchors.wristRadial, ph.fingers[0].mcp, 0.52);
  ctx.fillStyle = 'rgba(255, 238, 224, 0.13)';
  traceEllipse(
    ctx,
    thenarPos.x,
    thenarPos.y,
    ph.palm.laneW * 0.34,
    ph.palm.laneW * 0.52,
    palmAngle + (ph.hand === 'L' ? 0.35 : -0.35)
  );
  ctx.fill();

  ctx.strokeStyle = 'rgba(116, 68, 46, 0.18)';
  ctx.lineWidth = Math.max(1.2, ph.palm.laneW * 0.048);
  ctx.lineCap = 'round';
  for (let i = 1; i <= 3; i++) {
    const midKnuckle = lerp2d(ph.fingers[i].mcp, ph.fingers[i + 1].mcp, 0.5);
    const valleyStart = lerp2d(midKnuckle, ph.wrist, 0.44);
    const valleyEnd = lerp2d(midKnuckle, ph.wrist, 0.08);
    ctx.beginPath();
    ctx.moveTo(valleyStart.x, valleyStart.y);
    ctx.lineTo(valleyEnd.x, valleyEnd.y);
    ctx.stroke();
  }

  const knuckleRot = Math.atan2(ph.radialVec.y, ph.radialVec.x);
  for (let i = 1; i <= 4; i++) {
    const f = ph.fingers[i];
    const rx = clamp(f.mcp.laneW * 0.13, 2.4, 6.2);
    const ry = clamp(f.mcp.laneW * 0.085, 1.7, 4.2);

    ctx.fillStyle = 'rgba(112, 66, 46, 0.18)';
    traceEllipse(ctx, f.mcp.x - ph.armAxis.x * 1.4, f.mcp.y - ph.armAxis.y * 1.4, rx * 1.12, ry * 1.05, knuckleRot);
    ctx.fill();

    ctx.fillStyle = f.active ? 'rgba(255, 245, 236, 0.42)' : 'rgba(255, 240, 228, 0.24)';
    traceEllipse(ctx, f.mcp.x, f.mcp.y, rx, ry, knuckleRot);
    ctx.fill();
  }

  tracePalmPath(ctx, anchors);
  ctx.strokeStyle = '#090e1a';
  ctx.lineWidth = 2.6;
  ctx.lineJoin = 'round';
  ctx.stroke();

  const isDownAir = String(ph.airDir || '').toUpperCase().includes('DOWN');
  const rimRgb = ph.isAir
    ? (isDownAir ? [244, 114, 182] : [52, 211, 153])
    : ph.theme.rgb;
  ctx.strokeStyle = rgba(rimRgb, ph.isAir ? 0.85 : (ph.isCross ? 0.72 : 0.44));
  ctx.lineWidth = ph.isAir ? 2.1 : 1.25;
  ctx.stroke();

  const emblemPos = lerp2d(ph.wrist, ph.palm, 0.26);
  const badgeR = clamp(ph.wrist.laneW * 0.22, 6.5, 9.8);
  ctx.fillStyle = ph.theme.labelBg;
  ctx.strokeStyle = rgba(ph.theme.rgb, 0.78);
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(emblemPos.x, emblemPos.y, badgeR, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#f8fafc';
  ctx.font = `700 ${Math.round(badgeR * 1.12)}px ${FONT_MONO}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(ph.hand, emblemPos.x, emblemPos.y + 0.5);

  ctx.restore();
}

function drawArticulatedFinger(ctx, ph, f, baseOpacity) {
  ctx.save();

  const wMult = FINGER_WIDTH_MULT[f.num] || 1;
  const rMcp = clamp(f.mcp.laneW * 0.257 * wMult, 3.0, 12.6);
  const rPip = clamp(f.pip.laneW * 0.233 * wMult, 2.7, 11.4);
  const rDip = clamp(f.dip.laneW * 0.204 * wMult, 2.4, 10.2);
  const rTip = clamp(f.tip.laneW * 0.186 * wMult, 2.2, 9.2);

  const isPressing = f.active && !ph.isAir;
  const fingerAlpha = isPressing
    ? clamp(baseOpacity * 1.08, 0.55, 1)
    : ph.isAir
      ? clamp(baseOpacity * 0.98, 0.45, 1)
      : clamp(baseOpacity * 0.86, 0.35, 0.92);
  ctx.globalAlpha = fingerAlpha;

  const contact = getContactStyle(ph, f);
  const skinFill = ctx.createLinearGradient(f.mcp.x, f.mcp.y, f.tip.x, f.tip.y);
  skinFill.addColorStop(0, '#e4b497');
  skinFill.addColorStop(.55, isPressing ? '#ffe0c4' : '#eec3a7');
  skinFill.addColorStop(1, isPressing ? '#edb497' : '#d79e84');

  const segments = [
    [f.mcp, f.pip, rMcp, rPip],
    [f.pip, f.dip, rPip, rDip],
    [f.dip, f.tip, rDip, rTip],
  ];

  ctx.strokeStyle = '#6e4538';
  ctx.lineWidth = isPressing ? 1.2 : 1;
  ctx.lineJoin = 'round';
  for (const [pA, pB, rA, rB] of segments) {
    traceTaperedCapsule(ctx, pA, pB, rA, rB);
    ctx.stroke();
  }

  ctx.fillStyle = skinFill;
  for (const [pA, pB, rA, rB] of segments) {
    traceTaperedCapsule(ctx, pA, pB, rA, rB);
    ctx.fill();
  }

  ctx.strokeStyle = isPressing
    ? 'rgba(255, 246, 238, 0.30)'
    : 'rgba(255, 240, 230, 0.14)';
  ctx.lineCap = 'round';
  for (const [pA, pB, rA, rB] of segments) {
    const segLen = dist2d(pA, pB);
    if (segLen < 2) continue;
    const hStart = lerp2d(pA, pB, 0.18);
    const hEnd = lerp2d(pA, pB, 0.80);
    ctx.lineWidth = Math.max(1.2, (rA + rB) * 0.24);
    ctx.beginPath();
    ctx.moveTo(hStart.x, hStart.y);
    ctx.lineTo(hEnd.x, hEnd.y);
    ctx.stroke();
  }

  ctx.strokeStyle = isPressing ? 'rgba(128, 78, 56, 0.26)' : 'rgba(98, 58, 42, 0.22)';
  ctx.lineWidth = 1.0;
  ctx.lineCap = 'round';
  const joints = [
    [f.mcp, f.pip, f.dip, rPip],
    [f.pip, f.dip, f.tip, rDip],
  ];
  for (const [prevPt, jPt, nextPt, rJ] of joints) {
    const dir = norm2d(sub2d(nextPt, prevPt), ph.armAxis.x, ph.armAxis.y);
    const perp = { x: -dir.y, y: dir.x };
    const halfCrease = rJ * 0.56;
    ctx.beginPath();
    ctx.moveTo(jPt.x - perp.x * halfCrease, jPt.y - perp.y * halfCrease);
    ctx.lineTo(jPt.x + perp.x * halfCrease, jPt.y + perp.y * halfCrease);
    ctx.stroke();
  }

  if (isPressing) {
    traceTaperedCapsule(ctx, f.dip, f.tip, rDip, rTip);
    ctx.strokeStyle = rgba(contact.rgb, 0.82);
    ctx.lineWidth = 1.5;
    ctx.stroke();
  } else if (ph.isAir) {
    const isDownAir = String(ph.airDir || '').toUpperCase().includes('DOWN');
    const airRgb = isDownAir ? [244, 114, 182] : [52, 211, 153];
    traceTaperedCapsule(ctx, f.dip, f.tip, rDip, rTip);
    ctx.strokeStyle = rgba(airRgb, 0.45);
    ctx.lineWidth = 1.1;
    ctx.stroke();
  }

  let nailDir = norm2d(sub2d(f.tip, f.dip), 0, -1);
  if (nailDir.len < 1.5) nailDir = norm2d(sub2d(f.tip, f.mcp), ph.armAxis.x, ph.armAxis.y);
  const nailAngle = Math.atan2(nailDir.y, nailDir.x);
  const nailCenter = add2d(f.tip, scale2d(nailDir, -rTip * 0.18));
  const nailRx = Math.max(2.0, rTip * 0.72);
  const nailRy = Math.max(1.5, rTip * 0.56);

  traceEllipse(ctx, nailCenter.x, nailCenter.y, nailRx, nailRy, nailAngle);
  ctx.fillStyle = isPressing ? '#fbe7dc' : '#e5c8ba';
  ctx.fill();

  if (isPressing) {

    traceEllipse(ctx, nailCenter.x, nailCenter.y, nailRx, nailRy, nailAngle);
    ctx.fillStyle = rgba(contact.rgb, 0.22);
    ctx.fill();
  }

  ctx.strokeStyle = isPressing ? 'rgba(130, 82, 64, 0.48)' : 'rgba(104, 66, 52, 0.36)';
  ctx.lineWidth = 0.85;
  ctx.stroke();

  ctx.restore();
}

function drawCalloutsAndBanners(ctx, geom, projectedHands, pose, options) {
  if (!pose || !pose.wristCrossed || projectedHands.length !== 2) return;

  const stageW = geom.width || 960;
  const stageH = geom.height || 640;
  const minY = (Number.isFinite(geom.deckTopY) ? geom.deckTopY : 0) + 16;

  ctx.save();
  ctx.globalAlpha = clamp((options.opacity ?? 0.85) + 0.12, 0.55, 1);

  const pA = projectedHands[0].wrist;
  const pB = projectedHands[1].wrist;
  const cx = clamp((pA.x + pB.x) * 0.5, 56, stageW - 56);
  const cy = clamp((pA.y + pB.y) * 0.5 - 16, minY, stageH - 18);
  const tag = '✕ 交叉出张';
  ctx.font = `700 10.5px ${FONT_SANS}`;
  const tw = measureTextWidth(ctx, tag, 7.2) + 16;
  const th = 19;

  drawRoundedRectPath(ctx, cx - tw * 0.5, cy - th * 0.5, tw, th, 9.5);
  ctx.fillStyle = 'rgba(49, 14, 46, 0.88)';
  ctx.fill();
  ctx.strokeStyle = '#f472b6';
  ctx.lineWidth = 1.3;
  ctx.stroke();

  ctx.fillStyle = '#fbcfe8';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(tag, cx, cy + 0.5);

  ctx.restore();
}

export function renderRealisticHandsOverlay(ctx, geom, pose, options = {}) {
  if (!ctx || !geom || !pose) return;
  if (typeof geom.projectDeck !== 'function' && typeof geom.project !== 'function') return;

  const opts = {
    opacity: Number.isFinite(options.opacity) ? clamp(options.opacity, 0.05, 1) : 0.88,

    highlightMultiFinger: options.highlightMultiFinger !== false,
    showShadows: options.showShadows !== false,
    showAirFx: options.showAirFx !== false,
  };

  const rawHands = [];
  if (pose.L) rawHands.push({ ...pose.L, hand: 'L' });
  if (pose.R) rawHands.push({ ...pose.R, hand: 'R' });
  if (rawHands.length === 0) return;

  const projectedHands = rawHands.map((hp) => buildProjectedHand(geom, hp));

  projectedHands.sort((a, b) => a.elevation - b.elevation);

  ctx.save();

  if (Number.isFinite(geom.deckTopY)) {
    const clipW = Math.max(1, geom.width || 960);
    const clipH = Math.max(1, (geom.height || 640) - geom.deckTopY);
    ctx.beginPath();
    ctx.rect(0, geom.deckTopY, clipW, clipH);
    ctx.clip();
  }

  for (const ph of projectedHands) {
    drawGlassContactFx(ctx, ph, pose.ms || 0, opts.opacity, opts.highlightMultiFinger);

  }

  for (const ph of projectedHands) {
    if (opts.showShadows) {
      drawHandGroundShadow(ctx, ph, opts.opacity);
    }
    if (opts.showAirFx) {
      drawAirMotionFx(ctx, ph, pose.ms || 0, opts.opacity, geom);
    }

    drawForearmAndWrist(ctx, ph, opts.opacity);
    drawDorsalPalm(ctx, ph, opts.opacity);

    const orderedFingers = [...ph.fingers].sort((a, b) => {
      const sa = (a.holding ? 3 : a.active ? 2 : 0) + (a.num === 1 ? 0.2 : 0);
      const sb = (b.holding ? 3 : b.active ? 2 : 0) + (b.num === 1 ? 0.2 : 0);
      return sa - sb;
    });
    for (const f of orderedFingers) {
      drawArticulatedFinger(ctx, ph, f, opts.opacity);
    }
  }

  drawCalloutsAndBanners(ctx, geom, projectedHands, pose, opts);

  ctx.restore();
}
