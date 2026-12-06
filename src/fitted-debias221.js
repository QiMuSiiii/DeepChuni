// v221 · Gaussian-kernel continuous debias for frozen deleted-song fits.
// Replaces the old 12.80 / 13.90 tier medians with a smooth local estimate.
// Input rows: [{ prior, delta }] where delta = rawFit - prior.

export const FITTED_DEBIAS_BANDWIDTH = 0.45;

export function createGaussianDebias(rows, bandwidth = FITTED_DEBIAS_BANDWIDTH) {
  const points = (rows || [])
    .map(row => ({ prior: Number(row.prior), delta: Number(row.delta) }))
    .filter(row => Number.isFinite(row.prior) && Number.isFinite(row.delta))
    .sort((a, b) => a.prior - b.prior);
  const bw = Number.isFinite(bandwidth) && bandwidth > 0 ? bandwidth : FITTED_DEBIAS_BANDWIDTH;
  return function debiasAt(prior) {
    const x = Number(prior);
    if (!Number.isFinite(x) || !points.length) return 0;
    let num = 0;
    let den = 0;
    for (const point of points) {
      const z = (x - point.prior) / bw;
      if (Math.abs(z) > 8) continue;
      const weight = Math.exp(-0.5 * z * z);
      num += weight * point.delta;
      den += weight;
    }
    return den > 0 ? num / den : 0;
  };
}
