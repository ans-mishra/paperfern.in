/**
 * Procedural fern frond. Produces closed leaflet polygons along a curved rachis,
 * shared by canvas textures (logo on boxes) and inline SVG decorations.
 */
export interface FernOptions {
  length?: number; // total rachis length in units
  curl?: number; // bend of the stem
  pinnae?: number; // leaflets per side
  width?: number; // max leaflet length
  seed?: number;
}

export interface FernShape {
  stem: [number, number][];
  leaves: [number, number][][];
}

export function fern(opts: FernOptions = {}): FernShape {
  const { length = 100, curl = 0.35, pinnae = 14, width = 26 } = opts;
  const stem: [number, number][] = [];
  const steps = 60;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const a = -Math.PI / 2 + curl * t * t * 2.2;
    const prev = stem[i - 1] ?? [0, 0];
    const ds = length / steps;
    stem.push(i === 0 ? [0, 0] : [prev[0] + Math.cos(a) * ds, prev[1] + Math.sin(a) * ds]);
  }
  const leaves: [number, number][][] = [];
  for (let k = 0; k < pinnae; k++) {
    const t = 0.08 + (k / pinnae) * 0.86;
    const idx = Math.floor(t * steps);
    const p = stem[idx];
    const q = stem[Math.min(idx + 1, steps)];
    const ang = Math.atan2(q[1] - p[1], q[0] - p[0]);
    const size = width * Math.sin(Math.PI * (0.25 + t * 0.75)) * (1 - t * 0.55);
    for (const side of [-1, 1]) {
      const la = ang + side * (Math.PI / 2.6);
      const len = size;
      const w = len * 0.28;
      const tip: [number, number] = [p[0] + Math.cos(la) * len, p[1] + Math.sin(la) * len];
      const nx = Math.cos(la + Math.PI / 2) * w;
      const ny = Math.sin(la + Math.PI / 2) * w;
      const mid: [number, number] = [p[0] + Math.cos(la) * len * 0.45, p[1] + Math.sin(la) * len * 0.45];
      leaves.push([p, [mid[0] + nx, mid[1] + ny], tip, [mid[0] - nx, mid[1] - ny]]);
    }
  }
  return { stem, leaves };
}

/** Render a fern as an SVG path `d` string (smooth leaflets via quadratic curves). */
export function fernPath(opts: FernOptions = {}, ox = 0, oy = 0): { stem: string; leaves: string } {
  const f = fern(opts);
  const stem = 'M' + f.stem.map(([x, y]) => `${(x + ox).toFixed(1)},${(y + oy).toFixed(1)}`).join(' L');
  const leaves = f.leaves
    .map(([b, l, t, r]) =>
      `M${(b[0] + ox).toFixed(1)},${(b[1] + oy).toFixed(1)} Q${(l[0] + ox).toFixed(1)},${(l[1] + oy).toFixed(1)} ${(t[0] + ox).toFixed(1)},${(t[1] + oy).toFixed(1)} Q${(r[0] + ox).toFixed(1)},${(r[1] + oy).toFixed(1)} ${(b[0] + ox).toFixed(1)},${(b[1] + oy).toFixed(1)}Z`,
    )
    .join('');
  return { stem, leaves };
}

export function drawFern(ctx: CanvasRenderingContext2D, x: number, y: number, opts: FernOptions & { color: string; lineWidth?: number }) {
  const f = fern(opts);
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = opts.color;
  ctx.fillStyle = opts.color;
  ctx.lineWidth = opts.lineWidth ?? 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  f.stem.forEach(([sx, sy], i) => (i ? ctx.lineTo(sx, sy) : ctx.moveTo(sx, sy)));
  ctx.stroke();
  for (const [b, l, t, r] of f.leaves) {
    ctx.beginPath();
    ctx.moveTo(b[0], b[1]);
    ctx.quadraticCurveTo(l[0], l[1], t[0], t[1]);
    ctx.quadraticCurveTo(r[0], r[1], b[0], b[1]);
    ctx.fill();
  }
  ctx.restore();
}
