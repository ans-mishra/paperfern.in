import { useMemo, useRef, type MutableRefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { panelTexture, kraftTexture, fluteEdgeTexture, kraftBump, type KraftTone, type PrintStyle } from './textures';
import { range, ease, lerp, roundedRect, normaliseCapUVs, type BoxDims } from './geometry';

export interface FoldableBoxProps {
  dims?: BoxDims;
  thickness?: number;
  tone?: KraftTone;
  print?: PrintStyle;
  handles?: boolean;
  /** 0 = flat blank, 1 = closed box. Either a number or a ref read every frame. */
  fold?: number | MutableRefObject<number>;
  /** Keep the box centred on its own volume as it folds. */
  centre?: boolean;
  castShadow?: boolean;
  tape?: boolean;
}

const HALF = Math.PI / 2;

function useBoardMaterials(tone: KraftTone, print: PrintStyle, ply: 3 | 5) {
  return useMemo(() => {
    const bump = kraftBump();
    const edge = new THREE.MeshStandardMaterial({ map: fluteEdgeTexture(ply), roughness: 0.95 });
    const inner = new THREE.MeshStandardMaterial({ map: kraftTexture(tone === 'white' ? 'light' : tone), bumpMap: bump, bumpScale: 0.6, roughness: 0.92 });
    const mk = (variant: 'front' | 'side' | 'top') =>
      new THREE.MeshStandardMaterial({ map: panelTexture(variant, tone, print), bumpMap: bump, bumpScale: 0.6, roughness: 0.86 });
    return { edge, inner, front: mk('front'), side: mk('side'), flap: mk('top') };
  }, [tone, print, ply]);
}

/** Thin board panel with a printed outer face, plain inner face and fluted edges. */
function panelGeo(w: number, h: number, t: number, hole?: boolean) {
  if (!hole) return new THREE.BoxGeometry(w, h, t);
  const s = new THREE.Shape();
  s.moveTo(-w / 2, -h / 2);
  s.lineTo(w / 2, -h / 2);
  s.lineTo(w / 2, h / 2);
  s.lineTo(-w / 2, h / 2);
  s.lineTo(-w / 2, -h / 2);
  const hw = w * 0.36, hh = Math.min(0.11, h * 0.1);
  const p = new THREE.Path();
  roundedRect(p, -hw / 2, h * 0.3 - hh / 2, hw, hh, hh / 2);
  s.holes.push(p);
  const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false, curveSegments: 10 });
  normaliseCapUVs(g);
  g.translate(0, 0, -t / 2);
  return g;
}

export function FoldableBox({
  dims = { l: 1.6, w: 1.1, h: 1.1 },
  thickness = 0.03,
  tone = 'natural',
  print = 'brand',
  handles = false,
  fold = 1,
  centre = true,
  castShadow = true,
  tape = false,
}: FoldableBoxProps) {
  const { l, w, h } = dims;
  const t = thickness;
  const ply = t > 0.04 ? 5 : 3;
  const m = useBoardMaterials(tone, print, ply);

  const geos = useMemo(() => {
    const fd = w / 2;
    return {
      L: panelGeo(l, h, t),
      W: panelGeo(w, h, t, handles),
      flapL: new THREE.BoxGeometry(l - 0.01, fd, t),
      flapW: new THREE.BoxGeometry(w - 0.06, fd, t),
      glue: new THREE.BoxGeometry(0.12, h * 0.9, t * 0.8),
      tape: new THREE.BoxGeometry(0.28, 0.004, l + 0.3),
    };
  }, [l, w, h, t, handles]);

  // Materials ordered for BoxGeometry faces: +x, -x, +y, -y, +z(outer), -z(inner)
  const mats = useMemo(() => {
    const box = (outer: THREE.Material) => [m.edge, m.edge, m.edge, m.edge, outer, m.inner];
    // ExtrudeGeometry: [caps, sides]. Cap faces share the printed side texture.
    return {
      L: box(m.front),
      W: handles ? [m.side, m.edge] : box(m.side),
      flap: box(m.flap),
      plain: box(m.inner),
    };
  }, [m, handles]);

  const root = useRef<THREE.Group>(null);
  const hinges = useRef<(THREE.Group | null)[]>([]); // wall hinges B,C,D,glue
  const flaps = useRef<(THREE.Group | null)[]>([]); // [top0..3, bottom0..3]
  const tapeRef = useRef<THREE.Mesh>(null);

  useFrame(() => {
    const f = typeof fold === 'number' ? fold : fold.current;
    const walls = ease(range(f, 0, 0.42));
    const glue = ease(range(f, 0.3, 0.42));
    const bMinor = ease(range(f, 0.42, 0.56));
    const bMajor = ease(range(f, 0.5, 0.66));
    const tMinor = ease(range(f, 0.66, 0.8));
    const tMajor = ease(range(f, 0.76, 0.96));
    for (let i = 0; i < 3; i++) {
      const g = hinges.current[i];
      if (g) g.rotation.y = walls * HALF;
    }
    if (hinges.current[3]) hinges.current[3].rotation.y = glue * HALF;
    for (let i = 0; i < 4; i++) {
      const major = i % 2 === 0;
      const top = flaps.current[i];
      const bot = flaps.current[i + 4];
      if (top) top.rotation.x = -(major ? tMajor : tMinor) * HALF;
      if (bot) bot.rotation.x = (major ? bMajor : bMinor) * HALF;
    }
    if (tapeRef.current) {
      const tp = ease(range(f, 0.96, 1));
      tapeRef.current.visible = tape && tp > 0.001;
      tapeRef.current.scale.z = Math.max(0.001, tp);
    }
    if (root.current && centre) {
      const flatX = -(l / 2 + w);
      root.current.position.x = lerp(flatX, 0, walls);
      root.current.position.z = lerp(0, w / 2, walls);
    }
  });

  const fd = w / 2;
  const widths = [l, w, l, w];
  const wall = (i: number) => (i % 2 === 0 ? geos.L : geos.W);
  const wallMat = (i: number) => (i % 2 === 0 ? mats.L : mats.W);
  const flapGeo = (i: number) => (i % 2 === 0 ? geos.flapL : geos.flapW);
  const majorZ = t * 0.55; // major flaps sit outside minor flaps when closed

  // Recursive wall chain: each wall hinges on the right edge of the previous one.
  const renderWall = (i: number): JSX.Element => {
    const pw = widths[i];
    const z = i % 2 === 0 ? majorZ : -majorZ;
    return (
      <group>
        <mesh geometry={wall(i)} material={wallMat(i)} position={[pw / 2, 0, 0]} castShadow={castShadow} receiveShadow />
        {/* top flap */}
        <group ref={(g) => (flaps.current[i] = g)} position={[pw / 2, h / 2, 0]}>
          <mesh geometry={flapGeo(i)} material={mats.flap} position={[0, fd / 2, z]} castShadow={castShadow} receiveShadow />
        </group>
        {/* bottom flap */}
        <group ref={(g) => (flaps.current[i + 4] = g)} position={[pw / 2, -h / 2, 0]}>
          <mesh geometry={flapGeo(i)} material={mats.plain} position={[0, -fd / 2, z]} castShadow={castShadow} receiveShadow />
        </group>
        <group ref={(g) => (hinges.current[i] = g)} position={[pw, 0, 0]}>
          {i < 3 ? (
            renderWall(i + 1)
          ) : (
            <mesh geometry={geos.glue} material={mats.plain} position={[0.06, 0, -t]} castShadow={castShadow} />
          )}
        </group>
      </group>
    );
  };

  return (
    <group ref={root}>
      <group position={[-l / 2, 0, 0]}>{renderWall(0)}</group>
      <mesh
        ref={tapeRef}
        geometry={geos.tape}
        position={[0, h / 2 + t * 1.6, -w / 2]}
        rotation={[0, Math.PI / 2, 0]}
        visible={false}
      >
        <meshPhysicalMaterial color="#C79B62" roughness={0.25} transmission={0} clearcoat={0.8} transparent opacity={0.8} />
      </mesh>
    </group>
  );
}
