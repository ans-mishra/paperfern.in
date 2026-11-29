import { useMemo, useRef, type MutableRefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ease } from './geometry';

/**
 * Corrugated polypropylene (twin-wall PP): two thin translucent skins joined
 * by straight ribs, so the sheet shows fine parallel channels when lit.
 */

const ppTextures = new Map<string, THREE.CanvasTexture>();

/** Translucent sheet with parallel rib lines (channels run along the texture's V axis). */
function channelTexture(ribs: number) {
  const key = `pp-${ribs}`;
  const hit = ppTextures.get(key);
  if (hit) return hit;
  const W = 512, H = 16;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#FAFBFB';
  ctx.fillRect(0, 0, W, H);
  const step = W / ribs;
  for (let i = 0; i < ribs; i++) {
    const x = i * step;
    ctx.fillStyle = 'rgba(170,180,182,0.45)';
    ctx.fillRect(x, 0, Math.max(1, step * 0.14), H);
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.fillRect(x + step * 0.2, 0, Math.max(1, step * 0.12), H);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  ppTextures.set(key, t);
  return t;
}

function ppMaterial(ribs: number, repeat: [number, number], opacity = 0.92) {
  const map = channelTexture(ribs).clone();
  map.needsUpdate = true;
  map.repeat.set(...repeat);
  return new THREE.MeshPhysicalMaterial({
    map,
    color: '#FFFFFF',
    roughness: 0.42,
    metalness: 0,
    clearcoat: 0.35,
    clearcoatRoughness: 0.5,
    emissive: '#FFFFFF',
    emissiveIntensity: 0.4,
    transparent: opacity < 1,
    opacity,
    side: THREE.DoubleSide,
  });
}

/**
 * Open PP tray with a partition grid, like a returnable parts box.
 * Origin at the centre of the base.
 */
export function PPTray({ dims, rows = 1, cols = 1 }: { dims: { l: number; w: number; h: number }; rows?: number; cols?: number }) {
  const { l, w, h } = dims;
  const t = 0.022;
  const mats = useMemo(() => {
    const long = ppMaterial(28, [l / 0.9, 1]);
    const short = ppMaterial(28, [w / 0.9, 1]);
    const base = ppMaterial(28, [l / 0.9, 1], 0.96);
    const part = new THREE.MeshPhysicalMaterial({ color: '#FFFFFF', emissive: '#FFFFFF', emissiveIntensity: 0.3, roughness: 0.5, clearcoat: 0.2, transparent: true, opacity: 0.97, side: THREE.DoubleSide });
    return { long, short, base, part };
  }, [l, w]);

  // Partition walls (slotted together in the real product)
  const ph = h * 0.82;
  const inL = l - 2 * t - 0.04;
  const inW = w - 2 * t - 0.04;
  return (
    <group>
      <mesh material={mats.base} position={[0, t / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[l, t, w]} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={`l${s}`} material={mats.long} position={[0, h / 2, s * (w / 2 - t / 2)]} castShadow receiveShadow>
          <boxGeometry args={[l, h, t]} />
        </mesh>
      ))}
      {[-1, 1].map((s) => (
        <mesh key={`s${s}`} material={mats.short} position={[s * (l / 2 - t / 2), h / 2, 0]} rotation={[0, Math.PI / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[w - 2 * t, h, t]} />
        </mesh>
      ))}
      {/* partition grid (rows/cols = 1 → plain tray, e.g. the cover) */}
      {Array.from({ length: rows - 1 }).map((_, i) => (
        <mesh key={`r${i}`} material={mats.part} position={[-inL / 2 + ((i + 1) * inL) / rows, t + ph / 2, 0]} rotation={[0, Math.PI / 2, 0]} castShadow>
          <boxGeometry args={[inW, ph, 0.014]} />
        </mesh>
      ))}
      {Array.from({ length: cols - 1 }).map((_, i) => (
        <mesh key={`c${i}`} material={mats.part} position={[0, t + ph / 2, -inW / 2 + ((i + 1) * inW) / cols]} castShadow>
          <boxGeometry args={[inL, ph, 0.014]} />
        </mesh>
      ))}
    </group>
  );
}

/**
 * PP box set as supplied: the partitioned box with its cover beside it,
 * open side up (the cover is a slightly larger, shallower tray that slides over the box).
 */
export function PPBoxSet({ dims, rows, cols }: { dims: { l: number; w: number; h: number }; rows: number; cols: number }) {
  const gap = 0.22;
  const cover = { l: dims.l + 0.06, w: dims.w + 0.06, h: dims.h * 0.55 };
  const total = dims.l + gap + cover.l;
  return (
    <group>
      <group position={[-total / 2 + cover.l / 2, 0, 0]}>
        <PPTray dims={cover} />
      </group>
      <group position={[total / 2 - dims.l / 2, 0, 0]}>
        <PPTray dims={dims} rows={rows} cols={cols} />
      </group>
    </group>
  );
}

/**
 * Twin-wall PP board for the construction view: top skin, straight ribs, bottom skin.
 * `explode` separates the three layers.
 */
export function PPBoard({ width = 2.4, depth = 1.6, explode = 0, gap = 0.5 }: { width?: number; depth?: number; explode?: number | MutableRefObject<number>; gap?: number }) {
  const ribs = 26;
  const skinT = 0.012;
  const ribH = 0.07;
  const mats = useMemo(() => {
    const skin = ppMaterial(ribs, [1, 1], 0.78);
    const rib = new THREE.MeshPhysicalMaterial({ color: '#F2F4F3', roughness: 0.45, transparent: true, opacity: 0.9 });
    return { skin, rib };
  }, []);
  const top = useRef<THREE.Mesh>(null);
  const bottom = useRef<THREE.Mesh>(null);
  useFrame(() => {
    const e = ease(typeof explode === 'number' ? explode : explode.current);
    if (top.current) top.current.position.y = ribH / 2 + skinT / 2 + gap * e;
    if (bottom.current) bottom.current.position.y = -ribH / 2 - skinT / 2 - gap * e;
  });
  return (
    <group>
      <mesh ref={top} material={mats.skin} castShadow receiveShadow>
        <boxGeometry args={[width, skinT, depth]} />
      </mesh>
      {Array.from({ length: ribs + 1 }).map((_, i) => (
        <mesh key={i} material={mats.rib} position={[-width / 2 + (i * width) / ribs, 0, 0]} castShadow>
          <boxGeometry args={[0.008, ribH, depth]} />
        </mesh>
      ))}
      <mesh ref={bottom} material={mats.skin} castShadow receiveShadow>
        <boxGeometry args={[width, skinT, depth]} />
      </mesh>
    </group>
  );
}
