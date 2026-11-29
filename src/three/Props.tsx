import { useMemo } from 'react';
import * as THREE from 'three';
import { panelTexture, kraftTexture, labelTexture, fluteEdgeTexture, canvasTexture, type KraftTone, type PrintStyle } from './textures';
import { mats } from './Machines';
import { canvasFont } from '../lib/fonts';

/** Cheap closed carton (single mesh, six printed faces) for set dressing. */
export function Carton({
  size = [1, 0.7, 0.7],
  tone = 'natural',
  print = 'brand',
  label,
  ...rest
}: { size?: [number, number, number]; tone?: KraftTone; print?: PrintStyle; label?: [string, string, string?] } & JSX.IntrinsicElements['group']) {
  const m = useMemo(() => {
    const side = new THREE.MeshStandardMaterial({ map: panelTexture('side', tone, print), roughness: 0.86 });
    const front = new THREE.MeshStandardMaterial({ map: panelTexture('front', tone, print), roughness: 0.86 });
    const top = new THREE.MeshStandardMaterial({ map: panelTexture('top', tone, print), roughness: 0.86 });
    return [side, side, top, top, front, front];
  }, [tone, print]);
  const lab = useMemo(() => (label ? new THREE.MeshStandardMaterial({ map: labelTexture(label[0], label[1], label[2]), roughness: 0.6 }) : null), [label?.join()]);
  return (
    <group {...rest}>
      <mesh material={m} castShadow receiveShadow>
        <boxGeometry args={size} />
      </mesh>
      {lab && (
        <mesh position={[size[0] * 0.18, -size[1] * 0.12, size[2] / 2 + 0.003]} material={lab}>
          <planeGeometry args={[size[0] * 0.38, size[0] * 0.24]} />
        </mesh>
      )}
    </group>
  );
}

/** Open tray / shipper: base + four walls, no lid. */
export function OpenTray({ size = [1.6, 0.5, 1.1], tone = 'natural' as KraftTone, frontCut = false, ...rest }: { size?: [number, number, number]; tone?: KraftTone; frontCut?: boolean } & JSX.IntrinsicElements['group']) {
  const [w, h, d] = size;
  const t = 0.03;
  const m = useMemo(() => {
    const k = new THREE.MeshStandardMaterial({ map: kraftTexture(tone), roughness: 0.88 });
    const e = new THREE.MeshStandardMaterial({ map: fluteEdgeTexture(3), roughness: 0.9 });
    return [e, e, e, e, k, k];
  }, [tone]);
  const base = useMemo(() => {
    const k = new THREE.MeshStandardMaterial({ map: kraftTexture(tone), roughness: 0.88 });
    const e = new THREE.MeshStandardMaterial({ map: fluteEdgeTexture(3), roughness: 0.9 });
    return [e, e, k, k, e, e];
  }, [tone]);
  return (
    <group {...rest}>
      <mesh material={base} position={[0, t / 2, 0]} receiveShadow castShadow>
        <boxGeometry args={[w, t, d]} />
      </mesh>
      <mesh material={m} position={[0, h / 2, -d / 2]} castShadow receiveShadow>
        <boxGeometry args={[w, h, t]} />
      </mesh>
      <mesh material={m} position={[0, (frontCut ? h * 0.35 : h) / 2, d / 2]} castShadow receiveShadow>
        <boxGeometry args={[w, frontCut ? h * 0.35 : h, t]} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} material={m} position={[(s * w) / 2, h / 2, 0]} rotation={[0, Math.PI / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[d, h, t]} />
        </mesh>
      ))}
    </group>
  );
}

/** Partition grid for bottles. */
export function Partitions({ size = [1.5, 0.5, 1.0], nx = 4, nz = 3, ...rest }: { size?: [number, number, number]; nx?: number; nz?: number } & JSX.IntrinsicElements['group']) {
  const [w, h, d] = size;
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ map: kraftTexture('light'), roughness: 0.9 }), []);
  return (
    <group {...rest}>
      {Array.from({ length: nx - 1 }).map((_, i) => (
        <mesh key={`x${i}`} material={mat} position={[-w / 2 + ((i + 1) * w) / nx, h / 2, 0]} castShadow>
          <boxGeometry args={[0.012, h, d]} />
        </mesh>
      ))}
      {Array.from({ length: nz - 1 }).map((_, i) => (
        <mesh key={`z${i}`} material={mat} position={[0, h / 2, -d / 2 + ((i + 1) * d) / nz]} castShadow>
          <boxGeometry args={[w, h, 0.012]} />
        </mesh>
      ))}
    </group>
  );
}

export function hazardTexture() {
  return canvasTexture(
    256,
    256,
    (ctx) => {
      ctx.fillStyle = '#F6F1E7';
      ctx.fillRect(0, 0, 256, 256);
      ctx.translate(128, 128);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = '#E07B2E';
      ctx.fillRect(-80, -80, 160, 160);
      ctx.strokeStyle = '#1D1E1C';
      ctx.lineWidth = 6;
      ctx.strokeRect(-72, -72, 144, 144);
      ctx.rotate(-Math.PI / 4);
      ctx.fillStyle = '#1D1E1C';
      ctx.font = canvasFont.sans(700, 64);
      ctx.textAlign = 'center';
      ctx.fillText('!', 0, 22);
    },
    'hazard',
  );
}

export function Drum({ color = '#2F5F8A', ...rest }: { color?: string } & JSX.IntrinsicElements['group']) {
  const m = useMemo(() => new THREE.MeshStandardMaterial({ color, roughness: 0.45 }), [color]);
  const label = useMemo(() => new THREE.MeshStandardMaterial({ map: hazardTexture(), roughness: 0.5, transparent: false }), []);
  return (
    <group {...rest}>
      <mesh material={m} position={[0, 0.45, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.3, 0.3, 0.9, 40]} />
      </mesh>
      {[0.2, 0.7].map((y) => (
        <mesh key={y} material={m} position={[0, y, 0]}>
          <torusGeometry args={[0.305, 0.015, 8, 40]} />
        </mesh>
      ))}
      <mesh position={[0, 0.47, 0.305]} material={label}>
        <planeGeometry args={[0.24, 0.24]} />
      </mesh>
      <mesh position={[0.12, 0.92, 0]} material={mats().charcoal}>
        <cylinderGeometry args={[0.05, 0.05, 0.04, 16]} />
      </mesh>
    </group>
  );
}

export function Bottle({ color = '#3E6B4F', ...rest }: { color?: string } & JSX.IntrinsicElements['group']) {
  const glass = useMemo(() => new THREE.MeshPhysicalMaterial({ color, roughness: 0.08, transmission: 0.55, thickness: 0.2, transparent: true, opacity: 0.92 }), [color]);
  const geo = useMemo(() => {
    const pts = [
      [0, 0],
      [0.09, 0],
      [0.1, 0.02],
      [0.1, 0.3],
      [0.085, 0.36],
      [0.04, 0.42],
      [0.035, 0.52],
      [0.04, 0.53],
      [0, 0.53],
    ].map(([x, y]) => new THREE.Vector2(x, y));
    return new THREE.LatheGeometry(pts, 32);
  }, []);
  return (
    <group {...rest}>
      <mesh geometry={geo} material={glass} castShadow />
    </group>
  );
}

export function FabricRoll({ color = '#8B5A4A', length = 1.6, radius = 0.18, ...rest }: { color?: string; length?: number; radius?: number } & JSX.IntrinsicElements['group']) {
  const tex = useMemo(
    () =>
      canvasTexture(
        256,
        64,
        (ctx) => {
          ctx.fillStyle = color;
          ctx.fillRect(0, 0, 256, 64);
          for (let x = 0; x < 256; x += 3) {
            ctx.fillStyle = x % 6 ? '#ffffff10' : '#00000014';
            ctx.fillRect(x, 0, 1, 64);
          }
        },
        `fabric-${color}`,
      ),
    [color],
  );
  const m = useMemo(() => new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95 }), [tex]);
  return (
    <group {...rest}>
      <mesh material={m} rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow>
        <cylinderGeometry args={[radius, radius, length, 40]} />
      </mesh>
      <mesh material={mats().charcoal} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.04, 0.04, length + 0.04, 12]} />
      </mesh>
    </group>
  );
}

export function Gear({ radius = 0.35, teeth = 18, ...rest }: { radius?: number; teeth?: number } & JSX.IntrinsicElements['group']) {
  const geo = useMemo(() => {
    const s = new THREE.Shape();
    const N = teeth * 4;
    for (let i = 0; i <= N; i++) {
      const a = (i / N) * Math.PI * 2;
      const r = i % 4 < 2 ? radius : radius * 0.86;
      i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    const h = new THREE.Path();
    h.absarc(0, 0, radius * 0.28, 0, Math.PI * 2, true);
    s.holes.push(h);
    return new THREE.ExtrudeGeometry(s, { depth: radius * 0.35, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 2 });
  }, [radius, teeth]);
  return (
    <group {...rest}>
      <mesh geometry={geo} material={mats().steel} castShadow receiveShadow />
    </group>
  );
}
