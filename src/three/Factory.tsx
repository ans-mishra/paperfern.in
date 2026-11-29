import { useMemo, useRef, type MutableRefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoundedBox, Environment, Lightformer } from '@react-three/drei';
import { PaperRoll, RollStand, FlutedRoll, SmoothRoll, SidePlates, Conveyor, Pallet, mats } from './Machines';
import { Board } from './Board';
import { FoldableBox } from './FoldableBox';
import { fluteGeometry, ribbonGeometry, dielineShape, sheetFromShape, range, ease, lerp, roundedRect } from './geometry';
import { dielineTexture } from './dieline';
import { kraftTexture, kraftBump, fluteEdgeTexture, floorTexture, floorRoughness, panelTexture, filmTexture } from './textures';
import { quality } from '../lib/quality';
import { damp } from '../hooks/useScrollProgress';

export const STAGE_COUNT = 8;
export const SX = [0, 9, 18, 27, 36, 45, 54, 63]; // station x positions
const CONVEYOR_Y = 0.8;
const DIMS = { l: 1.6, w: 1.1, h: 1.1 };
const SHEET_T = 0.035;

type Progress = MutableRefObject<{ target: number; value: number }>;
const local = (p: number, i: number) => Math.min(1, Math.max(0, p * STAGE_COUNT - i));

/* ------------------------------------------------------------------ */
/* Camera rig: Catmull-Rom path through two keyframes per stage         */
/* ------------------------------------------------------------------ */

const KEYS: { pos: [number, number, number]; tgt: [number, number, number] }[] = [
  { pos: [-8.2, 3.4, 9.6], tgt: [-1.0, 1.4, 0] },
  { pos: [3.0, 3.4, 9.2], tgt: [4.0, 1.3, 0] },
  { pos: [7.6, 2.3, 5.6], tgt: [9.2, 1.35, 0] },
  { pos: [12.2, 1.75, 3.3], tgt: [11.4, 1.3, 0.6] },
  { pos: [15.4, 3.4, 7.0], tgt: [17.8, 1.6, 0] },
  { pos: [20.6, 3.0, 6.2], tgt: [18.6, 1.6, 0] },
  { pos: [24.5, 3.6, 7.0], tgt: [26.5, 1.0, 0] },
  { pos: [30.0, 4.2, 6.0], tgt: [28.2, 0.9, 0] },
  { pos: [33.5, 3.2, 6.6], tgt: [35.6, 1.1, 0] },
  { pos: [38.8, 3.8, 5.6], tgt: [37.0, 1.0, 0] },
  { pos: [42.4, 3.8, 7.4], tgt: [44.6, 1.3, 0] },
  { pos: [47.6, 3.6, 6.6], tgt: [45.4, 1.2, 0] },
  { pos: [49.8, 4.0, 8.6], tgt: [53.4, 1.3, 0] },
  { pos: [57.4, 3.3, 7.4], tgt: [54.2, 1.4, 0] },
  { pos: [59.6, 3.4, 7.4], tgt: [63, 1.5, 0] },
  { pos: [70, 9.5, 17], tgt: [58, 1, -0.5] },
];

function CameraRig({ progress, light }: { progress: Progress; light: MutableRefObject<THREE.DirectionalLight | null> }) {
  const { camera, size } = useThree();
  const curves = useMemo(
    () => ({
      pos: new THREE.CatmullRomCurve3(KEYS.map((k) => new THREE.Vector3(...k.pos)), false, 'centripetal'),
      tgt: new THREE.CatmullRomCurve3(KEYS.map((k) => new THREE.Vector3(...k.tgt)), false, 'centripetal'),
    }),
    [],
  );
  const tmpP = useMemo(() => new THREE.Vector3(), []);
  const tmpT = useMemo(() => new THREE.Vector3(), []);
  const rm = quality().reducedMotion;
  useFrame((_, dt) => {
    const pr = progress.current;
    pr.value = damp(pr.value, pr.target, rm ? 30 : 4.5, Math.min(dt, 0.05));
    const n = KEYS.length;
    const u = Math.min(1, Math.max(0, (pr.value * n - 0.5) / (n - 1)));
    curves.pos.getPoint(u, tmpP);
    curves.tgt.getPoint(u, tmpT);
    // The die press (stage 6) is far wider than the other machines: ease the
    // camera back around it so columns, crown and platen all read.
    const sf = pr.value * STAGE_COUNT;
    const wide = ease(range(sf, 4.7, 5.2)) * (1 - ease(range(sf, 5.85, 6.3)));
    // Portrait screens: the lower ~45% is covered by stage copy, so widen the
    // lens, pull back along the view direction and shift the projection so the
    // subject sits centred in the upper half of the screen.
    const aspect = size.width / size.height;
    const cam = camera as THREE.PerspectiveCamera;
    if (aspect < 1) {
      const k = Math.min(1, aspect);
      // keep enough distance that a whole machine (≈5–7 units) fits the width
      const dist = tmpP.distanceTo(tmpT);
      const want = Math.max(dist * lerp(2.4, 1.2, k), lerp(22, 9, k)) * (1 + 0.35 * wide);
      tmpP.sub(tmpT).setLength(want).add(tmpT);
      const fov = lerp(50, 40, k);
      const shift = Math.round(size.height * lerp(0.22, 0.08, k));
      if (cam.fov !== fov || cam.view?.offsetY !== shift || cam.view?.fullHeight !== size.height || cam.view?.fullWidth !== size.width) {
        cam.fov = fov;
        cam.setViewOffset(size.width, size.height, 0, shift, size.width, size.height);
      }
    }
    // Landscape: pan so the subject sits right of the stage copy.
    else {
      if (cam.view?.enabled || cam.fov !== 38) {
        cam.fov = 38;
        cam.clearViewOffset();
      }
      tmpP.sub(tmpT).multiplyScalar(1 + 0.6 * wide).add(tmpT);
      tmpP.y += 1.4 * wide;
      tmpT.y += 0.6 * wide;
      const pan = Math.min(1.5, (aspect - 1) * 2.4) * (1 - range(pr.value, 0.94, 1));
      tmpP.x -= pan;
      tmpT.x -= pan;
    }
    camera.position.copy(tmpP);
    camera.lookAt(tmpT);
    const L = light.current;
    if (L) {
      L.position.set(tmpT.x + 5, tmpT.y + 9, tmpT.z + 6);
      L.target.position.copy(tmpT);
      L.target.updateMatrixWorld();
    }
  });
  return null;
}

/* ------------------------------------------------------------------ */
/* Environment: floor, corrugated cladding wall, overhead lights         */
/* ------------------------------------------------------------------ */

function Hall() {
  const rich = quality().tier !== 'low';
  const floor = useMemo(() => {
    const t = floorTexture().clone();
    t.repeat.set(11, 4); // ~10 × 10 unit slabs between saw-cut joints
    t.needsUpdate = true;
    const rough = floorRoughness().clone();
    rough.repeat.set(22, 8);
    rough.needsUpdate = true;
    return rich
      ? new THREE.MeshPhysicalMaterial({ map: t, roughnessMap: rough, roughness: 0.75, metalness: 0, clearcoat: 0.18, clearcoatRoughness: 0.35 })
      : new THREE.MeshStandardMaterial({ map: t, roughness: 0.7 });
  }, [rich]);
  const wall = useMemo(() => {
    const g = fluteGeometry(96, 12, 1.1, 0.14, 8);
    g.rotateX(Math.PI / 2);
    return g;
  }, []);
  const wallMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#545A55', roughness: 0.55, metalness: 0.45, side: THREE.DoubleSide }), []);
  const dado = useMemo(() => new THREE.MeshStandardMaterial({ color: '#2F3430', roughness: 0.6, metalness: 0.2 }), []);
  const lane = useMemo(() => new THREE.MeshStandardMaterial({ color: '#D9B03E', roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2 }), []);
  const M = mats();
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[30, 0, 0]} material={floor} receiveShadow>
        <planeGeometry args={[110, 40]} />
      </mesh>
      <mesh geometry={wall} material={wallMat} position={[30, 6, -7]} />
      {/* painted dado band along the wall base */}
      <mesh position={[30, 0.6, -6.82]} material={dado}>
        <boxGeometry args={[96, 1.2, 0.1]} />
      </mesh>
      {/* steel portal columns along the wall */}
      {Array.from({ length: 12 }).map((_, i) => (
        <group key={i} position={[-10.5 + i * 9, 0, -6.6]}>
          <mesh position={[0, 5, 0]} material={M.paintDark} castShadow>
            <boxGeometry args={[0.36, 10, 0.06]} />
          </mesh>
          {[-1, 1].map((s) => (
            <mesh key={s} position={[s * 0.17, 5, 0.14]} material={M.paintDark}>
              <boxGeometry args={[0.03, 10, 0.3]} />
            </mesh>
          ))}
          <mesh position={[0, 0.04, 0.12]} material={M.charcoal}>
            <boxGeometry args={[0.6, 0.08, 0.5]} />
          </mesh>
        </group>
      ))}
      {/* overhead light bars */}
      {Array.from({ length: 12 }).map((_, i) => (
        <group key={i} position={[-6 + i * 7, 8.5, -1]}>
          <mesh material={M.lamp}>
            <boxGeometry args={[3.2, 0.06, 0.4]} />
          </mesh>
          <mesh position={[0, 0.07, 0]} material={M.charcoal}>
            <boxGeometry args={[3.3, 0.08, 0.5]} />
          </mesh>
        </group>
      ))}
      {/* floor lane markings: crisp walkway edges either side of the line */}
      {[-2.6, -2.75, 2.6, 2.75].map((z) => (
        <mesh key={z} rotation-x={-Math.PI / 2} position={[30, 0.004, z]} material={lane} receiveShadow>
          <planeGeometry args={[100, 0.07]} />
        </mesh>
      ))}
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* 1 · Raw material                                                     */
/* ------------------------------------------------------------------ */

function webMaterial(tone: 'natural' | 'light' | 'dark') {
  const t = kraftTexture(tone).clone();
  t.repeat.set(1, 1);
  t.needsUpdate = true;
  return new THREE.MeshStandardMaterial({ map: t, bumpMap: kraftBump(), bumpScale: 0.4, roughness: 0.85, side: THREE.DoubleSide });
}

function RawMaterial({ progress }: { progress: Progress }) {
  const rollA = useRef<THREE.Group>(null);
  const rollB = useRef<THREE.Group>(null);
  const mediumWeb = useRef<THREE.Mesh>(null);
  const linerWeb = useRef<THREE.Mesh>(null);
  const { geoM, geoL, matM, matL } = useMemo(() => {
    const cM = new THREE.CatmullRomCurve3(
      [
        [0, 0.41, 0],
        [1.3, 0.34, 0],
        [2.8, 0.5, 0],
        [5.2, 1.0, 0],
        [7.3, 1.3, 0],
        [9, 1.3, 0],
      ].map((v) => new THREE.Vector3(...(v as [number, number, number]))),
    );
    const cL = new THREE.CatmullRomCurve3(
      [
        [-3.2, 2.42, 0],
        [-2.2, 3.3, 0],
        [0, 3.8, 0],
        [8, 3.95, 0],
        [14, 3.9, 0],
        [16.4, 3.3, 0],
        [17.6, 2.3, 0],
      ].map((v) => new THREE.Vector3(...(v as [number, number, number]))),
    );
    return { geoM: ribbonGeometry(cM, 2.3, 220), geoL: ribbonGeometry(cL, 2.3, 320), matM: webMaterial('dark'), matL: webMaterial('natural') };
  }, []);
  const M = mats();

  useFrame(() => {
    const p = progress.current.value;
    const lp = local(p, 0);
    const spin = p * 26;
    if (rollA.current) rollA.current.rotation.z = -spin;
    if (rollB.current) rollB.current.rotation.z = -spin * 0.9;
    const reveal = 0.06 + 0.94 * ease(range(lp, 0.05, 0.85));
    const idxM = geoM.index!.count;
    const idxL = geoL.index!.count;
    geoM.setDrawRange(0, Math.floor((idxM * reveal) / 6) * 6);
    geoL.setDrawRange(0, Math.floor((idxL * ease(range(lp, 0.15, 1))) / 6) * 6);
    // moving paper
    if (matM.map) matM.map.offset.x = -p * 60;
    if (matL.map) matL.map.offset.x = -p * 60;
    if (linerWeb.current) linerWeb.current.visible = lp > 0.15 || p > 0.125;
    void mediumWeb;
  });

  return (
    <group>
      {/* fluting medium reel */}
      <group position={[0, 1.42, 0]}>
        <PaperRoll ref={rollA} radius={1.0} width={2.4} tone="dark" />
      </group>
      <RollStand height={1.42} />
      {/* kraft liner reel */}
      <group position={[-3.2, 1.42, 0]}>
        <PaperRoll ref={rollB} radius={1.0} width={2.4} tone="natural" />
      </group>
      <group position={[-3.2, 0, 0]}>
        <RollStand height={1.42} />
      </group>
      {/* spare reels waiting on the floor */}
      {[-7, -9.3].map((x, i) => (
        <group key={x} position={[x, 1.1, i ? 0.8 : -0.5]} rotation={[Math.PI / 2, 0, 0]}>
          <PaperRoll radius={0.9} width={2.2} tone={i ? 'light' : 'natural'} />
        </group>
      ))}
      {/* idler rolls guiding the web */}
      <group position={[2.8, 0.34, 0]}>
        <SmoothRoll radius={0.14} length={2.6} />
      </group>
      <group position={[-2.2, 3.15, 0]}>
        <SmoothRoll radius={0.14} length={2.6} />
      </group>
      {/* overhead bridge carrying the liner web */}
      {[1.5, 6, 10.5, 14.5].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          {[-1.45, 1.45].map((z) => (
            <mesh key={z} position={[0, 1.9, z]} material={M.paintDark} castShadow>
              <boxGeometry args={[0.12, 3.8, 0.12]} />
            </mesh>
          ))}
          <mesh position={[0, 3.82, 0]} rotation={[Math.PI / 2, 0, 0]} material={M.steel}>
            <cylinderGeometry args={[0.08, 0.08, 2.8, 16]} />
          </mesh>
        </group>
      ))}
      <mesh ref={mediumWeb} geometry={geoM} material={matM} castShadow receiveShadow />
      <mesh ref={linerWeb} geometry={geoL} material={matL} castShadow receiveShadow />
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* 2 · Corrugation                                                      */
/* ------------------------------------------------------------------ */

const PITCH = 0.12;
const AMP = 0.04;

function Corrugation({ progress }: { progress: Progress }) {
  const upper = useRef<THREE.Group>(null);
  const lower = useRef<THREE.Group>(null);
  const press = useRef<THREE.Group>(null);
  const strip = useRef<THREE.Mesh>(null);
  const x0 = SX[1];
  const teeth = 22;
  const geo = useMemo(() => fluteGeometry(7.6, 2.3, PITCH, AMP, 8), []);
  const mat = useMemo(() => {
    const t = kraftTexture('dark').clone();
    t.repeat.set(6, 1);
    t.needsUpdate = true;
    return new THREE.MeshStandardMaterial({ map: t, bumpMap: kraftBump(), bumpScale: 0.5, roughness: 0.85, side: THREE.DoubleSide });
  }, []);

  useFrame(() => {
    const p = progress.current.value;
    const lp = local(p, 1);
    const a = p * 60;
    if (upper.current) upper.current.rotation.z = -a;
    if (lower.current) lower.current.rotation.z = a + Math.PI / teeth;
    if (press.current) press.current.rotation.z = a * 1.4;
    // fluted sheet emerges from the nip and advances
    const reveal = Math.max(p > 2 / STAGE_COUNT ? 1 : 0, ease(range(lp, 0.08, 0.9)));
    const quads = geo.index!.count / 6;
    geo.setDrawRange(0, Math.floor(quads * reveal) * 6);
    if (strip.current) strip.current.position.x = 0.1 + 3.8 + ((p * 8) % PITCH);
  });

  return (
    <group position={[x0, 0, 0]}>
      <SidePlates d={2.6} h={2.8} gap={3.1} bearings={[[0, 1.765, 0.22], [0, 0.835, 0.22], [0.85, 1.66, 0.17]]} frontBearings={false} />
      <group ref={upper} position={[0, 1.3 + 0.42 + 0.035, 0]}>
        <FlutedRoll radius={0.4} teeth={teeth} toothH={0.07} length={2.7} />
      </group>
      <group ref={lower} position={[0, 1.3 - 0.42 - 0.035, 0]}>
        <FlutedRoll radius={0.4} teeth={teeth} toothH={0.07} length={2.7} />
      </group>
      {/* pressure roll and preheater */}
      <group ref={press} position={[0.85, 1.3 + 0.36, 0]}>
        <SmoothRoll radius={0.26} length={2.7} />
      </group>
      <group position={[-1.6, 0.62, 0]}>
        <SmoothRoll radius={0.42} length={2.7} material={mats().paintDark} />
      </group>
      {/* steam lines */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[-0.8, 2.9, s * 1.2]} rotation={[0, 0, Math.PI / 2]} material={mats().steel}>
          <cylinderGeometry args={[0.06, 0.06, 2.2, 12]} />
        </mesh>
      ))}
      <mesh ref={strip} geometry={geo} material={mat} position={[3.9, 1.3, 0]} castShadow receiveShadow />
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* 3 · Pasting & layering                                               */
/* ------------------------------------------------------------------ */

function Pasting({ progress }: { progress: Progress }) {
  const x0 = SX[2];
  const offsets = useRef<number[]>([0, 0, 0, 0, 0]);
  const glueRoll = useRef<THREE.Group>(null);
  const board5 = useRef<THREE.Group>(null);
  const outWeb = useRef<THREE.Mesh>(null);
  const M = mats();
  const outGeo = useMemo(() => {
    const c = new THREE.CatmullRomCurve3([
      new THREE.Vector3(x0 + 1.3, 1.3, 0),
      new THREE.Vector3(x0 + 2.1, 1.26, 0),
      new THREE.Vector3(x0 + 2.8, 1.02, 0),
      new THREE.Vector3(x0 + 3.4, CONVEYOR_Y + 0.1, 0),
    ]);
    return ribbonGeometry(c, 2.3, 80);
  }, [x0]);
  const outMat = useMemo(() => webMaterial('natural'), []);

  useFrame(() => {
    const p = progress.current.value;
    const lp = local(p, 2);
    // 3-ply forms first: layers converge from an exploded stack
    const a = 1 - ease(range(lp, 0.08, 0.45));
    // then two more layers arrive from above to make 5-ply
    const b = 1 - ease(range(lp, 0.55, 0.9));
    const o = offsets.current;
    o[0] = -0.55 * a;
    o[1] = 0;
    o[2] = 0.55 * a;
    o[3] = 0.55 * a + 0.7 + 2.6 * b;
    o[4] = 0.55 * a + 1.4 + 3.4 * b;
    if (board5.current) {
      // the upper two layers only appear once they start descending
      const kids = board5.current.children[0]?.children ?? [];
      kids.forEach((k, i) => (k.visible = i < 3 || b < 0.995));
    }
    if (glueRoll.current) glueRoll.current.rotation.z = p * 40;
    if (outMat.map) outMat.map.offset.x = -p * 60;
    const reveal = p > 3 / STAGE_COUNT ? 1 : ease(range(lp, 0.4, 1));
    outGeo.setDrawRange(0, Math.floor((outGeo.index!.count * reveal) / 6) * 6);
    if (outWeb.current) outWeb.current.visible = reveal > 0.01;
  });

  return (
    <group>
      <group position={[x0, 0, 0]}>
        <SidePlates d={3.4} h={3.4} gap={3.1} bearings={[[-1.2, 1.06, 0.15], [1.1, 1.75, 0.16], [1.1, 0.88, 0.16]]} />
        {/* glue applicator: roll partly submerged in a starch pan */}
        <group ref={glueRoll} position={[-1.2, 1.3 - 0.04 - 0.2, 0]}>
          <SmoothRoll radius={0.2} length={2.6} material={M.glue} />
        </group>
        <mesh position={[-1.2, 0.86, 0]} material={M.charcoal} castShadow>
          <boxGeometry args={[0.7, 0.24, 2.7]} />
        </mesh>
        <mesh position={[-1.2, 0.98, 0]} material={M.glue}>
          <boxGeometry args={[0.62, 0.02, 2.6]} />
        </mesh>
        {/* bonding press rolls */}
        <group position={[1.1, 1.75, 0]}>
          <SmoothRoll radius={0.22} length={2.7} />
        </group>
        <group position={[1.1, 0.88, 0]}>
          <SmoothRoll radius={0.22} length={2.7} />
        </group>
      </group>
      {/* The board being formed. Layers: liner · flute · liner (· flute · liner) */}
      <group ref={board5} position={[x0, 1.3, 0]}>
        <Board width={2.6} depth={2.3} ply={5} flutes={['C', 'B']} layerOffsets={offsets} />
      </group>
      {/* bonded board web leaving toward the cut-off */}
      <mesh ref={outWeb} geometry={outGeo} material={outMat} castShadow receiveShadow />
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Sheet that travels through cutting → printing → die-cutting          */
/* ------------------------------------------------------------------ */

function useSheetMaterials(stage: 'blank' | 'scored' | 'printed', planes: THREE.Plane[]) {
  return useMemo(() => {
    const face = new THREE.MeshStandardMaterial({
      map: dielineTexture(DIMS, stage),
      bumpMap: kraftBump(),
      bumpScale: 0.4,
      roughness: 0.86,
      clippingPlanes: planes,
      side: THREE.DoubleSide,
    });
    const edge = new THREE.MeshStandardMaterial({ map: fluteEdgeTexture(3), roughness: 0.92, clippingPlanes: planes, side: THREE.DoubleSide });
    return [face, edge];
  }, [stage, planes]);
}

function TravellingSheet({ progress }: { progress: Progress }) {
  // Clip planes at each machine's centre line: material changes as the sheet passes through.
  const planes = useMemo(
    () => ({
      beforeCut: new THREE.Plane(new THREE.Vector3(-1, 0, 0), SX[3]),
      afterCut: new THREE.Plane(new THREE.Vector3(1, 0, 0), -SX[3]),
      beforePrint: new THREE.Plane(new THREE.Vector3(-1, 0, 0), SX[4]),
      afterPrint: new THREE.Plane(new THREE.Vector3(1, 0, 0), -SX[4]),
    }),
    [],
  );
  const geos = useMemo(() => {
    const rect = new THREE.Shape();
    const { total, height } = dielineShape(DIMS);
    roundedRect(rect, -total / 2, -height / 2, total, height, 0.004);
    return {
      blank: sheetFromShape(rect, SHEET_T),
      slotted: sheetFromShape(dielineShape(DIMS).shape, SHEET_T),
      holed: sheetFromShape(dielineShape(DIMS, 0.14, 0.025, true).shape, SHEET_T),
      total,
    };
  }, []);
  const mBlank = useSheetMaterials('blank', [planes.beforeCut]);
  const mScored = useSheetMaterials('scored', [planes.afterCut, planes.beforePrint]);
  const mPrinted = useSheetMaterials('printed', [planes.afterPrint]);
  const mPrintedFree = useSheetMaterials('printed', []);
  const sheet = useRef<THREE.Group>(null);
  const plain = useRef<THREE.Group>(null);
  const holed = useRef<THREE.Mesh>(null);

  useFrame(() => {
    const p = progress.current.value;
    const l3 = local(p, 3), l4 = local(p, 4), l5 = local(p, 5);
    const g = sheet.current;
    if (!g) return;
    // Visible from the cut-off (end of stage 3) until handed to the folder (stage 7)
    const active = p > 2.6 / STAGE_COUNT && p < 6.05 / STAGE_COUNT;
    g.visible = active;
    const H = 2.8; // half sheet length
    let x: number;
    if (p < 3 / STAGE_COUNT) x = SX[3] - H;
    else if (p < 4 / STAGE_COUNT) x = lerp(SX[3] - H, SX[3] + H, ease(l3));
    else if (p < 5 / STAGE_COUNT) x = lerp(SX[3] + H, SX[4] + H, ease(l4));
    else if (l5 < 0.25) x = lerp(SX[4] + H, SX[5], ease(range(l5, 0, 0.25)));
    else if (l5 < 0.66) x = SX[5];
    else x = lerp(SX[5], SX[6] - 4.5, ease(range(l5, 0.66, 1)));
    g.position.set(x, CONVEYOR_Y + 0.08 + SHEET_T / 2, 0);
    const punched = p >= 5 / STAGE_COUNT && l5 >= 0.45;
    if (plain.current) plain.current.visible = !punched;
    if (holed.current) holed.current.visible = punched;
  });

  return (
    <group ref={sheet}>
      <group ref={plain}>
        <mesh geometry={geos.blank} material={mBlank} castShadow receiveShadow />
        <mesh geometry={geos.slotted} material={mScored} castShadow receiveShadow />
        <mesh geometry={geos.slotted} material={mPrinted} castShadow receiveShadow />
      </group>
      <mesh ref={holed} geometry={geos.holed} material={mPrintedFree} castShadow receiveShadow visible={false} />
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* 4 · Cutting, scoring & slotting                                      */
/* ------------------------------------------------------------------ */

function Slotter({ progress }: { progress: Progress }) {
  const x0 = SX[3];
  const knife = useRef<THREE.Group>(null);
  const shafts = useRef<THREE.Group>(null);
  const M = mats();
  const { fd } = dielineShape(DIMS);
  const creaseZ = DIMS.h / 2; // score lines sit ±h/2 from centre (flap creases)
  void fd;
  useFrame(() => {
    const p = progress.current.value;
    if (knife.current) knife.current.rotation.z = -p * 50;
    if (shafts.current) shafts.current.children.forEach((c) => (c.rotation.z = -p * 70));
  });
  return (
    <group>
      {/* rotary cut-off knife at the end of the board web */}
      <group position={[x0 - 5.75, 0, 0]}>
        <SidePlates d={1.4} h={2} gap={3.1} lamp={false} cabinet={false} bearings={[[0, CONVEYOR_Y + 0.5, 0.18]]} />
        <group ref={knife} position={[0, CONVEYOR_Y + 0.5, 0]}>
          <SmoothRoll radius={0.26} length={2.7} material={M.paintDark} />
          <mesh position={[0, 0.3, 0]} material={M.chrome} castShadow>
            <boxGeometry args={[0.03, 0.18, 2.62]} />
          </mesh>
        </group>
      </group>
      <group position={[x0, 0, 0]}>
        <SidePlates d={2.2} h={2.4} gap={3.1} bearings={[[0, CONVEYOR_Y + 0.55, 0.14]]} />
        <group ref={shafts}>
          {/* upper scoring shaft with two crease wheels + slotting heads */}
          <group position={[0, CONVEYOR_Y + 0.55, 0]}>
            <mesh rotation={[Math.PI / 2, 0, 0]} material={M.steel}>
              <cylinderGeometry args={[0.08, 0.08, 3.0, 16]} />
            </mesh>
            {[-creaseZ, creaseZ].map((z) => (
              <group key={z} position={[0, 0, z]}>
                <mesh rotation={[Math.PI / 2, 0, 0]} material={M.chrome} castShadow>
                  <cylinderGeometry args={[0.42, 0.42, 0.05, 48]} />
                </mesh>
                <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.09]} material={M.paint}>
                  <cylinderGeometry args={[0.3, 0.3, 0.1, 32]} />
                </mesh>
                <mesh position={[0, 0.38, 0.12]} material={M.chrome}>
                  <boxGeometry args={[0.2, 0.12, 0.05]} />
                </mesh>
              </group>
            ))}
          </group>
          <group position={[0, CONVEYOR_Y - 0.4, 0]}>
            <mesh rotation={[Math.PI / 2, 0, 0]} material={M.steel}>
              <cylinderGeometry args={[0.32, 0.32, 2.8, 32]} />
            </mesh>
          </group>
        </group>
      </group>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* 5 · Printing                                                         */
/* ------------------------------------------------------------------ */

function Printer({ progress }: { progress: Progress }) {
  const x0 = SX[4];
  const rolls = useRef<THREE.Group>(null);
  const M = mats();
  const plate = useMemo(() => new THREE.MeshStandardMaterial({ color: '#1E3B2C', roughness: 0.45, metalness: 0.1 }), []);
  const anilox = useMemo(() => new THREE.MeshStandardMaterial({ color: '#4A4C49', roughness: 0.3, metalness: 0.8 }), []);
  useFrame(() => {
    const p = progress.current.value;
    rolls.current?.children.forEach((c, i) => (c.rotation.z = (i % 2 ? 1 : -1) * p * 60));
  });
  return (
    <group position={[x0, 0, 0]}>
      <SidePlates d={2.6} h={3.0} gap={3.1} bearings={[[0, CONVEYOR_Y + 0.42, 0.2], [0.42, CONVEYOR_Y + 0.85, 0.15], [0, CONVEYOR_Y - 0.28, 0.19]]} />
      <group ref={rolls}>
        <group position={[0, CONVEYOR_Y + 0.08 + 0.3 + 0.04, 0]}>
          <SmoothRoll radius={0.3} length={2.7} material={plate} />
        </group>
        <group position={[0.42, CONVEYOR_Y + 0.85, 0]}>
          <SmoothRoll radius={0.2} length={2.7} material={anilox} />
        </group>
        <group position={[0, CONVEYOR_Y - 0.28, 0]}>
          <SmoothRoll radius={0.28} length={2.7} />
        </group>
      </group>
      {/* ink chamber + doctor blade */}
      <mesh position={[0.78, CONVEYOR_Y + 0.9, 0]} material={M.charcoal} castShadow>
        <boxGeometry args={[0.22, 0.34, 2.6]} />
      </mesh>
      <mesh position={[0.68, CONVEYOR_Y + 0.92, 0]} material={M.ink}>
        <boxGeometry args={[0.04, 0.26, 2.5]} />
      </mesh>
      {/* ink drum */}
      <mesh position={[1.9, 0.45, 1.9]} material={M.paintDark} castShadow>
        <cylinderGeometry args={[0.34, 0.34, 0.9, 32]} />
      </mesh>
      <mesh position={[1.9, 0.91, 1.9]} material={M.ink}>
        <cylinderGeometry args={[0.3, 0.3, 0.02, 32]} />
      </mesh>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* 6 · Die-cutting                                                      */
/* ------------------------------------------------------------------ */

function DiePress({ progress }: { progress: Progress }) {
  const x0 = SX[5];
  const platen = useRef<THREE.Group>(null);
  const scraps = useRef<THREE.Group>(null);
  const M = mats();
  const { xs, y0, fd } = dielineShape(DIMS);
  const holeGeo = useMemo(() => {
    const s = new THREE.Shape();
    const hw = DIMS.w * 0.32, hh = 0.09;
    roundedRect(s, -hw / 2, -hh / 2, hw, hh, hh / 2);
    return new THREE.ExtrudeGeometry(s, { depth: SHEET_T, bevelEnabled: false }).rotateX(-Math.PI / 2);
  }, []);
  const scrapMat = useMemo(() => new THREE.MeshStandardMaterial({ map: kraftTexture('natural'), roughness: 0.9 }), []);
  const holePos = [1, 3].map((i) => [(xs[i] + xs[i + 1]) / 2, -(y0 + fd + DIMS.h * 0.78)] as const);
  const rule = useMemo(() => new THREE.MeshStandardMaterial({ color: '#C8CBCA', metalness: 1, roughness: 0.25 }), []);
  const dieBoard = useMemo(() => new THREE.MeshStandardMaterial({ color: '#C2A274', roughness: 0.8 }), []);

  useFrame(() => {
    const p = progress.current.value;
    const lp = local(p, 5);
    const down = ease(range(lp, 0.28, 0.45)) * (1 - ease(range(lp, 0.5, 0.64)));
    if (platen.current) platen.current.position.y = lerp(2.9, CONVEYOR_Y + 0.08 + SHEET_T + 0.2, down);
    if (scraps.current) {
      const f = range(lp, 0.47, 0.75);
      scraps.current.visible = f > 0 && f < 1;
      scraps.current.children.forEach((c, i) => {
        c.position.y = CONVEYOR_Y + 0.1 - f * f * 1.2;
        c.rotation.x = f * (i ? 1.2 : -0.9);
      });
    }
  });

  return (
    <group position={[x0, 0, 0]}>
      {/* bed: cast base with a steel cutting plate */}
      <RoundedBox args={[6.2, CONVEYOR_Y - 0.06, 3.2]} radius={0.06} smoothness={2} position={[0, (CONVEYOR_Y - 0.06) / 2, 0]} material={M.paintDark} castShadow receiveShadow />
      <mesh position={[0, CONVEYOR_Y - 0.03, 0]} material={M.steel} receiveShadow>
        <boxGeometry args={[6.0, 0.06, 3.0]} />
      </mesh>
      {/* column base collars */}
      {[-1, 1].map((sx) =>
        [-1, 1].map((sz) => (
          <mesh key={`c${sx}${sz}`} position={[sx * 3.25, CONVEYOR_Y + 0.1, sz * 1.75]} material={M.charcoal} castShadow>
            <cylinderGeometry args={[0.22, 0.22, 0.2, 24]} />
          </mesh>
        )),
      )}
      {/* hydraulic ram housing on the crown */}
      <RoundedBox args={[1.6, 0.6, 1.2]} radius={0.08} position={[0, 4.15, 0]} material={M.paintDark} castShadow />
      {[-0.5, 0.5].map((x) => (
        <mesh key={x} position={[x, 4.62, 0]} material={M.steel}>
          <cylinderGeometry args={[0.16, 0.16, 0.36, 24]} />
        </mesh>
      ))}
      {/* columns */}
      {[-1, 1].map((sx) =>
        [-1, 1].map((sz) => (
          <mesh key={`${sx}${sz}`} position={[sx * 3.25, 2.1, sz * 1.75]} material={M.chrome} castShadow>
            <cylinderGeometry args={[0.13, 0.13, 3.0, 24]} />
          </mesh>
        )),
      )}
      {/* crown */}
      <RoundedBox args={[7, 0.6, 4]} radius={0.08} position={[0, 3.6, 0]} material={M.paint} castShadow />
      <mesh position={[0, 3.25, 0]} material={M.chrome}>
        <cylinderGeometry args={[0.35, 0.35, 0.3, 32]} />
      </mesh>
      {/* moving platen with die board and steel rules */}
      <group ref={platen} position={[0, 2.9, 0]}>
        <RoundedBox args={[6.4, 0.34, 3.3]} radius={0.05} position={[0, 0.17, 0]} material={M.paint} castShadow />
        <mesh position={[0, -0.04, 0]} material={dieBoard}>
          <boxGeometry args={[5.9, 0.08, 2.5]} />
        </mesh>
        {holePos.map(([x, z], i) => (
          <mesh key={i} position={[x, -0.1, z]} rotation={[Math.PI / 2, 0, 0]} scale={[1.1, 0.28, 1]} material={rule}>
            <torusGeometry args={[0.16, 0.012, 6, 32]} />
          </mesh>
        ))}
      </group>
      <group ref={scraps} visible={false}>
        {holePos.map(([x, z], i) => (
          <mesh key={i} geometry={holeGeo} material={scrapMat} position={[x, CONVEYOR_Y, z]} castShadow />
        ))}
      </group>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* 7 · Folding & assembly                                               */
/* ------------------------------------------------------------------ */

function Folding({ progress }: { progress: Progress }) {
  const x0 = SX[6];
  const g = useRef<THREE.Group>(null);
  const fold = useRef(0);
  const M = mats();
  useFrame(() => {
    const p = progress.current.value;
    const lp = local(p, 6);
    const el = g.current;
    if (!el) return;
    el.visible = p >= 6.05 / STAGE_COUNT;
    const slide = ease(range(lp, 0.05, 0.16));
    const rise = ease(range(lp, 0.16, 0.3));
    fold.current = p >= 7 / STAGE_COUNT ? 1 : range(lp, 0.3, 0.94);
    el.position.x = lerp(SX[6] - 4.5 + 0.0, x0, slide);
    const bottomIn = ease(range(fold.current, 0.42, 0.66));
    el.position.y = lerp(CONVEYOR_Y + 0.08 + SHEET_T / 2, CONVEYOR_Y + 0.1 + DIMS.h / 2 + (DIMS.w / 2) * (1 - bottomIn), rise);
    el.rotation.x = lerp(-Math.PI / 2, 0, rise);
    el.rotation.y = lerp(0, -0.5, ease(range(lp, 0.35, 1)));
  });
  return (
    <group>
      {/* assembly table */}
      <RoundedBox args={[4.4, CONVEYOR_Y, 3.2]} radius={0.06} smoothness={2} position={[x0, CONVEYOR_Y / 2, 0]} material={M.paintDark} castShadow receiveShadow />
      <mesh position={[x0, CONVEYOR_Y + 0.04, 0]} material={M.steel} receiveShadow>
        <boxGeometry args={[4.5, 0.08, 3.3]} />
      </mesh>
      {/* stitcher arm */}
      <group position={[x0 + 2.4, 0, -1.6]}>
        <RoundedBox args={[0.3, 3.2, 0.3]} radius={0.05} smoothness={2} position={[0, 1.6, 0]} material={M.paint} castShadow />
        <RoundedBox args={[1.6, 0.24, 0.24]} radius={0.05} smoothness={2} position={[-0.6, 3.1, 0.6]} rotation={[0, 0.8, 0]} material={M.paint} castShadow />
        <mesh position={[0, 0.05, 0]} material={M.charcoal}>
          <cylinderGeometry args={[0.4, 0.45, 0.1, 24]} />
        </mesh>
        <mesh position={[-1.1, 2.8, 1.1]} material={M.chrome}>
          <boxGeometry args={[0.18, 0.5, 0.18]} />
        </mesh>
      </group>
      <group ref={g} visible={false}>
        <FoldableBox dims={DIMS} thickness={SHEET_T} handles fold={fold} tape print="brand" />
      </group>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* 8 · Dispatch                                                         */
/* ------------------------------------------------------------------ */

function Dispatch({ progress }: { progress: Progress }) {
  const x0 = SX[7];
  const s = 0.6;
  const cols = 2, rows = 3, layers = 3;
  const N = cols * rows * layers;
  const boxMats = useMemo(() => {
    const side = new THREE.MeshStandardMaterial({ map: panelTexture('side'), roughness: 0.86 });
    const front = new THREE.MeshStandardMaterial({ map: panelTexture('front'), roughness: 0.86 });
    const top = new THREE.MeshStandardMaterial({ map: panelTexture('top'), roughness: 0.86 });
    return [side, side, top, top, front, front];
  }, []);
  const boxGeo = useMemo(() => new THREE.BoxGeometry(DIMS.l * s, DIMS.h * s, DIMS.w * s), []);
  const im = useMemo(() => {
    const m = new THREE.InstancedMesh(boxGeo, boxMats, N);
    m.castShadow = m.receiveShadow = true;
    m.count = 0;
    return m;
  }, [boxGeo, boxMats, N]);
  const slots = useMemo(() => {
    const out: THREE.Vector3[] = [];
    for (let y = 0; y < layers; y++)
      for (let r = 0; r < rows; r++)
        for (let c = 0; c < cols; c++)
          out.push(new THREE.Vector3((c - (cols - 1) / 2) * DIMS.l * s, 0.31 + (y + 0.5) * DIMS.h * s, (r - (rows - 1) / 2) * DIMS.w * s));
    return out;
  }, []);
  const bundles = useRef<THREE.Group>(null);
  const film = useRef<THREE.Mesh>(null);
  const filmMat = useMemo(
    () => new THREE.MeshPhysicalMaterial({ map: filmTexture(), color: '#E9F0EC', transparent: true, opacity: 0.38, roughness: 0.15, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false }),
    [],
  );
  const flatMat = useMemo(() => {
    const top = new THREE.MeshStandardMaterial({ map: kraftTexture('natural'), roughness: 0.88 });
    const edge = new THREE.MeshStandardMaterial({ map: fluteEdgeTexture(3), roughness: 0.9 });
    return [edge, edge, top, top, edge, edge];
  }, []);
  const filmGeo = useMemo(() => {
    const H = DIMS.h * s * layers + 0.04;
    return new THREE.BoxGeometry(DIMS.l * s * cols + 0.06, H, DIMS.w * s * rows + 0.06).translate(0, H / 2, 0);
  }, []);
  const strapMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#1B3A2B', roughness: 0.5 }), []);
  const m4 = useMemo(() => new THREE.Matrix4(), []);
  const q = useMemo(() => new THREE.Quaternion(), []);
  const sc = useMemo(() => new THREE.Vector3(1, 1, 1), []);
  const tmp = useMemo(() => new THREE.Vector3(), []);

  useFrame(() => {
    const p = progress.current.value;
    const lp = local(p, 7);
    let count = 0;
    for (let i = 0; i < N; i++) {
      const t0 = 0.02 + (i / N) * 0.55;
      const f = ease(range(lp, t0, t0 + 0.08));
      if (f <= 0) continue;
      tmp.copy(slots[i]);
      tmp.y += (1 - f) * 2.2;
      m4.compose(tmp, q, sc);
      im.setMatrixAt(count++, m4);
    }
    im.count = count;
    im.instanceMatrix.needsUpdate = true;
    bundles.current?.children.forEach((b, i) => {
      const t0 = 0.3 + i * 0.1;
      const f = ease(range(lp, t0, t0 + 0.1));
      b.visible = f > 0;
      b.position.y = 0.31 + i * 0.36 + 0.17 + (1 - f) * 2;
    });
    if (film.current) {
      const f = ease(range(lp, 0.72, 0.92));
      film.current.visible = f > 0;
      film.current.scale.y = Math.max(0.001, f);
    }
  });

  const flatW = (DIMS.l + DIMS.w) * 0.62, flatD = (DIMS.h + DIMS.w) * 0.62;
  return (
    <group>
      <group position={[x0 - 1.4, 0, 0]}>
        <Pallet w={2.2} d={2.1} />
        <primitive object={im} />
        <mesh ref={film} geometry={filmGeo} position={[0, 0.31, 0]} material={filmMat} visible={false} />
      </group>
      <group position={[x0 + 2.2, 0, 0.2]} rotation={[0, -0.25, 0]}>
        <Pallet w={2.2} d={2.1} />
        <group ref={bundles}>
          {Array.from({ length: 4 }).map((_, i) => (
            <group key={i} visible={false}>
              {Array.from({ length: 8 }).map((_, k) => (
                <mesh key={k} material={flatMat} position={[0, -0.15 + k * 0.042, 0]} castShadow receiveShadow>
                  <boxGeometry args={[flatW, 0.036, flatD]} />
                </mesh>
              ))}
              {[-0.45, 0.45].map((x) => (
                <mesh key={x} position={[x, 0, 0]} material={strapMat}>
                  <boxGeometry args={[0.05, 0.36, flatD + 0.02]} />
                </mesh>
              ))}
            </group>
          ))}
        </group>
      </group>
      {/* loading-bay door frame */}
      <mesh position={[x0 + 6.5, 3, -4]} material={mats().safety}>
        <boxGeometry args={[0.2, 6, 0.2]} />
      </mesh>
    </group>
  );
}

/* ------------------------------------------------------------------ */
/* Assembled scene                                                      */
/* ------------------------------------------------------------------ */

export function FactoryScene({ progress }: { progress: Progress }) {
  const light = useRef<THREE.DirectionalLight>(null);
  const q = quality();
  return (
    <>
      <color attach="background" args={['#22231F']} />
      <fog attach="fog" args={['#22231F', 20, 58]} />
      <ambientLight intensity={0.35} />
      <hemisphereLight args={['#FFF1DD', '#3A3B37', 0.9]} />
      {q.tier !== 'low' &&
        SX.map((x) => <pointLight key={x} position={[x, 4.6, 3]} intensity={22} distance={13} decay={1.6} color="#FFE6C4" />)}
      <directionalLight
        ref={light}
        intensity={2.4}
        color="#FFEBD0"
        castShadow={q.shadows}
        shadow-mapSize={[q.shadowMap, q.shadowMap]}
        shadow-camera-left={-9}
        shadow-camera-right={9}
        shadow-camera-top={9}
        shadow-camera-bottom={-9}
        shadow-camera-far={40}
        shadow-bias={-0.0005}
        shadow-normalBias={0.03}
      />
      <directionalLight position={[-10, 6, 10]} intensity={0.5} color="#DCE9DF" />
      <Environment resolution={q.tier === 'high' ? 256 : 128} frames={1} environmentIntensity={0.55}>
        <color attach="background" args={['#3A3B37']} />
        <Lightformer form="rect" intensity={3} color="#FFF1DE" position={[0, 8, 0]} rotation-x={Math.PI / 2} scale={[30, 4, 1]} />
        <Lightformer form="rect" intensity={1.4} color="#F6F1E7" position={[0, 3, 10]} scale={[30, 5, 1]} />
        <Lightformer form="rect" intensity={0.6} color="#8DB79A" position={[-12, 3, -4]} rotation-y={Math.PI / 2} scale={[10, 4, 1]} />
        <Lightformer form="rect" intensity={0.8} color="#DEBF94" position={[12, 2, -4]} rotation-y={-Math.PI / 2} scale={[10, 4, 1]} />
      </Environment>
      <CameraRig progress={progress} light={light} />
      <Hall />
      <RawMaterial progress={progress} />
      <Corrugation progress={progress} />
      <Pasting progress={progress} />
      <group position={[(SX[3] - 6 + SX[7] - 3) / 2, 0, 0]}>
        <Conveyor length={SX[7] - 3 - (SX[3] - 6)} width={2.8} height={CONVEYOR_Y} />
      </group>
      <Slotter progress={progress} />
      <Printer progress={progress} />
      <DiePress progress={progress} />
      <TravellingSheet progress={progress} />
      <Folding progress={progress} />
      <Dispatch progress={progress} />
    </>
  );
}
