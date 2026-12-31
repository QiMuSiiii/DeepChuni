// Fractions track the moving ribbon, not a fixed lane or an offset from
// its head. Endpoints leave a small inset so a finger stays in the key.
export const placedSlide=n=>n?.kind==='slide'&&Number.isFinite(n.slidePosition);
export function slideX(n,l,r,radius=0){
  const inset=Math.min((r-l)/2,Math.max(0,radius)+.12);
  return Math.max(l+inset,Math.min(r-inset,l+(r-l)*n.slidePosition));
}
