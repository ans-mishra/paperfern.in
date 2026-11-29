import * as THREE from 'three';

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
/** Map x from [a,b] to [0,1], clamped. */
export const range = (x: number, a: number, b: number) => clamp01((x - a) / (b - a));
export const smooth = (x: number) => x * x * (3 - 2 * x);
export const ease = (x: number) => smooth(clamp01(x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/**
 * Corrugated medium: a sheet displaced into a sine wave along X.
 * `pitch` = flute spacing, `amp` = half flute height. UVs run along X so the
 * kraft texture follows the wave.
 */
export function fluteGeometry(width: number, depth: number, pitch: number, amp: number, segPerFlute = 10) {
  const flutes = Math.max(1, Math.round(width / pitch));
  const segX = flutes * segPerFlute;
  const g = new THREE.PlaneGeometry(width, depth, segX, 1);
  g.rotateX(-Math.PI / 2); // lie in XZ
  const pos = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    pos.setY(i, Math.sin(((x + width / 2) / pitch) * Math.PI * 2) * amp);
  }
  g.computeVertexNormals();
  return g;
}

/** Ribbon following a curve (paper web). UV.x runs 0..1 along the length. */
export function ribbonGeometry(curve: THREE.Curve<THREE.Vector3>, width: number, segments = 200, up = new THREE.Vector3(0, 0, 1)) {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const pts = curve.getSpacedPoints(segments);
  const len = curve.getLength();
  for (let i = 0; i <= segments; i++) {
    const p = pts[i];
    const off = up.clone().multiplyScalar(width / 2);
    positions.push(p.x - off.x, p.y - off.y, p.z - off.z, p.x + off.x, p.y + off.y, p.z + off.z);
    const u = (i / segments) * len;
    uvs.push(u / width, 0, u / width, 1);
    if (i < segments) {
      const a = i * 2;
      indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

/** Corrugating roll profile: rounded teeth around a circle. Extrude along Z. */
export function fluteRollShape(radius: number, teeth: number, toothH: number) {
  const s = new THREE.Shape();
  const N = teeth * 16;
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * Math.PI * 2;
    const r = radius + (Math.cos(a * teeth) * 0.5 + 0.5) ** 1.4 * toothH;
    const x = Math.cos(a) * r, y = Math.sin(a) * r;
    i ? s.lineTo(x, y) : s.moveTo(x, y);
  }
  return s;
}

/** Normalise cap UVs of an ExtrudeGeometry to 0..1 over its XY bounds. */
export function normaliseCapUVs(g: THREE.BufferGeometry) {
  g.computeBoundingBox();
  const bb = g.boundingBox!;
  const pos = g.attributes.position as THREE.BufferAttribute;
  const uv = g.attributes.uv as THREE.BufferAttribute;
  const w = bb.max.x - bb.min.x, h = bb.max.y - bb.min.y;
  const groups = g.groups;
  const capGroup = groups.find((gr) => gr.materialIndex === 0);
  const idx = g.index;
  if (!capGroup) return g;
  const seen = new Set<number>();
  for (let i = capGroup.start; i < capGroup.start + capGroup.count; i++) {
    const v = idx ? idx.getX(i) : i;
    if (seen.has(v)) continue;
    seen.add(v);
    uv.setXY(v, (pos.getX(v) - bb.min.x) / w, (pos.getY(v) - bb.min.y) / h);
  }
  uv.needsUpdate = true;
  return g;
}

/** Rounded rectangle path helper. */
export function roundedRect(path: THREE.Path | THREE.Shape, x: number, y: number, w: number, h: number, r: number) {
  path.moveTo(x + r, y);
  path.lineTo(x + w - r, y);
  path.quadraticCurveTo(x + w, y, x + w, y + r);
  path.lineTo(x + w, y + h - r);
  path.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  path.lineTo(x + r, y + h);
  path.quadraticCurveTo(x, y + h, x, y + h - r);
  path.lineTo(x, y + r);
  path.quadraticCurveTo(x, y, x + r, y);
  return path;
}

export interface BoxDims {
  l: number;
  w: number;
  h: number;
}

/**
 * Regular slotted container (RSC) dieline outline, centred at the origin in XY.
 * Panels run L, W, L, W left-to-right plus a glue flap; flaps are W/2 deep with
 * slots between them. `holes` adds hand-holes on the W panels (die-cut style).
 */
export function dielineShape(d: BoxDims, glue = 0.14, slot = 0.025, holes = false) {
  const { l, w, h } = d;
  const fd = w / 2;
  const total = 2 * l + 2 * w + glue;
  const x0 = -total / 2;
  const y0 = -(h + 2 * fd) / 2;
  const s = new THREE.Shape();
  const xs = [0, l, l + w, 2 * l + w, 2 * l + 2 * w].map((v) => x0 + v);
  const yb = y0, yB = y0 + fd, yT = y0 + fd + h, yt = y0 + 2 * fd + h;
  // bottom edge, flap by flap with slots
  s.moveTo(xs[0], yb);
  for (let i = 0; i < 4; i++) {
    const a = xs[i], b = xs[i + 1];
    s.lineTo(b - slot, yb);
    s.lineTo(b - slot, yB);
    if (i < 3) {
      s.lineTo(b + slot, yB);
      s.lineTo(b + slot, yb);
    }
    void a;
  }
  // glue flap (tapered)
  const gx = xs[4];
  s.lineTo(gx, yB);
  s.lineTo(gx + glue, yB + glue * 0.8);
  s.lineTo(gx + glue, yT - glue * 0.8);
  s.lineTo(gx, yT);
  // top edge going back
  s.lineTo(xs[4] - slot, yT);
  s.lineTo(xs[4] - slot, yt);
  for (let i = 3; i >= 0; i--) {
    const a = xs[i];
    s.lineTo(a + (i > 0 ? slot : 0), yt);
    if (i > 0) {
      s.lineTo(a + slot, yT);
      s.lineTo(a - slot, yT);
      s.lineTo(a - slot, yt);
    }
  }
  s.lineTo(xs[0], yb);
  if (holes) {
    for (const i of [1, 3]) {
      const cx = (xs[i] + xs[i + 1]) / 2;
      const cy = y0 + fd + h * 0.78;
      const hw = w * 0.32, hh = 0.09;
      const p = new THREE.Path();
      roundedRect(p, cx - hw / 2, cy - hh / 2, hw, hh, hh / 2);
      s.holes.push(p);
    }
  }
  return { shape: s, total, height: h + 2 * fd, xs, y0, fd };
}

/** Board-thickness extrusion of a dieline, lying in XZ (face up), with 0..1 cap UVs. */
export function sheetFromShape(shape: THREE.Shape, thickness: number) {
  const g = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false, curveSegments: 12 });
  normaliseCapUVs(g);
  g.translate(0, 0, -thickness / 2);
  g.rotateX(-Math.PI / 2);
  return g;
}
