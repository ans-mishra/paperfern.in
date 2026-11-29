/**
 * Leaf motif taken from the logo: the cut-out leaf inside the "P"
 * (two quadratic curves between the same two tips), with a stalk,
 * a midrib and paired veins added for decorative use.
 */
type Pt = [number, number];

// Logo leaf, in the logo's own units.
const A: Pt = [19.98, 39.93]; // base
const B: Pt = [46.02, 18.07]; // tip
const C1: Pt = [23.36, 17.51]; // upper edge control
const C2: Pt = [42.64, 40.49]; // lower edge control

const q = (p0: Pt, c: Pt, p1: Pt, t: number): Pt => [
  (1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * c[0] + t * t * p1[0],
  (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * c[1] + t * t * p1[1],
];
const lerp = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

export interface LeafPaths {
  outline: string;
  rib: string;
  veins: string;
}

/**
 * Leaf paths fitted into a size×size box, base at lower-left, tip at upper-right
 * (rotate the element to orient it). `veins` = pairs of veins per side.
 */
export function leafPaths(size = 300, veins = 5): LeafPaths {
  const cx = (A[0] + B[0]) / 2;
  const cy = (A[1] + B[1]) / 2;
  const k = (size * 0.78) / Math.hypot(B[0] - A[0], B[1] - A[1]);
  // centre the leaf + stalk in the box
  const T = (p: Pt): Pt => [(p[0] - cx) * k + size / 2 + size * 0.04, (p[1] - cy) * k + size / 2 - size * 0.04];
  const f = (p: Pt) => `${T(p)[0].toFixed(2)},${T(p)[1].toFixed(2)}`;

  const outline = `M${f(A)} Q${f(C1)} ${f(B)} Q${f(C2)} ${f(A)} Z`;
  const stalk = lerp(A, B, -0.14);
  const rib = `M${f(stalk)} L${f(lerp(A, B, 0.96))}`;
  let v = '';
  for (let i = 0; i < veins; i++) {
    const t = 0.16 + (i / veins) * 0.7;
    const m = lerp(A, B, t);
    for (const [c] of [[C1], [C2]] as const) {
      const edge = q(A, c, B, Math.min(0.97, t + 0.17));
      const end = lerp(m, edge, 0.86);
      const ctrl = lerp(lerp(m, edge, 0.5), lerp(A, B, t + 0.1), 0.35);
      v += `M${f(m)} Q${f(ctrl)} ${f(end)} `;
    }
  }
  return { outline, rib, veins: v.trim() };
}
