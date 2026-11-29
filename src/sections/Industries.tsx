import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { ContactShadows } from '@react-three/drei';
import * as THREE from 'three';
import { SceneCanvas } from '../components/SceneCanvas';
import { StudioLights } from '../components/Lights';
import { FoldableBox } from '../three/FoldableBox';
import { Pallet, mats } from '../three/Machines';
import { Carton, OpenTray, Partitions, Drum, Bottle, FabricRoll, Gear } from '../three/Props';
import { filmTexture } from '../three/textures';
import { useScrollProgress, damp } from '../hooks/useScrollProgress';
import { site } from '../config/site';
import { quality } from '../lib/quality';

interface Industry {
  id: string;
  name: string;
  line: string;
  needs: string[];
  /** Where corrugated PP boxes are used in this industry (shown as a note). */
  pp?: string;
  bg: string;
}

const INDUSTRIES: Industry[] = [
  { id: 'pharmaceuticals', name: 'Pharmaceuticals', line: 'Clean, clearly labelled shippers for cartons, bottles and medical supplies.', needs: ['Clean surfaces', 'Clear labelling', 'Inner cartons & shippers'], pp: 'Washable trays and bins for clean areas and in-plant handling', bg: '#E3ECE5' },
  { id: 'chemicals', name: 'Chemicals', line: 'Strong outer packaging and trays for drums, cans and containers.', needs: ['Heavy-duty board', 'Hazard-mark printing', 'Stable trays'], bg: '#ECE6D9' },
  { id: 'fmcg', name: 'FMCG', line: 'Shelf-ready trays and shippers that move fast from line to shelf.', needs: ['Shelf-ready packs', 'Brand print', 'High volumes'], bg: '#F1E5D0' },
  { id: 'food-beverages', name: 'Food & Beverages', line: 'Partitioned cartons and crates that keep bottles and produce safe.', needs: ['Partitions', 'Ventilation', 'Stacking strength'], pp: 'Moisture-resistant, washable crates for produce and dairy', bg: '#EADDC6' },
  { id: 'textiles', name: 'Textiles', line: 'Cartons for fabric rolls, garments and yarn — protected from dust and handling.', needs: ['Long formats', 'Light weight', 'Dust protection'], pp: 'Reusable boxes and separators for yarn cones and bobbins', bg: '#F2ECE0' },
  { id: 'electronics', name: 'Electronics', line: 'Precisely sized boxes and inserts that hold devices still in transit.', needs: ['Snug inserts', 'E-flute retail packs', 'Cushioning'], pp: 'Partitioned trays that keep PCBs and components apart', bg: '#E4EBE5' },
  { id: 'e-commerce', name: 'E-commerce', line: 'Mailers and shippers built for parcel networks and great unboxing.', needs: ['Mailer boxes', 'Right-sized cartons', 'Printed inside & out'], bg: '#F0E6D4' },
  { id: 'automotive', name: 'Automotive Components', line: 'Multi-wall cartons for heavy, oily or precise parts and assemblies.', needs: ['5-ply strength', 'Part separation', 'Returnable formats'], pp: 'Returnable partitioned bins for parts between plants and suppliers', bg: '#E5E1D7' },
  { id: 'industrial', name: 'Industrial Manufacturing', line: 'Custom-built packaging around machinery, tooling and bulk components.', needs: ['Custom sizing', 'Reinforcement', 'Pallet bases'], pp: 'Reusable component bins and trays for line-side handling', bg: '#DCE5DE' },
  { id: 'logistics', name: 'Logistics', line: 'Unitised, stackable and wrapped loads that travel well across the network.', needs: ['Uniform sizes', 'Pallet stacking', 'Wrapped loads'], pp: 'Returnable boxes and totes for closed-loop supply chains', bg: '#ECE5D6' },
];

const GAP = 9;

/* --- vignettes ------------------------------------------------------- */

function Pharma() {
  return (
    <group>
      <group position={[0, 0.55, 0]}>
        <FoldableBox dims={{ l: 1.6, w: 1.1, h: 1.1 }} fold={0.74} tone="white" print="brand" />
      </group>
      {[-1.95, -1.5, -1.05].map((x, i) => (
        <Carton key={x} size={[0.38, 0.62, 0.24]} tone="white" print="plain" position={[x, 0.31, 0.75]} rotation={[0, 0.2, 0]} label={i === 1 ? ['Rx', 'BATCH NO.', '#2F6649'] : undefined} />
      ))}
      <Carton size={[0.9, 0.5, 0.6]} tone="white" print="brand" position={[1.5, 0.25, 0.5]} rotation={[0, -0.4, 0]} label={['MEDICAL SUPPLIES', 'KEEP DRY', '#2F6649']} />
    </group>
  );
}

function Chemicals() {
  return (
    <group>
      <OpenTray size={[1.4, 0.3, 1.4]} tone="dark" position={[-0.2, 0, 0]} />
      {[
        [-0.53, -0.33],
        [0.13, -0.33],
        [-0.53, 0.33],
        [0.13, 0.33],
      ].map(([x, z], i) => (
        <Drum key={i} position={[x, 0.03, z]} color={i % 2 ? '#2F5F8A' : '#3A6E98'} />
      ))}
      <Carton size={[0.8, 0.8, 0.8]} tone="dark" print="mono" position={[1.5, 0.4, 0.3]} rotation={[0, -0.3, 0]} label={['KEEP UPRIGHT', 'HANDLE WITH CARE', '#A65A1E']} />
    </group>
  );
}

function FMCG() {
  const colors = ['#C84B31', '#2F6649', '#E0B04A', '#2F5F8A'];
  return (
    <group>
      {[0, 1].map((tier) => (
        <group key={tier} position={[0, tier * 0.62, 0]}>
          <OpenTray size={[1.8, 0.5, 0.9]} frontCut tone="natural" />
          {Array.from({ length: 6 }).map((_, i) =>
            [0, 1].map((r) => (
              <mesh key={`${i}${r}`} position={[-0.75 + i * 0.3, 0.24, -0.18 + r * 0.36]} castShadow>
                <cylinderGeometry args={[0.11, 0.11, 0.42, 24]} />
                <meshStandardMaterial color={colors[(i + r + tier) % 4]} roughness={0.35} />
              </mesh>
            )),
          )}
        </group>
      ))}
      <Carton size={[1.1, 0.7, 0.8]} print="retail" position={[1.8, 0.35, 0.4]} rotation={[0, -0.5, 0]} />
    </group>
  );
}

function Food() {
  return (
    <group>
      <OpenTray size={[1.6, 0.55, 1.2]} tone="natural" />
      <Partitions size={[1.6, 0.5, 1.2]} nx={4} nz={3} />
      {Array.from({ length: 4 }).map((_, i) =>
        Array.from({ length: 3 }).map((__, k) => <Bottle key={`${i}${k}`} position={[-0.6 + i * 0.4, 0.03, -0.4 + k * 0.4]} color={k === 1 ? '#7A4A2A' : '#3E6B4F'} />),
      )}
      <Carton size={[1.0, 0.6, 0.7]} tone="light" print="brand" position={[1.7, 0.3, 0.5]} rotation={[0, -0.4, 0]} label={['FRESH PRODUCE', 'THIS WAY UP', '#2F6649']} />
    </group>
  );
}

function Textiles() {
  const c = ['#8B5A4A', '#2F4E6B', '#C9A56B', '#5D6B4A', '#9A3E3E'];
  return (
    <group>
      <OpenTray size={[2.0, 0.6, 1.0]} tone="natural" />
      {c.map((col, i) => (
        <FabricRoll key={i} color={col} length={1.85} radius={0.17} position={[0, 0.2 + (i > 2 ? 0.32 : 0), -0.32 + (i % 3) * 0.32 + (i > 2 ? 0.16 : 0)]} />
      ))}
      <Carton size={[1.2, 0.18, 0.9]} tone="light" print="brand" position={[1.9, 0.09, 0.5]} rotation={[0, -0.3, 0]} />
      <Carton size={[1.2, 0.18, 0.9]} tone="light" print="brand" position={[1.9, 0.27, 0.5]} rotation={[0, -0.25, 0]} />
    </group>
  );
}

function Electronics() {
  const pulp = useMemo(() => new THREE.MeshStandardMaterial({ color: '#CFC6B4', roughness: 1 }), []);
  return (
    <group>
      <group position={[0, 0.3, 0]}>
        <FoldableBox dims={{ l: 1.5, w: 1.0, h: 0.6 }} thickness={0.018} fold={0.78} tone="white" print="brand" />
      </group>
      <mesh position={[0, 0.3, -0.5]} material={pulp} castShadow receiveShadow>
        <boxGeometry args={[1.4, 0.42, 0.9]} />
      </mesh>
      <mesh position={[0, 0.53, -0.5]} castShadow>
        <boxGeometry args={[1.0, 0.06, 0.62]} />
        <meshPhysicalMaterial color="#141514" roughness={0.18} clearcoat={1} metalness={0.4} />
      </mesh>
      <Carton size={[0.9, 0.32, 0.65]} tone="white" print="retail" position={[1.5, 0.16, 0.5]} rotation={[0, -0.45, 0]} />
    </group>
  );
}

function Ecommerce() {
  return (
    <group>
      {[
        [0, 0, 0, 0.1],
        [0.1, 0.36, 0.05, -0.15],
        [-0.9, 0, 0.5, 0.4],
        [1.2, 0, 0.6, -0.3],
      ].map(([x, y, z, r], i) => (
        <Carton key={i} size={i === 2 ? [0.7, 0.5, 0.5] : [1.2, 0.34, 0.85]} tone="natural" print="brand" position={[x, (y as number) + (i === 2 ? 0.25 : 0.17), z]} rotation={[0, r, 0]} label={i < 2 ? ['PARCEL', 'HANDLE WITH CARE', '#1D1E1C'] : undefined} />
      ))}
      <group position={[1.9, 0.25, -0.4]}>
        <FoldableBox dims={{ l: 1.0, w: 0.7, h: 0.32 }} thickness={0.016} fold={0.8} tone="white" print="brand" />
      </group>
    </group>
  );
}

function Automotive() {
  return (
    <group>
      <group position={[0, 0.6, 0]}>
        <FoldableBox dims={{ l: 1.6, w: 1.2, h: 1.2 }} thickness={0.055} fold={0.76} tone="dark" print="mono" />
      </group>
      <Gear radius={0.42} position={[1.6, 0.06, 0.4]} rotation={[-Math.PI / 2, 0, 0]} />
      <Gear radius={0.28} teeth={14} position={[1.4, 0.06, -0.3]} rotation={[-Math.PI / 2, 0, 0.3]} />
      <mesh position={[-1.5, 0.12, 0.5]} rotation={[Math.PI / 2, 0, 0]} material={mats().steel} castShadow>
        <torusGeometry args={[0.24, 0.1, 16, 40]} />
      </mesh>
    </group>
  );
}

function Industrial() {
  return (
    <group>
      <Pallet w={2.4} d={1.8} />
      <Carton size={[2.2, 1.4, 1.6]} tone="dark" print="mono" position={[0, 1.0, 0]} label={['HEAVY LOAD', 'LIFT WITH FORKS', '#1B3A2B']} />
      {[-0.6, 0.6].map((x) => (
        <mesh key={x} position={[x, 1.0, 0]}>
          <boxGeometry args={[0.06, 1.42, 1.62]} />
          <meshStandardMaterial color="#1B3A2B" roughness={0.5} />
        </mesh>
      ))}
      <mesh position={[1.9, 0.35, 0.6]} material={mats().paint} castShadow>
        <boxGeometry args={[0.6, 0.7, 0.6]} />
      </mesh>
    </group>
  );
}

function Logistics() {
  const film = useMemo(() => new THREE.MeshPhysicalMaterial({ map: filmTexture(), color: '#E9F0EC', transparent: true, opacity: 0.35, roughness: 0.15, clearcoat: 1, depthWrite: false, side: THREE.DoubleSide }), []);
  const stack = (x: number, z: number, h: number) => (
    <group position={[x, 0, z]}>
      <Pallet w={1.6} d={1.3} />
      {Array.from({ length: h }).map((_, y) =>
        [0, 1].map((c) => [0, 1].map((r) => <Carton key={`${y}${c}${r}`} size={[0.78, 0.5, 0.64]} position={[-0.4 + c * 0.8, 0.56 + y * 0.5, -0.33 + r * 0.66]} />)),
      )}
      <mesh position={[0, 0.31 + (h * 0.5) / 2, 0]} material={film}>
        <boxGeometry args={[1.64, h * 0.5 + 0.02, 1.34]} />
      </mesh>
    </group>
  );
  return (
    <group>
      {stack(-0.4, 0, 3)}
      {stack(1.5, 0.6, 2)}
    </group>
  );
}

const VIGNETTES = [Pharma, Chemicals, FMCG, Food, Textiles, Electronics, Ecommerce, Automotive, Industrial, Logistics];

function IndustryScene({ progress }: { progress: { current: { target: number; value: number } } }) {
  const { camera, scene, size } = useThree();
  const bg = useMemo(() => INDUSTRIES.map((i) => new THREE.Color(i.bg)), []);
  const col = useMemo(() => new THREE.Color(), []);
  const groups = useRef<(THREE.Group | null)[]>([]);
  const rm = quality().reducedMotion;
  useFrame((state, dt) => {
    const pr = progress.current;
    pr.value = damp(pr.value, pr.target, rm ? 30 : 5, dt);
    const f = pr.value * (INDUSTRIES.length - 1);
    const i = Math.floor(f);
    const t = f - i;
    col.copy(bg[i]).lerp(bg[Math.min(i + 1, bg.length - 1)], t);
    scene.background = col;
    const portrait = size.width < size.height;
    const x = f * GAP;
    // Portrait: pull back so the whole vignette fits between the heading and the copy.
    camera.position.set(x + (portrait ? 0.2 : -0.9), portrait ? 5.4 : 3.2, portrait ? 14 : 7.6);
    camera.lookAt(x + (portrait ? 0.2 : -1.7), portrait ? -0.35 : 0.55, 0);
    groups.current.forEach((g, k) => {
      if (!g) return;
      g.rotation.y = -0.35 + (k - f) * 0.25 + (rm ? 0 : Math.sin(state.clock.elapsedTime * 0.3 + k) * 0.03);
      g.visible = Math.abs(k - f) < 1.6;
    });
  });
  return (
    <>
      <StudioLights keyPos={[4, 8, 5]} shadowSize={6} />
      {VIGNETTES.map((V, k) => (
        <group key={k} ref={(g) => (groups.current[k] = g)} position={[k * GAP, 0, 0]}>
          <V />
        </group>
      ))}
      <mesh rotation-x={-Math.PI / 2} position={[(INDUSTRIES.length - 1) * GAP * 0.5, -0.001, 0]} receiveShadow>
        <planeGeometry args={[INDUSTRIES.length * GAP + 20, 30]} />
        <shadowMaterial opacity={0.18} />
      </mesh>
      <ContactShadows position={[0, 0.001, 0]} scale={[INDUSTRIES.length * GAP * 2 + 20, 12]} opacity={0.35} blur={2} far={2.5} frames={Infinity} color="#3A2A1A" />
    </>
  );
}

export function Industries() {
  const section = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const progress = useScrollProgress(section, {
    onUpdate: (p) => {
      if (track.current) track.current.style.transform = `translate3d(${-p * (INDUSTRIES.length - 1) * 100}vw,0,0)`;
    },
  });
  return (
    <section id="industries" className="relative bg-ivory" aria-labelledby="industries-title">
      <div data-track="industries-track" ref={section as React.RefObject<HTMLDivElement>} style={{ height: `${INDUSTRIES.length * 45 + 100}vh` }} className="relative">
        <div className="sticky top-0 h-[100svh] overflow-hidden">
          <SceneCanvas fallback="industries.webp" fallbackAlt="Corrugated packaging arranged for different industries" camera={{ position: [-1.6, 3, 6.6], fov: 36 }} alwaysRender>
            <IndustryScene progress={progress} />
          </SceneCanvas>
          <div className="pointer-events-none absolute left-0 right-0 top-0 z-10 mx-auto max-w-[1440px] px-5 pt-[calc(5.25rem+env(safe-area-inset-top))] md:px-10 md:pt-28 lphone:pt-16">
            <p className="label text-kraft-700">Industries</p>
            <h2 id="industries-title" className="mt-3 max-w-[40rem] font-display text-[clamp(1.5rem,3.6vw,3.2rem)] md:mt-4 lphone:hidden font-[360] leading-[1.05] tracking-[-0.015em] text-charcoal">
              Packaging that understands what’s inside.
            </h2>
          </div>
          <div ref={track} className="absolute inset-y-0 left-0 flex will-change-transform" style={{ width: `${INDUSTRIES.length * 100}vw` }}>
            {INDUSTRIES.map((ind, i) => {
              const photo = site.industryPhotos[ind.id];
              return (
                <article key={ind.id} className="relative flex h-full w-screen shrink-0 items-end pb-[max(1.5rem,5svh)] md:items-center md:pb-0" aria-label={ind.name}>
                  {photo && (
                    <img src={photo} alt="" className="absolute right-0 top-0 h-full w-1/2 object-cover opacity-90 [mask-image:linear-gradient(90deg,transparent,black_30%)]" loading="lazy" />
                  )}
                  <div className="relative mx-auto w-full max-w-[1440px] px-5 md:px-10">
                    <div className="max-w-[24rem] md:mt-24 lphone:mt-10">
                      <p className="font-mono text-xs text-charcoal-500">
                        {String(i + 1).padStart(2, '0')} / {INDUSTRIES.length}
                      </p>
                      <h3 className="mt-2 font-display text-[clamp(2rem,5vw,4.4rem)] short:text-[1.75rem] md:mt-3 lphone:text-[2rem] font-[360] leading-none tracking-[-0.02em] text-fern-800">{ind.name}</h3>
                      <p className="mt-3 text-charcoal-700 short:text-[0.92rem] md:mt-5 md:text-lg lphone:mt-2 lphone:text-[0.92rem]">{ind.line}</p>
                      <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 short:hidden md:mt-6 lphone:hidden">
                        {ind.needs.map((n) => (
                          <li key={n} className="font-mono text-[0.75rem] uppercase tracking-[0.08em] text-charcoal-500">
                            {n}
                          </li>
                        ))}
                      </ul>
                      {ind.pp && (
                        <p className="mt-4 flex max-w-[24rem] items-start gap-2.5 border-t border-charcoal/10 pt-3 text-[0.85rem] leading-snug text-charcoal-700 short:hidden md:mt-5 lphone:hidden">
                          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.2" className="mt-0.5 shrink-0 text-fern-700" aria-hidden="true">
                            <rect x="1.5" y="1.5" width="13" height="13" />
                            <path d="M6 1.5v13M10.5 1.5v13M1.5 6h13M1.5 10.5h13" />
                          </svg>
                          <span>
                            <span className="font-mono text-[0.7rem] uppercase tracking-[0.08em] text-fern-700">Corrugated PP</span>
                            <span className="mx-1.5 text-charcoal-500">·</span>
                            {ind.pp}
                          </span>
                        </p>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
