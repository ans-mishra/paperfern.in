import * as THREE from 'three';
import { LEAF } from '../lib/brand';
import { canvasFont } from '../lib/fonts';

/**
 * Procedural texture library. Every surface (kraft liner, printed panels,
 * flute edges, machine paint, pallet wood) is generated at runtime on a 2D
 * canvas — no image downloads — then cached. Resolution scales with the
 * adaptive quality tier so low-end devices allocate less GPU memory.
 */

const cache = new Map<string, THREE.Texture>();
let texScale = 1;
export function setTextureScale(s: number) {
  texScale = s;
}

function canvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = Math.max(64, Math.round(w * texScale));
  c.height = Math.max(64, Math.round(h * texScale));
  const ctx = c.getContext('2d')!;
  ctx.scale(c.width / w, c.height / h);
  return { c, ctx };
}

function toTexture(c: HTMLCanvasElement, color = true, repeat?: [number, number]) {
  const t = new THREE.CanvasTexture(c);
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (repeat) t.repeat.set(repeat[0], repeat[1]);
  t.needsUpdate = true;
  return t;
}

function cached<T extends THREE.Texture>(key: string, make: () => T): T {
  const hit = cache.get(key);
  if (hit) return hit as T;
  const t = make();
  cache.set(key, t);
  return t;
}

// Deterministic PRNG so every load looks identical.
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export const KRAFT_TONES = {
  natural: ['#B98A55', '#A87A47', '#C99B66'],
  light: ['#CFA674', '#C39761', '#DAB687'],
  dark: ['#8F6337', '#7E552D', '#9E7143'],
  white: ['#EEE7DA', '#E4DBCB', '#F5F0E6'],
} as const;
export type KraftTone = keyof typeof KRAFT_TONES;

/** Paint kraft paper fibres onto a context region. */
export function paintKraft(ctx: CanvasRenderingContext2D, w: number, h: number, tone: KraftTone, seed = 7) {
  const [base, dark, light] = KRAFT_TONES[tone];
  const r = rng(seed);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);
  // Cloudy formation (pulp density variations)
  for (let i = 0; i < 260; i++) {
    const x = r() * w, y = r() * h, rad = 20 + r() * 90;
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
    const c = r() > 0.5 ? dark : light;
    g.addColorStop(0, c + '22');
    g.addColorStop(1, c + '00');
    ctx.fillStyle = g;
    ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  // Fibres
  ctx.lineCap = 'round';
  for (let i = 0; i < 2600; i++) {
    const x = r() * w, y = r() * h;
    const len = 3 + r() * 14;
    const a = (r() - 0.5) * 0.9; // mostly machine-direction aligned
    ctx.strokeStyle = (r() > 0.55 ? dark : light) + (r() > 0.7 ? '55' : '30');
    ctx.lineWidth = 0.4 + r() * 0.9;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + Math.cos(a) * len * 0.5, y + Math.sin(a) * len * 0.5 + (r() - 0.5) * 2, x + Math.cos(a) * len, y + Math.sin(a) * len);
    ctx.stroke();
  }
  // Specks
  for (let i = 0; i < 500; i++) {
    ctx.fillStyle = r() > 0.5 ? '#3a2a1a33' : '#ffffff22';
    ctx.fillRect(r() * w, r() * h, 0.8 + r(), 0.8 + r());
  }
}

export function kraftTexture(tone: KraftTone = 'natural', repeat: [number, number] = [1, 1]) {
  const t = cached(`kraft-${tone}`, () => {
    const { c, ctx } = canvas(512, 512);
    paintKraft(ctx, 512, 512, tone);
    return toTexture(c);
  });
  if (repeat[0] === 1 && repeat[1] === 1) return t;
  const t2 = t.clone();
  t2.repeat.set(repeat[0], repeat[1]);
  t2.needsUpdate = true;
  return t2;
}

/** Grayscale fibre relief for bumpMap / roughnessMap. */
export function kraftBump() {
  return cached('kraft-bump', () => {
    const { c, ctx } = canvas(512, 512);
    const r = rng(3);
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 3000; i++) {
      const x = r() * 512, y = r() * 512, len = 3 + r() * 12, a = (r() - 0.5) * 0.9;
      ctx.strokeStyle = r() > 0.5 ? '#a0a0a055' : '#60606055';
      ctx.lineWidth = 0.5 + r();
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
      ctx.stroke();
    }
    return toTexture(c, false);
  });
}

// --- Logo & symbols ---------------------------------------------------------

let leafPaths: { mark: Path2D; word: Path2D } | null = null;

export function drawLogo(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number, color: string) {
  // Logo starts at x=-38 and is vertically centred on y=0 (in units of `scale`).
  leafPaths ??= { mark: new Path2D(LEAF.mark), word: new Path2D(LEAF.word) };
  const k = 0.64;
  const t = LEAF.wordTransform;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = color;
  ctx.translate(-38, -44 * k);
  ctx.scale(k, k);
  ctx.fill(leafPaths.mark, 'evenodd');
  ctx.translate(t.x, t.y);
  ctx.scale(t.k, t.k);
  ctx.fill(leafPaths.word);
  ctx.restore();
}

function symbolUp(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.lineWidth = 3;
  for (const dx of [-10, 10]) {
    ctx.beginPath();
    ctx.moveTo(dx, 18);
    ctx.lineTo(dx, -12);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(dx - 7, -6);
    ctx.lineTo(dx, -16);
    ctx.lineTo(dx + 7, -6);
    ctx.closePath();
    ctx.fill();
  }
  ctx.beginPath();
  ctx.moveTo(-22, 24);
  ctx.lineTo(22, 24);
  ctx.stroke();
  ctx.restore();
  void s;
}
function symbolFragile(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-12, -20);
  ctx.lineTo(12, -20);
  ctx.quadraticCurveTo(12, 2, 0, 4);
  ctx.quadraticCurveTo(-12, 2, -12, -20);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, 4);
  ctx.lineTo(0, 20);
  ctx.moveTo(-10, 22);
  ctx.lineTo(10, 22);
  ctx.moveTo(-2, -20);
  ctx.lineTo(3, -12);
  ctx.lineTo(-3, -6);
  ctx.stroke();
  ctx.restore();
}
function symbolDry(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, -4, 20, Math.PI, 0);
  ctx.closePath();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, -4);
  ctx.lineTo(0, 16);
  ctx.quadraticCurveTo(0, 22, -6, 20);
  ctx.stroke();
  for (const [dx, dy] of [[-16, -32], [0, -36], [16, -32]]) {
    ctx.beginPath();
    ctx.moveTo(dx, dy);
    ctx.lineTo(dx - 2, dy + 6);
    ctx.stroke();
  }
  ctx.restore();
}
function symbolRecycle(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI * 2) / 3);
    ctx.beginPath();
    ctx.arc(0, 0, 18, -0.2, 1.5);
    ctx.stroke();
    const ex = Math.cos(1.5) * 18, ey = Math.sin(1.5) * 18;
    ctx.beginPath();
    ctx.moveTo(ex - 6, ey - 4);
    ctx.lineTo(ex + 2, ey + 1);
    ctx.lineTo(ex - 5, ey + 7);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

/** Row of four flexo handling marks: this way up, fragile, keep dry, recyclable. */
export function drawHandlingSymbols(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number, gap = 90) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  symbolUp(ctx, 0, 0, 1);
  symbolFragile(ctx, gap, 0);
  symbolDry(ctx, gap * 2, 6);
  symbolRecycle(ctx, gap * 3, 0);
  ctx.restore();
}

export function canvasTexture(w: number, h: number, draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void, key?: string) {
  const make = () => {
    const { c, ctx } = canvas(w, h);
    draw(ctx, w, h);
    return toTexture(c);
  };
  return key ? cached(key, make) : make();
}

export type PrintStyle = 'brand' | 'plain' | 'mono' | 'retail' | 'offset';

/**
 * A printed box panel: kraft base + flexo print. `variant` picks the layout:
 * front = logo + tagline, side = handling marks + spec block, top = tape stripe.
 */
export function panelTexture(variant: 'front' | 'side' | 'top' | 'inside', tone: KraftTone = 'natural', style: PrintStyle = 'brand') {
  return cached(`panel-${variant}-${tone}-${style}`, () => {
    const W = 1024, H = 1024;
    const { c, ctx } = canvas(W, H);
    paintKraft(ctx, W, H, tone, variant.length * 13);
    if (style === 'plain' || variant === 'inside') return toTexture(c);
    if (style === 'offset') {
      paintOffset(ctx, W, H, variant);
      return toTexture(c);
    }
    const ink = style === 'retail' ? '#F6F1E7' : '#1B3A2B';
    if (style === 'retail') {
      // Full-bleed green band, ivory knockout print
      ctx.fillStyle = '#24503A';
      ctx.fillRect(0, H * 0.18, W, H * 0.64);
    }
    ctx.fillStyle = ink;
    ctx.strokeStyle = ink;
    if (variant === 'front') {
      drawLogo(ctx, W * 0.2, H * 0.44, 2.4, ink);
      ctx.font = canvasFont.sans(500, 34);
      ctx.globalAlpha = 0.85;
      ctx.fillText('ENGINEERED TO PROTECT · CRAFTED FROM PAPER', W * 0.2 - 90, H * 0.62);
      ctx.globalAlpha = 1;
      ctx.lineWidth = 2;
      ctx.strokeRect(36, 36, W - 72, H - 72);
    } else if (variant === 'side') {
      ctx.lineWidth = 2;
      ctx.strokeRect(36, 36, W - 72, H - 72);
      const sy = H * 0.3;
      ctx.save();
      ctx.scale(2, 2);
      symbolUp(ctx, (W * 0.22) / 2, sy / 2, 1);
      symbolFragile(ctx, (W * 0.42) / 2, sy / 2);
      symbolDry(ctx, (W * 0.62) / 2, sy / 2 + 6);
      symbolRecycle(ctx, (W * 0.8) / 2, sy / 2);
      ctx.restore();
      ctx.font = '500 30px "IBM Plex Mono", monospace';
      // Neutral print: no unconfirmed grade/burst figures on the model.
      const lines = ['CORRUGATED FIBREBOARD', 'MADE IN VAPI, GUJARAT, INDIA', '100% PAPER-BASED', 'PLEASE RECYCLE'];
      lines.forEach((l, i) => ctx.fillText(l, W * 0.18, H * 0.55 + i * 48));
      drawLogo(ctx, W * 0.24, H * 0.9, 0.9, ink);
    } else if (variant === 'top') {
      // Tape strip across the flap seam
      ctx.fillStyle = '#C79B62';
      ctx.globalAlpha = 0.7;
      ctx.fillRect(W * 0.38, 0, W * 0.24, H);
      ctx.globalAlpha = 1;
      ctx.fillStyle = ink;
      ctx.save();
      ctx.translate(W / 2, H / 2);
      ctx.rotate(-Math.PI / 2);
      ctx.font = canvasFont.display(40);
      ctx.textAlign = 'center';
      ctx.fillText('PaperFern', 0, 14);
      ctx.restore();
    }
    return toTexture(c);
  });
}

/**
 * Offset (litho) print: a smooth white sheet carrying full-colour artwork —
 * a soft photographic gradient, colour bands and a knocked-out logo.
 */
function paintOffset(ctx: CanvasRenderingContext2D, W: number, H: number, variant: 'front' | 'side' | 'top') {
  ctx.fillStyle = '#FBFAF6';
  ctx.fillRect(0, 0, W, H);
  if (variant === 'top') {
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#24503A');
    g.addColorStop(1, '#3F7A5A');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    drawLogo(ctx, W * 0.3, H * 0.5, 1.4, '#FBFAF6');
    return;
  }
  // "Photograph": layered gradient landscape
  const top = variant === 'front' ? H * 0.08 : H * 0.08;
  const ph = variant === 'front' ? H * 0.58 : H * 0.42;
  const sky = ctx.createLinearGradient(0, top, 0, top + ph);
  sky.addColorStop(0, '#F3C98B');
  sky.addColorStop(0.55, '#E59A5C');
  sky.addColorStop(1, '#B5573A');
  ctx.fillStyle = sky;
  ctx.fillRect(W * 0.06, top, W * 0.88, ph);
  ctx.save();
  ctx.beginPath();
  ctx.rect(W * 0.06, top, W * 0.88, ph);
  ctx.clip();
  const sun = ctx.createRadialGradient(W * 0.68, top + ph * 0.42, 10, W * 0.68, top + ph * 0.42, W * 0.22);
  sun.addColorStop(0, 'rgba(255,244,214,0.95)');
  sun.addColorStop(1, 'rgba(255,244,214,0)');
  ctx.fillStyle = sun;
  ctx.fillRect(0, top, W, ph);
  const hills: [string, number, number][] = [['#5E8A5A', 0.62, 0.9], ['#3F7A5A', 0.74, 1.4], ['#24503A', 0.86, 2.1]];
  for (const [col, yy, f] of hills) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(0, top + ph);
    for (let x = 0; x <= W; x += 16) ctx.lineTo(x, top + ph * yy + Math.sin(x / W * Math.PI * f + yy * 7) * ph * 0.07);
    ctx.lineTo(W, top + ph);
    ctx.fill();
  }
  ctx.restore();
  // Colour bands + logo
  const by = top + ph + H * 0.04;
  ['#24503A', '#C79B62', '#E59A5C', '#3F7A5A'].forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.fillRect(W * 0.06 + i * W * 0.22, by, W * 0.2, H * 0.025);
  });
  if (variant === 'front') {
    drawLogo(ctx, W * 0.2, by + H * 0.13, 1.9, '#1B3A2B');
    ctx.font = canvasFont.sans(500, 30);
    ctx.fillStyle = '#3F403B';
    ctx.fillText('ENGINEERED TO PROTECT · CRAFTED FROM PAPER', W * 0.2 - 70, by + H * 0.25);
  } else {
    ctx.font = '500 30px "IBM Plex Mono", monospace';
    ctx.fillStyle = '#3F403B';
    ['OFFSET PRINTED CARTON', 'MADE IN VAPI, GUJARAT, INDIA', 'PLEASE RECYCLE'].forEach((l, i) => ctx.fillText(l, W * 0.1, by + H * 0.12 + i * 46));
  }
}

/** Board edge: two liners with a sine flute between, for cut edges. */
export function fluteEdgeTexture(ply: 3 | 5 = 3) {
  return cached(`edge-${ply}`, () => {
    const W = 512, H = ply === 3 ? 64 : 112;
    const { c, ctx } = canvas(W, H);
    ctx.fillStyle = '#6E4C2C';
    ctx.fillRect(0, 0, W, H);
    const liner = '#C49460';
    const fl = '#B5864F';
    const lw = 6;
    const layers = ply === 3 ? 1 : 2;
    const gap = (H - lw * (layers + 1)) / layers;
    for (let L = 0; L <= layers; L++) {
      ctx.fillStyle = liner;
      ctx.fillRect(0, L * (gap + lw), W, lw);
    }
    for (let L = 0; L < layers; L++) {
      const top = lw + L * (gap + lw);
      ctx.strokeStyle = fl;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      for (let x = 0; x <= W; x += 2) {
        const y = top + gap / 2 + Math.sin((x / W) * Math.PI * 2 * 16) * (gap / 2 - 2);
        x ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.stroke();
    }
    return toTexture(c, true);
  });
}

/** Industrial machine paint: deep green enamel with wear and grime. */
export function machinePaint(color = '#24503A') {
  return cached(`paint-${color}`, () => {
    const S = 512;
    const { c, ctx } = canvas(S, S);
    const r = rng(11);
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, S, S);
    // broad, very soft mottling (uneven film build)
    for (let i = 0; i < 60; i++) {
      const x = r() * S, y = r() * S, rad = 40 + r() * 120;
      const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
      g.addColorStop(0, r() > 0.5 ? 'rgba(0,0,0,0.025)' : 'rgba(255,255,255,0.02)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    // fine orange-peel speckle
    for (let i = 0; i < 5000; i++) {
      ctx.fillStyle = r() > 0.5 ? 'rgba(0,0,0,0.03)' : 'rgba(255,255,255,0.025)';
      ctx.fillRect(r() * S, r() * S, 1.2, 1.2);
    }
    // sparse chips and handling marks, spread evenly so tiled faces show no seams
    for (let i = 0; i < 70; i++) {
      ctx.fillStyle = r() > 0.4 ? 'rgba(205,210,200,0.14)' : 'rgba(20,20,18,0.14)';
      const w = 1 + r() * 3;
      ctx.fillRect(r() * S, r() * S, w, w * (0.3 + r() * 0.6));
    }
    // occasional long, faint scuffs
    ctx.lineCap = 'round';
    for (let i = 0; i < 26; i++) {
      ctx.strokeStyle = 'rgba(255,255,255,0.05)';
      ctx.lineWidth = 0.6 + r() * 1.4;
      const x = r() * S, y = r() * S, a = r() * Math.PI, l = 10 + r() * 50;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
      ctx.stroke();
    }
    return toTexture(c);
  });
}

/** Roughness map shared by painted machine parts: mostly satin, scuffed edges rougher. */
export function paintRoughness() {
  return cached('paint-rough', () => {
    const S = 256;
    const { c, ctx } = canvas(S, S);
    const r = rng(13);
    ctx.fillStyle = '#6E6E6E';
    ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 70; i++) {
      const x = r() * S, y = r() * S, rad = 16 + r() * 60;
      const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
      g.addColorStop(0, r() > 0.5 ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.12)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    return toTexture(c, false);
  });
}

export function brushedMetal() {
  return cached('metal', () => {
    const W = 512, H = 512;
    const { c, ctx } = canvas(W, H);
    const r = rng(19);
    ctx.fillStyle = '#B4B7B5';
    ctx.fillRect(0, 0, W, H);
    // lathe/brush marks: long fine streaks
    for (let i = 0; i < 3200; i++) {
      const y = r() * H;
      ctx.strokeStyle = r() > 0.5 ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.07)';
      ctx.lineWidth = 0.3 + r() * 0.8;
      const x = r() * W * 0.6;
      ctx.beginPath();
      ctx.moveTo(x - 40, y);
      ctx.lineTo(x + 80 + r() * W * 0.6, y + (r() - 0.5) * 1.5);
      ctx.stroke();
    }
    // a few soft bands of polish
    for (let i = 0; i < 8; i++) {
      const y = r() * H, h = 6 + r() * 30;
      const g = ctx.createLinearGradient(0, y, 0, y + h);
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(0.5, r() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, y, W, h);
    }
    return toTexture(c);
  });
}

export function woodTexture() {
  return cached('wood', () => {
    const { c, ctx } = canvas(512, 128);
    const r = rng(23);
    ctx.fillStyle = '#B48A5A';
    ctx.fillRect(0, 0, 512, 128);
    for (let i = 0; i < 90; i++) {
      const y = r() * 128;
      ctx.strokeStyle = r() > 0.5 ? '#7A552E44' : '#D9B48444';
      ctx.lineWidth = 0.6 + r() * 2;
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= 512; x += 32) ctx.lineTo(x, y + Math.sin(x * 0.02 + i) * 3);
      ctx.stroke();
    }
    for (let i = 0; i < 4; i++) {
      const x = r() * 512, y = r() * 128;
      ctx.fillStyle = '#6A4524aa';
      ctx.beginPath();
      ctx.ellipse(x, y, 6, 3, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    return toTexture(c);
  });
}

/** Small printed label (industries / dispatch). */
export function labelTexture(title: string, sub: string, accent = '#24503A', bg = '#F6F1E7') {
  return cached(`label-${title}-${sub}-${accent}`, () => {
    const { c, ctx } = canvas(512, 320);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 320);
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, 512, 64);
    ctx.fillStyle = bg;
    ctx.font = canvasFont.sans(600, 34);
    ctx.fillText(title, 24, 44);
    ctx.fillStyle = '#1D1E1C';
    ctx.font = '500 28px "IBM Plex Mono", monospace';
    ctx.fillText(sub, 24, 120);
    // barcode
    const r = rng(title.length * 7);
    let x = 24;
    while (x < 360) {
      const w = 2 + Math.floor(r() * 5);
      ctx.fillRect(x, 170, w, 110);
      x += w + 2 + Math.floor(r() * 4);
    }
    return toTexture(c);
  });
}

/** Stretch-wrap film: faint streaks with alpha. */
export function filmTexture() {
  return cached('film', () => {
    const { c, ctx } = canvas(256, 256);
    const r = rng(29);
    ctx.clearRect(0, 0, 256, 256);
    for (let i = 0; i < 120; i++) {
      const y = r() * 256;
      ctx.strokeStyle = `rgba(255,255,255,${0.05 + r() * 0.15})`;
      ctx.lineWidth = 1 + r() * 3;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(256, y + (r() - 0.5) * 12);
      ctx.stroke();
    }
    return toTexture(c);
  });
}

/** Concrete floor for the factory scene. */
export function floorTexture() {
  return cached('floor', () => {
    // Sealed, power-trowelled concrete: low-contrast grain, faint swirl marks,
    // soft aggregate shading and saw-cut joints at the tile border.
    const S = 1024;
    const { c, ctx } = canvas(S, S);
    const r = rng(31);
    ctx.fillStyle = '#8F8B84';
    ctx.fillRect(0, 0, S, S);
    // very broad tonal drift (kept subtle so it never reads as clouds)
    for (let i = 0; i < 26; i++) {
      const x = r() * S, y = r() * S, rad = 160 + r() * 260;
      const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
      g.addColorStop(0, r() > 0.5 ? 'rgba(0,0,0,0.035)' : 'rgba(255,255,255,0.03)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    // trowel swirls: faint overlapping arcs
    ctx.lineCap = 'round';
    for (let i = 0; i < 140; i++) {
      const x = r() * S, y = r() * S, rad = 40 + r() * 120, a0 = r() * Math.PI * 2;
      ctx.strokeStyle = r() > 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.03)';
      ctx.lineWidth = 6 + r() * 14;
      ctx.beginPath();
      ctx.arc(x, y, rad, a0, a0 + 0.6 + r() * 1.2);
      ctx.stroke();
    }
    // fine grain / fines and small aggregate flecks
    for (let i = 0; i < 26000; i++) {
      const v = r();
      ctx.fillStyle = v > 0.5 ? `rgba(255,255,255,${0.03 + r() * 0.05})` : `rgba(0,0,0,${0.03 + r() * 0.06})`;
      const s = r() < 0.03 ? 2 + r() * 2 : 1;
      ctx.fillRect(r() * S, r() * S, s, s);
    }
    // saw-cut control joints on the tile edges
    ctx.fillStyle = 'rgba(40,38,34,0.55)';
    ctx.fillRect(0, 0, S, 2);
    ctx.fillRect(0, 0, 2, S);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(0, 2, S, 1);
    ctx.fillRect(2, 0, 1, S);
    return toTexture(c, true, [6, 6]);
  });
}

/** Roughness for the sealed floor: mostly satin with slightly glossier worn paths. */
export function floorRoughness() {
  return cached('floor-rough', () => {
    const S = 256;
    const { c, ctx } = canvas(S, S);
    const r = rng(37);
    ctx.fillStyle = '#9A9A9A';
    ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 50; i++) {
      const x = r() * S, y = r() * S, rad = 20 + r() * 70;
      const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
      g.addColorStop(0, r() > 0.4 ? 'rgba(0,0,0,0.16)' : 'rgba(255,255,255,0.12)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    for (let i = 0; i < 4000; i++) {
      ctx.fillStyle = r() > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
      ctx.fillRect(r() * S, r() * S, 1, 1);
    }
    return toTexture(c, false);
  });
}
