import { useLayoutEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Html } from '@react-three/drei';
import { fluteGeometry, ease } from './geometry';
import { kraftTexture, kraftBump, type KraftTone } from './textures';

export const FLUTES = {
  A: { pitch: 0.17, amp: 0.045 },
  B: { pitch: 0.12, amp: 0.03 },
  C: { pitch: 0.145, amp: 0.037 },
  E: { pitch: 0.06, amp: 0.016 },
} as const;
export type FluteType = keyof typeof FLUTES;

export interface BoardProps {
  width?: number;
  depth?: number;
  ply?: 3 | 5 | 7;
  flutes?: FluteType[];
  /** 0 = bonded, 1 = fully exploded */
  explode?: number | MutableRefObject<number>;
  gap?: number;
  outerTone?: KraftTone;
  showGlue?: boolean;
  /** Optional labels per layer, bottom to top, shown when exploded. */
  labels?: string[];
  labelOffset?: [number, number, number];
  /** Per-layer extra Y offset (bottom to top), read every frame. Overrides `explode`. */
  layerOffsets?: MutableRefObject<number[]>;
  materials?: { liner?: THREE.Material; medium?: THREE.Material };
}

export function useKraftMaterial(tone: KraftTone, side: THREE.Side = THREE.FrontSide, repeat: [number, number] = [1, 1]) {
  return useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: kraftTexture(tone, repeat),
        bumpMap: kraftBump(),
        bumpScale: 0.5,
        roughness: 0.9,
        side,
      }),
    [tone, side, repeat[0], repeat[1]],
  );
}

/**
 * Layered corrugated board. Liners are thin slabs, mediums are true sine-wave
 * sheets, glue lines sit on the flute tips. Exploding separates every layer
 * so the internal structure reads clearly.
 */
export function Board({ width = 3, depth = 2, ply = 3, flutes, explode = 0, gap = 0.45, outerTone = 'natural', showGlue = true, labels, labelOffset, layerOffsets, materials }: BoardProps) {
  const ft: FluteType[] = flutes ?? (ply === 3 ? ['C'] : ply === 5 ? ['C', 'B'] : ['C', 'B', 'C']);
  const linerT = 0.012;
  const liner = useKraftMaterial(outerTone);
  const innerLiner = useKraftMaterial('light');
  const medium = useKraftMaterial('dark', THREE.DoubleSide, [3, 1]);
  const glueMat = useMemo(() => new THREE.MeshPhysicalMaterial({ color: '#F4EFE4', roughness: 0.2, clearcoat: 1, transparent: true, opacity: 0.85 }), []);

  const geos = useMemo(() => {
    const linerG = new THREE.BoxGeometry(width, linerT, depth);
    const mediums = ft.map((f) => fluteGeometry(width, depth, FLUTES[f].pitch, FLUTES[f].amp));
    const glue = ft.map((f) => {
      const n = Math.round(width / FLUTES[f].pitch);
      return { n, pitch: FLUTES[f].pitch, amp: FLUTES[f].amp };
    });
    return { linerG, mediums, glue };
  }, [width, depth, ft.join('')]);

  // Layer stack, bottom to top: liner, (medium, liner) × n
  const layers = useMemo(() => {
    const out: { kind: 'liner' | 'medium'; idx: number; y: number }[] = [];
    let y = 0;
    out.push({ kind: 'liner', idx: 0, y });
    ft.forEach((f, i) => {
      y += linerT / 2 + FLUTES[f].amp;
      out.push({ kind: 'medium', idx: i, y });
      y += FLUTES[f].amp + linerT / 2;
      out.push({ kind: 'liner', idx: i + 1, y });
    });
    const mid = y / 2;
    return out.map((o) => ({ ...o, y: o.y - mid }));
  }, [ft.join('')]);

  const refs = useRef<(THREE.Object3D | null)[]>([]);
  const labelRefs = useRef<(HTMLDivElement | null)[]>([]);
  const glueRefs = useRef<(THREE.InstancedMesh | null)[]>([]);

  const glueGeo = useMemo(() => new THREE.CylinderGeometry(0.006, 0.006, depth * 0.98, 6).rotateX(Math.PI / 2), [depth]);

  useLayoutEffect(() => {
    // Position glue beads once (crest lines of each medium)
    {
      geos.glue.forEach((gl, i) => {
        const im = glueRefs.current[i];
        if (!im) return;
        const m = new THREE.Matrix4();
        let k = 0;
        for (let j = 0; j < gl.n; j++) {
          const xTop = -width / 2 + (j + 0.25) * gl.pitch;
          const xBot = -width / 2 + (j + 0.75) * gl.pitch;
          m.makeTranslation(xTop, gl.amp, 0);
          im.setMatrixAt(k++, m);
          m.makeTranslation(xBot, -gl.amp, 0);
          im.setMatrixAt(k++, m);
        }
        im.count = k;
        im.instanceMatrix.needsUpdate = true;
      });
    }
  }, [geos, width]);

  useFrame(() => {
    const e = ease(typeof explode === 'number' ? explode : explode.current);
    const n = layers.length;
    layers.forEach((L, i) => {
      const o = refs.current[i];
      if (!o) return;
      o.position.y = L.y + (layerOffsets ? layerOffsets.current[i] ?? 0 : (i - (n - 1) / 2) * gap * e);
      const lab = labelRefs.current[i];
      if (lab) lab.style.opacity = String(Math.max(0, (e - 0.55) / 0.45));
    });
  });

  return (
    <group>
      {layers.map((L, i) =>
        L.kind === 'liner' ? (
          <mesh
            key={i}
            ref={(r) => (refs.current[i] = r)}
            geometry={geos.linerG}
            material={materials?.liner ?? (L.idx === 0 ? innerLiner : liner)}
            castShadow
            receiveShadow
          >
            {labels?.[i] && (
              <Html position={labelOffset ?? [width / 2 + 0.1, 0, depth / 2]} zIndexRange={[5, 0]} wrapperClass="board-label">
                <div ref={(d) => (labelRefs.current[i] = d)} className="board-label-inner" style={{ opacity: 0 }}>
                  {labels[i]}
                </div>
              </Html>
            )}
          </mesh>
        ) : (
          <group key={i} ref={(r) => (refs.current[i] = r)}>
            <mesh geometry={geos.mediums[L.idx]} material={materials?.medium ?? medium} castShadow receiveShadow />
            {showGlue && (
              <instancedMesh
                ref={(r) => (glueRefs.current[L.idx] = r)}
                args={[glueGeo, glueMat, geos.glue[L.idx].n * 2]}
              />
            )}
            {labels?.[i] && (
              <Html position={labelOffset ?? [width / 2 + 0.1, 0, depth / 2]} zIndexRange={[5, 0]} wrapperClass="board-label">
                <div ref={(d) => (labelRefs.current[i] = d)} className="board-label-inner" style={{ opacity: 0 }}>
                  {labels[i]}
                </div>
              </Html>
            )}
          </group>
        ),
      )}
    </group>
  );
}
