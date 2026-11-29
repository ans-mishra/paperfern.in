import { forwardRef, useMemo } from 'react';
import * as THREE from 'three';
import { RoundedBox } from '@react-three/drei';
import { canvasTexture, kraftTexture, kraftBump, machinePaint, paintRoughness, brushedMetal, woodTexture, paintKraft, type KraftTone } from './textures';
import { quality } from '../lib/quality';
import { fluteRollShape } from './geometry';

/* ------------------------------------------------------------------ */
/* Shared materials                                                     */
/* ------------------------------------------------------------------ */

let _mats: ReturnType<typeof makeMats> | null = null;
function makeMats() {
  const rich = quality().tier !== 'low';
  // Industrial enamel: satin finish with a light clearcoat, roughness varies at worn edges.
  const enamel = (color: string, extra: Partial<THREE.MeshPhysicalMaterialParameters> = {}) =>
    rich
      ? new THREE.MeshPhysicalMaterial({ map: machinePaint(color), roughnessMap: paintRoughness(), roughness: 1, metalness: 0.12, clearcoat: 0.35, clearcoatRoughness: 0.4, ...extra })
      : new THREE.MeshStandardMaterial({ map: machinePaint(color), roughness: 0.5, metalness: 0.15 });
  return {
    paint: enamel('#24503A'),
    paintDark: enamel('#1C2D24'),
    charcoal: new THREE.MeshStandardMaterial({ color: '#2B2C29', roughness: 0.42, metalness: 0.65 }),
    steel: new THREE.MeshStandardMaterial({ map: brushedMetal(), color: '#E6E8E6', roughness: 0.3, metalness: 1 }),
    chrome: new THREE.MeshStandardMaterial({ map: brushedMetal(), color: '#F2F3F2', roughness: 0.14, metalness: 1 }),
    rubber: new THREE.MeshStandardMaterial({ color: '#1A1A19', roughness: 0.85 }),
    safety: new THREE.MeshStandardMaterial({ color: '#D4AA3A', roughness: 0.45, metalness: 0.1 }),
    wood: new THREE.MeshStandardMaterial({ map: woodTexture(), roughness: 0.85 }),
    ink: new THREE.MeshPhysicalMaterial({ color: '#24503A', roughness: 0.15, clearcoat: 1 }),
    glue: new THREE.MeshPhysicalMaterial({ color: '#F1ECE0', roughness: 0.15, clearcoat: 1 }),
    glass: new THREE.MeshPhysicalMaterial({ color: '#9fb5aa', roughness: 0.05, metalness: 0, transmission: 0.6, transparent: true, opacity: 0.35 }),
    lamp: new THREE.MeshStandardMaterial({ color: '#FFF4DF', emissive: '#FFE7BD', emissiveIntensity: 2.2 }),
    cabinet: rich
      ? new THREE.MeshPhysicalMaterial({ map: machinePaint('#D9D4C8'), roughnessMap: paintRoughness(), roughness: 1, metalness: 0.05, clearcoat: 0.25 })
      : new THREE.MeshStandardMaterial({ color: '#D9D4C8', roughness: 0.5 }),
    screen: new THREE.MeshStandardMaterial({ color: '#0F1A14', emissive: '#2F6649', emissiveIntensity: 0.6, roughness: 0.2 }),
    ledGreen: new THREE.MeshStandardMaterial({ color: '#3F9F5C', emissive: '#3FBF6C', emissiveIntensity: 1.6 }),
    ledAmber: new THREE.MeshStandardMaterial({ color: '#C98A2A', emissive: '#E0A040', emissiveIntensity: 0.5 }),
    ledRed: new THREE.MeshStandardMaterial({ color: '#7A2A22', emissive: '#9B2C1F', emissiveIntensity: 0.25 }),
  };
}
export function mats() {
  if (!_mats) _mats = makeMats();
  return _mats;
}

/* ------------------------------------------------------------------ */
/* Paper roll (jumbo reel)                                              */
/* ------------------------------------------------------------------ */

function reelEndTexture(tone: KraftTone) {
  return canvasTexture(
    512,
    512,
    (ctx) => {
      paintKraft(ctx, 512, 512, tone, 5);
      ctx.translate(256, 256);
      for (let r = 250; r > 34; r -= 1.6) {
        ctx.strokeStyle = `rgba(60,40,20,${0.06 + ((r * 7.3) % 1) * 0.12})`;
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = '#4A3320';
      ctx.beginPath();
      ctx.arc(0, 0, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1D1E1C';
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.fill();
    },
    `reel-${tone}`,
  );
}

export const PaperRoll = forwardRef<THREE.Group, { radius?: number; width?: number; tone?: KraftTone }>(function PaperRoll(
  { radius = 1, width = 2.4, tone = 'natural' },
  ref,
) {
  const m = useMemo(() => {
    const side = new THREE.MeshStandardMaterial({ map: kraftTexture(tone, [4, 1]), bumpMap: kraftBump(), bumpScale: 0.4, roughness: 0.82 });
    const end = new THREE.MeshStandardMaterial({ map: reelEndTexture(tone), roughness: 0.9 });
    return [side, end, end];
  }, [tone]);
  const geo = useMemo(() => new THREE.CylinderGeometry(radius, radius, width, 96, 1).rotateX(Math.PI / 2), [radius, width]);
  return (
    <group ref={ref}>
      <mesh geometry={geo} material={m} castShadow receiveShadow />
      <mesh rotation={[Math.PI / 2, 0, 0]} material={mats().steel}>
        <cylinderGeometry args={[radius * 0.08, radius * 0.08, width + 0.9, 24]} />
      </mesh>
    </group>
  );
});

/** Mill roll stand: two A-frame arms holding the reel shaft, with chucks and brake discs. */
export function RollStand({ height = 1.3, width = 2.4 }: { height?: number; width?: number }) {
  const M = mats();
  const arm = (z: number) => (
    <group position={[0, 0, z]}>
      <RoundedBox args={[0.18, height * 1.08, 0.2]} radius={0.04} smoothness={2} position={[-0.35, height / 2, 0]} rotation={[0, 0, -0.28]} material={M.paint} castShadow />
      <RoundedBox args={[0.18, height * 1.08, 0.2]} radius={0.04} smoothness={2} position={[0.35, height / 2, 0]} rotation={[0, 0, 0.28]} material={M.paint} castShadow />
      {/* tie bar between the legs */}
      <mesh position={[0, height * 0.35, 0]} material={M.paintDark} castShadow>
        <boxGeometry args={[0.62, 0.1, 0.12]} />
      </mesh>
      {/* bearing block + brake disc on the outside */}
      <RoundedBox args={[0.42, 0.42, 0.3]} radius={0.05} smoothness={2} position={[0, height, 0]} material={M.charcoal} castShadow />
      <mesh position={[0, height, z > 0 ? 0.22 : -0.22]} rotation={[Math.PI / 2, 0, 0]} material={M.steel} castShadow>
        <cylinderGeometry args={[0.26, 0.26, 0.04, 40]} />
      </mesh>
      <mesh position={[0, height, z > 0 ? 0.27 : -0.27]} rotation={[Math.PI / 2, 0, 0]} material={M.charcoal}>
        <cylinderGeometry args={[0.1, 0.1, 0.08, 20]} />
      </mesh>
      <RoundedBox args={[1.3, 0.1, 0.55]} radius={0.03} smoothness={2} position={[0, 0.05, 0]} material={M.paintDark} receiveShadow />
    </group>
  );
  return (
    <group>
      {arm(width / 2 + 0.35)}
      {arm(-width / 2 - 0.35)}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Rolls                                                                */
/* ------------------------------------------------------------------ */

export function FlutedRoll({ radius = 0.42, length = 2.6, teeth = 26, toothH = 0.07 }: { radius?: number; length?: number; teeth?: number; toothH?: number }) {
  const geo = useMemo(() => {
    const g = new THREE.ExtrudeGeometry(fluteRollShape(radius, teeth, toothH), { depth: length, bevelEnabled: false, curveSegments: 4 });
    g.translate(0, 0, -length / 2);
    g.computeVertexNormals();
    return g;
  }, [radius, length, teeth, toothH]);
  return (
    <group>
      <mesh geometry={geo} material={mats().steel} castShadow receiveShadow />
      <mesh rotation={[Math.PI / 2, 0, 0]} material={mats().charcoal}>
        <cylinderGeometry args={[radius * 0.3, radius * 0.3, length + 0.7, 20]} />
      </mesh>
    </group>
  );
}

export function SmoothRoll({ radius = 0.3, length = 2.6, material }: { radius?: number; length?: number; material?: THREE.Material }) {
  return (
    <group>
      <mesh rotation={[Math.PI / 2, 0, 0]} material={material ?? mats().chrome} castShadow receiveShadow>
        <cylinderGeometry args={[radius, radius, length, 64]} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} material={mats().charcoal}>
        <cylinderGeometry args={[radius * 0.35, radius * 0.35, length + 0.7, 20]} />
      </mesh>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Machine frame: drive-side plate, open operator-side frame, bearing   */
/* housings, guards, control cabinet and stack light                    */
/* ------------------------------------------------------------------ */

/** Pillow-block style bearing housing on a roll end. Axis along z. */
function Bearing({ x, y, r = 0.2, z, M, compact = false }: { x: number; y: number; r?: number; z: number; M: ReturnType<typeof mats>; compact?: boolean }) {
  const out = z > 0 ? 1 : -1;
  // Operator-side housings are kept compact so they don't hide the roll faces.
  const k = compact ? 1.45 : 2.1;
  return (
    <group position={[x, y, z]}>
      <RoundedBox args={[r * k, r * k, 0.22]} radius={0.04} smoothness={2} material={M.charcoal} castShadow />
      <mesh position={[0, 0, out * 0.15]} rotation={[Math.PI / 2, 0, 0]} material={M.steel}>
        <cylinderGeometry args={[r * k * 0.3, r * k * 0.3, 0.06, 28]} />
      </mesh>
      {[-1, 1].map((sx) =>
        [-1, 1].map((sy) => (
          <mesh key={`${sx}${sy}`} position={[sx * r * k * 0.37, sy * r * k * 0.37, out * 0.12]} rotation={[Math.PI / 2, 0, 0]} material={M.steel}>
            <cylinderGeometry args={[0.025, 0.025, 0.04, 6]} />
          </mesh>
        )),
      )}
    </group>
  );
}

export function SidePlates({
  w = 2.6,
  h = 2.4,
  d = 3.4,
  gap = 3.2,
  lamp = true,
  cutaway = true,
  bearings = [],
  frontBearings = true,
  cabinet = true,
}: {
  w?: number;
  h?: number;
  d?: number;
  gap?: number;
  lamp?: boolean;
  cutaway?: boolean;
  /** Roll-end bearing positions [x, y, radius?] in machine space. */
  bearings?: [number, number, number?][];
  /** Operator-side housings; off where the roll faces are the subject. */
  frontBearings?: boolean;
  cabinet?: boolean;
}) {
  const M = mats();
  const rich = quality().tier !== 'low';
  void w;
  const bolts = (z: number) => {
    const out: [number, number][] = [];
    const nx = Math.max(2, Math.round(d / 0.55));
    for (let i = 0; i <= nx; i++) for (const y of [0.32, h - 0.32]) out.push([-d / 2 + 0.2 + (i * (d - 0.4)) / nx, y]);
    return out.map(([x, y]) => (
      <mesh key={`${x}-${y}`} position={[x, y, z]} rotation={[Math.PI / 2, 0, 0]} material={M.steel}>
        <cylinderGeometry args={[0.035, 0.035, 0.03, 6]} />
      </mesh>
    ));
  };
  // Drive side: solid plate with an inset panel and bolt rows.
  const plate = (z: number) => {
    const out = z > 0 ? 1 : -1;
    return (
      <group position={[0, 0, z]}>
        <RoundedBox args={[d, h, 0.22]} radius={0.06} smoothness={3} position={[0, h / 2, 0]} material={M.paint} castShadow receiveShadow />
        <RoundedBox args={[d - 0.5, h - 0.9, 0.06]} radius={0.03} smoothness={2} position={[0, h / 2, out * -0.13]} material={M.paintDark} />
        {rich && bolts(out * -0.12)}
        <RoundedBox args={[d + 0.3, 0.14, 0.56]} radius={0.03} smoothness={2} position={[0, 0.07, 0]} material={M.charcoal} receiveShadow />
      </group>
    );
  };
  // Operator side: open frame (posts + rails) so the rolls stay visible.
  const frame = (z: number) => (
    <group position={[0, 0, z]}>
      {[-1, 1].map((sx) => (
        <RoundedBox key={sx} args={[0.2, h, 0.2]} radius={0.04} smoothness={2} position={[sx * (d / 2 - 0.1), h / 2, 0]} material={M.paint} castShadow />
      ))}
      <RoundedBox args={[d, 0.22, 0.2]} radius={0.04} smoothness={2} position={[0, h - 0.11, 0]} material={M.paint} castShadow />
      <RoundedBox args={[d + 0.3, 0.14, 0.56]} radius={0.03} smoothness={2} position={[0, 0.07, 0]} material={M.charcoal} receiveShadow />
      {/* hangers from the top rail carrying each bearing */}
      {frontBearings && bearings.map(([bx, by], i) => (
        <mesh key={i} position={[bx, (by + h) / 2, 0]} material={M.paintDark} castShadow>
          <boxGeometry args={[0.09, h - by, 0.08]} />
        </mesh>
      ))}
    </group>
  );
  return (
    <group>
      {cutaway ? frame(gap / 2) : plate(gap / 2)}
      {plate(-gap / 2)}
      {bearings.map(([bx, by, br], i) => (
        <group key={i}>
          {frontBearings && <Bearing x={bx} y={by} r={br} z={gap / 2} M={M} compact />}
          <Bearing x={bx} y={by} r={br} z={-gap / 2 + 0.12} M={M} />
        </group>
      ))}
      {/* top guard / cross beam */}
      <RoundedBox args={[d * 0.92, 0.26, gap + 0.1]} radius={0.05} smoothness={2} position={[0, h + 0.02, 0]} material={M.paintDark} castShadow />
      {/* safety rail on posts */}
      <mesh position={[d / 2 + 0.32, h * 0.5, 0]} rotation={[Math.PI / 2, 0, 0]} material={M.safety}>
        <cylinderGeometry args={[0.03, 0.03, gap + 0.2, 10]} />
      </mesh>
      {[-1, 1].map((sz) => (
        <mesh key={sz} position={[d / 2 + 0.32, h * 0.25, sz * (gap / 2 + 0.05)]} material={M.safety}>
          <cylinderGeometry args={[0.03, 0.03, h * 0.5, 8]} />
        </mesh>
      ))}
      {cabinet && rich && (
        <group position={[-d / 2 - 0.55, 0, -gap / 2 - 0.05]}>
          <RoundedBox args={[0.75, 1.5, 0.42]} radius={0.04} smoothness={2} position={[0, 0.85, 0]} material={M.cabinet} castShadow receiveShadow />
          <mesh position={[0, 1.18, 0.215]} material={M.screen}>
            <planeGeometry args={[0.42, 0.28]} />
          </mesh>
          {[M.ledGreen, M.ledAmber, M.ledRed].map((m, i) => (
            <mesh key={i} position={[-0.17 + i * 0.17, 0.88, 0.22]} rotation={[Math.PI / 2, 0, 0]} material={m}>
              <cylinderGeometry args={[0.04, 0.04, 0.03, 16]} />
            </mesh>
          ))}
          <mesh position={[0, 0.05, 0]} material={M.charcoal}>
            <boxGeometry args={[0.8, 0.1, 0.46]} />
          </mesh>
        </group>
      )}
      {lamp && (
        // stack light: green running, amber/red idle
        <group position={[-d / 2 + 0.3, h + 0.15, -gap / 2 + 0.15]}>
          <mesh position={[0, 0.06, 0]} material={M.charcoal}>
            <cylinderGeometry args={[0.07, 0.08, 0.12, 16]} />
          </mesh>
          {[M.ledRed, M.ledAmber, M.ledGreen].map((m, i) => (
            <mesh key={i} position={[0, 0.2 + (2 - i) * 0.13, 0]} material={m}>
              <cylinderGeometry args={[0.065, 0.065, 0.12, 16]} />
            </mesh>
          ))}
          <mesh position={[0, 0.6, 0]} material={M.charcoal}>
            <cylinderGeometry args={[0.07, 0.07, 0.03, 16]} />
          </mesh>
        </group>
      )}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Conveyor bed: rollers between two rails                              */
/* ------------------------------------------------------------------ */

export function Conveyor({ length = 8, width = 3, height = 0.8, pitch = 0.32 }: { length?: number; width?: number; height?: number; pitch?: number }) {
  const M = mats();
  const n = Math.floor(length / pitch);
  const rollerGeo = useMemo(() => new THREE.CylinderGeometry(0.06, 0.06, width, 14).rotateX(Math.PI / 2), [width]);
  const im = useMemo(() => {
    const mesh = new THREE.InstancedMesh(rollerGeo, M.steel, n);
    const m = new THREE.Matrix4();
    for (let i = 0; i < n; i++) {
      m.makeTranslation(-length / 2 + (i + 0.5) * pitch, height, 0);
      mesh.setMatrixAt(i, m);
    }
    mesh.receiveShadow = true;
    return mesh;
  }, [rollerGeo, n, length, height, pitch]);
  return (
    <group>
      <primitive object={im} />
      {[-1, 1].map((s) => (
        <RoundedBox key={s} args={[length, 0.2, 0.11]} radius={0.03} smoothness={2} position={[0, height, s * (width / 2 + 0.06)]} material={M.paint} castShadow receiveShadow />
      ))}
      {Array.from({ length: Math.max(2, Math.floor(length / 2.2)) }).map((_, i, arr) => (
        <group key={i} position={[-length / 2 + 0.3 + (i * (length - 0.6)) / (arr.length - 1), height / 2, 0]}>
          {[-1, 1].map((s) => (
            <group key={s} position={[0, 0, s * (width / 2 + 0.06)]}>
              <mesh material={M.charcoal} castShadow>
                <boxGeometry args={[0.1, height, 0.1]} />
              </mesh>
              {/* levelling foot */}
              <mesh position={[0, -height / 2 + 0.02, 0]} material={M.steel}>
                <cylinderGeometry args={[0.09, 0.09, 0.04, 16]} />
              </mesh>
            </group>
          ))}
          {/* cross tie */}
          <mesh position={[0, -height * 0.2, 0]} material={M.charcoal}>
            <boxGeometry args={[0.06, 0.06, width + 0.1]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Pallet                                                               */
/* ------------------------------------------------------------------ */

export function Pallet({ w = 2.4, d = 2 }: { w?: number; d?: number }) {
  const M = mats();
  const boardT = 0.05;
  const top = Array.from({ length: 7 });
  return (
    <group>
      {top.map((_, i) => (
        <mesh key={`t${i}`} position={[0, 0.28, -d / 2 + 0.1 + (i * (d - 0.2)) / 6]} material={M.wood} castShadow receiveShadow>
          <boxGeometry args={[w, boardT, 0.2]} />
        </mesh>
      ))}
      {[-1, 0, 1].map((s) => (
        <mesh key={`s${s}`} position={[s * (w / 2 - 0.12), 0.15, 0]} material={M.wood} castShadow receiveShadow>
          <boxGeometry args={[0.2, 0.2, d]} />
        </mesh>
      ))}
      {[-1, 0, 1].map((s) => (
        <mesh key={`b${s}`} position={[0, 0.025, s * (d / 2 - 0.1)]} material={M.wood} receiveShadow>
          <boxGeometry args={[w, boardT, 0.2]} />
        </mesh>
      ))}
    </group>
  );
}
