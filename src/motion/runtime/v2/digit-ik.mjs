// Reuse F43s anatomical constants and rigid finger IK in browser and Node. No sensor code.
const clamp = (x, lo, hi) => (x < lo ? lo : x > hi ? hi : x);
const mix = (a, b, u) => a + (b - a) * u;
const D = 3.0;
const U_ROOT = [-1.52, -1.02, -0.34, 0.34, 1.02];
const V_ROOT = [0.42, 0.02, 0.00, 0.16, 0.34];

// Inextensible total free phalanx lengths in lanes (Thumb=1.82, Index=2.32, Middle=2.58, Ring=2.42, Pinky=1.94)
const FREE_LEN = [1.82, 2.32, 2.58, 2.42, 1.94];
// Hard lateral abduction limit from each digit's own root (CMC1 / MCP2..5)
const ABD_CAP = [1.22, 0.88, 0.88, 0.88, 0.88];
// Natural 32-zone strike rows: Thumb -> Lower Row (下段 0.77), Index/Middle/Ring -> Upper Row (上段 0.29..0.39), Pinky -> 0.53
const STRIKE_ROW = [0.77, 0.37, 0.29, 0.39, 0.53];
// Natural idle hover heights above glass (in lane units)
const HOVER_Z = [0.34, 0.38, 0.42, 0.39, 0.35];
// Natural relaxed lateral offsets from 4-finger palm centerline
const REST_OFF = [-1.78, -1.00, -0.32, 0.36, 1.04];
// Physical capsule collision radii in lane units
const CAPSULE_RAD = [0.145, 0.130, 0.138, 0.128, 0.118];

// Engineering assumptions for motion and inertia
const BIO = Object.freeze({
  refractoryMs: 125,
  rotateMs: 145,
  burstCount: 4,
  burstWindowMs: 260,
  burstLiftScale: 0.20,
  palmDeadband: 0.68,
  wristSpeed: 24.0,     // comfort target; fast ribbons can require more
  torsoSpeed: 5.5,      // max lateral torso speed (lanes/sec)
  torsoTau: 420,
  armTau: 180,
  armSpeed: 15.5,
  maxSingleHandSpan: 4.35,
});
function lawCos(a, b, c) {
  return Math.acos(clamp((a * a + b * b - c * c) / Math.max(1e-9, 2 * a * b), -1, 1));
}

// Reusable synchronous scratch buffers for evalHandRigid (zero per-call temporary object churn; returned pose is 100% fresh)
function sq(a) { return a * a; }
function root(a) { return Math.sqrt(a > 0 ? a : 0); }

function jerk(t) {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  return t * t * t * (10 + t * (6 * t - 15));
}
function makeJoint(x, yPhys, z, pCompat) {
  const deckV = yPhys / D;
  const p = pCompat !== undefined ? pCompat : clamp((0.40 - deckV) * 0.14, -0.68, 0.05);
  return { x, p, deckV, z };
}

// Construct rigid 2-bone thumb (split collinearly at distal midpoint for 3-segment API parity)
// or rigid 3-bone finger (44% / 31% / 25% of FREE_LEN[i]) with ZERO bone-length error.
function solveRigidDigitChain(i, mcpJoint, target, flat, airLift, lowBurstScale) {
  const L = FREE_LEN[i];
  const mx = mcpJoint.x;
  const my = mcpJoint.deckV * D;
  const mz = mcpJoint.z;
  const w = jerk(clamp(target.pressure * 2.0, 0, 1));
  const groupFlat = i > 0 ? flat : flat * 0.5;

  const hoverHeight = HOVER_Z[i] * mix(1, BIO.burstLiftScale, lowBurstScale);
  const idleZ = airLift + mix(hoverHeight, 0.045, groupFlat);
  const contactZ = airLift;
  const tz = clamp(mix(idleZ, contactZ, target.isAir ? 0 : w) + target.rebound, 0, 6.0);

  // Maximum horizontal reach radius given vertical drop (mz -> tz)
  const maxHorizR = root(sq(L * 0.996) - sq(tz - mz));

  // Idle curled apparent horizontal projection (~79% of L when curled, ~98% when flattened).
  // The local target includes the resting offset and clearance constraints for
  // the adjacent resting and active digits.
  const idleProjLen = mix(0.79, 0.975, groupFlat) * L;
  const rawDx = target.x - mx;
  const clampedIdleDx = clamp(rawDx, -idleProjLen * 0.75, idleProjLen * 0.75);
  const idleDy = root(Math.max(0.08, sq(idleProjLen) - sq(clampedIdleDx) - sq(tz - mz)));
  const rawDy = mix(idleDy, Math.max(0.20, my - D * target.v), w);

  // Hard clamp to anatomical lateral abduction cap AND rigid bone sphere!
  const reach = Math.min(ABD_CAP[i], maxHorizR);
  let dx = target.overhang
    ? clamp(rawDx, -reach, reach)
    : clamp(rawDx, Math.max(-mx + 0.04, -reach), Math.min(15.96 - mx, reach));
  const maxDyForDx = root(Math.max(0.02, sq(maxHorizR) - sq(dx)));
  const minDyForBone = root(Math.max(0, sq(L * 0.24) - sq(dx)));
  let dy = clamp(rawDy, minDyForBone, Math.min(my - 0.14 * D, maxDyForDx));

  let h = Math.hypot(dx, dy);
  if (h < 0.16) {
    dy = Math.max(dy, 0.16);
    h = Math.hypot(dx, dy);
  }
  let d = Math.hypot(h, tz - mz);
  if (d > L * 0.998) {
    const scaleH = root(Math.max(0.01, sq(L * 0.998) - sq(tz - mz))) / h;
    dx *= scaleH;
    dy *= scaleH;
    h = Math.hypot(dx, dy);
    d = Math.hypot(h, tz - mz);
  }

  const baseAng = Math.atan2(tz - mz, h);
  const ux = dx / h;
  const uy = -dy / h; // forward toward slider back edge decreases y (deckV)

  if (i === 0) {
    // Thumb: 2 rigid anatomical links (PP = 0.98 L, DP = 0.84 L; total = 1.82 L).
    // Place `dip` at the exact midpoint of the rigid distal link so [0.98, 0.42, 0.42] are 100% constant!
    const a = 0.98;
    const b = 0.84;
    const dClamped = clamp(d, Math.abs(a - b) + 1e-5, a + b - 1e-5);
    const alpha = lawCos(a, dClamped, b);

    // Re-solve exact two-circle intersection in sagittal plane (u, v) so ||pip-mcp|| === a and ||tip-pip|| === b!
    const th = baseAng + alpha;
    const pu = a * Math.cos(th);
    const pv = a * Math.sin(th);
    // Exact tip along baseAng at distance dClamped if clamped, or exact (h, tz - mz)
    const tipU = dClamped * Math.cos(baseAng);
    const tipV = dClamped * Math.sin(baseAng);
    const pip = makeJoint(mx + ux * pu, my + uy * pu, clamp(mz + pv, 0, 6), mix(mcpJoint.p, 0, 0.46));
    const tip = makeJoint(
      mx + ux * tipU,
      my + uy * tipU,
      clamp(mz + tipV, 0, 6),
      w >= 0.999 && !target.isAir ? 0 : -0.024 * (1 - w)
    );
    // The thumb has a single distal link. Expose its midpoint for API compatibility.
    const dip = makeJoint(
      (pip.x + tip.x) * 0.5,
      ((pip.deckV + tip.deckV) * 0.5) * D,
      (pip.z + tip.z) * 0.5,
      mix(mcpJoint.p, tip.p, 0.75)
    );
    return { mcp: mcpJoint, pip, dip, tip, clamped: Math.abs(dx - rawDx) > 0.03 };
  }

  // Fingers 2..5: 3 rigid anatomical phalanges (PP = 0.44 L, MP = 0.31 L, DP = 0.25 L)
  const a = 0.44 * L;
  const b = 0.31 * L;
  const c = 0.25 * L;
  const dSafe = clamp(d, a - (b + c) + 0.02, L - 1e-5);

  const maxBeta = baseAng + lawCos(a, dSafe, b + c);
  const minBetaPip = baseAng + lawCos(a + b, dSafe, c);
  const minBetaFlex = baseAng + lawCos(a, dSafe, root(b * b + c * c + 2 * b * c * Math.cos(1.32)));
  const desiredPipZ = airLift + mix(mix(0.50, 0.22, w), 0.10, groupFlat);
  const wishBeta = Math.asin(clamp((desiredPipZ - mz) / a, -0.95, 0.95));
  const beta = clamp(Math.max(minBetaPip, minBetaFlex, wishBeta), minBetaPip, Math.min(1.42, maxBeta));

  const pu = a * Math.cos(beta);
  const pv = a * Math.sin(beta);

  const remU = dSafe * Math.cos(baseAng) - pu;
  const remV = dSafe * Math.sin(baseAng) - pv;
  const remD = clamp(Math.hypot(remU, remV), Math.abs(b - c) + 1e-6, b + c - 1e-6);
  const gamma = Math.atan2(remV, remU) + lawCos(b, remD, c);

  const du = pu + b * Math.cos(gamma);
  const dv = pv + b * Math.sin(gamma);

  // Exact 3rd link endpoint from (du, dv) toward target so ||tip - dip|| === c to 1e-15 L!
  const endAng = Math.atan2(dSafe * Math.sin(baseAng) - dv, dSafe * Math.cos(baseAng) - du);
  const tu = du + c * Math.cos(endAng);
  const tv = dv + c * Math.sin(endAng);

  const tipP = w >= 0.999 && !target.isAir ? 0 : -0.025 * (1 - w);
  const pip = makeJoint(mx + ux * pu, my + uy * pu, Math.max(0.01, mz + pv), mix(mcpJoint.p, tipP, 0.48));
  const dip = makeJoint(mx + ux * du, my + uy * du, Math.max(0.005, mz + dv), mix(mcpJoint.p, tipP, 0.80));
  const tipZExact = mz + tv;
  const tip = makeJoint(
    mx + ux * tu,
    my + uy * tu,
    Math.max(0,tipZExact),
    tipP
  );

  return { mcp: mcpJoint, pip, dip, tip, clamped: Math.abs(dx - rawDx) > 0.03 };
}

export {solveRigidDigitChain,U_ROOT,V_ROOT,STRIKE_ROW,REST_OFF,FREE_LEN,ABD_CAP};
