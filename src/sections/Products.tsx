import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, ContactShadows } from '@react-three/drei';
import * as THREE from 'three';
import { SceneCanvas } from '../components/SceneCanvas';
import { StudioLights } from '../components/Lights';
import { FoldableBox } from '../three/FoldableBox';
import { Board } from '../three/Board';
import { Pallet } from '../three/Machines';
import { PPBoxSet, PPBoard } from '../three/PP';
import { kraftTexture, fluteEdgeTexture } from '../three/textures';
import { PRODUCTS, type Product } from '../config/products';
import { damp } from '../hooks/useScrollProgress';
import { lerp, ease, range } from '../three/geometry';
import { quality } from '../lib/quality';

function Sheets() {
  const mats = useMemo(() => {
    const top = new THREE.MeshStandardMaterial({ map: kraftTexture('natural'), roughness: 0.88 });
    const edge = new THREE.MeshStandardMaterial({ map: fluteEdgeTexture(3), roughness: 0.9 });
    return [edge, edge, top, top, edge, edge];
  }, []);
  return (
    <group position={[0, -0.55, 0]}>
      {Array.from({ length: 14 }).map((_, i) => (
        <mesh key={i} material={mats} position={[Math.sin(i * 1.7) * 0.03, i * 0.05, Math.cos(i * 2.3) * 0.03]} rotation={[0, Math.sin(i) * 0.02, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.6, 0.045, 1.8]} />
        </mesh>
      ))}
    </group>
  );
}

function Model({ product, fold }: { product: Product; fold: { current: number } }) {
  const m = product.model;
  if (m.kind === 'sheets') return <Sheets />;
  if (m.kind === 'pp')
    return (
      <group position={[0, -0.55, 0]}>
        <PPBoxSet dims={m.dims} rows={m.rows} cols={m.cols} />
      </group>
    );
  return (
    <group position={[0, m.pallet ? -0.25 : 0, 0]}>
      <group position={[0, m.dims.h / 2 - 0.55 + (m.pallet ? 0.33 : 0), 0]}>
        <FoldableBox dims={m.dims} thickness={m.thickness} tone={m.tone} print={m.print} handles={m.handles} fold={fold} tape />
      </group>
      {m.pallet && (
        <>
          <group position={[0, -0.55, 0]}>
            <Pallet w={2.3} d={1.8} />
          </group>
          {[-0.5, 0.5].map((x) => (
            <mesh key={x} position={[x, m.dims.h / 2 - 0.55 + 0.33, 0]}>
              <boxGeometry args={[0.06, m.dims.h + 0.02, m.dims.w + 0.02]} />
              <meshStandardMaterial color="#1B3A2B" roughness={0.5} />
            </mesh>
          ))}
        </>
      )}
    </group>
  );
}

function ProductScene({ active, exploded }: { active: number; exploded: boolean }) {
  const [shown, setShown] = useState(active);
  const holder = useRef<THREE.Group>(null);
  const sample = useRef<THREE.Group>(null);
  const explode = useRef(0);
  // Transition phase: 1 = settled. Going out, the box opens its flaps then shrinks;
  // the next product grows in open and folds shut — a quick "re-make" between types.
  const phase = useRef(1);
  // OrbitControls sets touch-action:none, which traps vertical page scrolling on phones.
  // Let the browser keep vertical pans; horizontal drags still rotate the model.
  const gl = useThree((st) => st.gl);
  useEffect(() => {
    const id = requestAnimationFrame(() => (gl.domElement.style.touchAction = 'pan-y'));
    return () => cancelAnimationFrame(id);
  }, [gl]);
  const fold = useRef(1);
  const rm = quality().reducedMotion;
  useFrame((state, dt) => {
    const target = shown === active ? 1 : 0;
    if (shown === active) phase.current = Math.min(1, phase.current + dt * (rm ? 20 : 1.5));
    else phase.current = Math.max(0, phase.current - dt * (rm ? 20 : 2.2));
    if (shown !== active && phase.current <= 0.001) setShown(active);
    const t = phase.current;
    fold.current = lerp(0.6, 1, ease(range(t, 0.45, 1)));
    const g = holder.current;
    if (g) {
      const s = Math.max(0.0001, ease(range(t, 0, 0.45)));
      g.scale.setScalar(s);
      g.rotation.y = (1 - s) * (target ? -0.9 : 0.9);
      g.position.x = damp(g.position.x, exploded ? -1.0 : 0, 5, dt);
    }
    explode.current = damp(explode.current, exploded ? 1 : 0, 4, dt);
    if (sample.current) {
      sample.current.visible = explode.current > 0.01;
      sample.current.position.x = lerp(0.9, 1.55, explode.current);
      sample.current.scale.setScalar(Math.max(0.001, explode.current) * 0.62);
      sample.current.rotation.y = -0.6 + (rm ? 0 : Math.sin(state.clock.elapsedTime * 0.4) * 0.08);
    }
  });
  const p = PRODUCTS[shown];
  return (
    <>
      <StudioLights keyPos={[4, 7, 4]} shadowSize={4} />
      <group ref={holder}>
        <Model product={p} fold={fold} />
      </group>
      <group ref={sample} position={[1.85, 0.25, 0]} rotation={[0.35, -0.6, 0]}>
        {p.model.kind === 'pp' ? (
          <PPBoard key={p.id} width={2.4} depth={1.6} explode={explode} gap={0.5} />
        ) : (
          <Board key={p.id} width={2.4} depth={1.6} ply={p.construction.ply} flutes={p.construction.flutes} explode={explode} gap={p.construction.ply === 7 ? 0.36 : 0.5} />
        )}
      </group>
      <ContactShadows position={[0, -0.56, 0]} opacity={0.4} scale={12} blur={2.4} far={3} color="#3A2A1A" frames={Infinity} />
      <OrbitControls enableZoom={false} enablePan={false} autoRotate={!rm && !exploded} autoRotateSpeed={0.6} minPolarAngle={0.5} maxPolarAngle={1.45} target={[0, 0.1, 0]} />
    </>
  );
}

export function Products() {
  const [active, setActive] = useState(0);
  const [exploded, setExploded] = useState(false);
  const p = PRODUCTS[active];
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const onKey = (e: React.KeyboardEvent, i: number) => {
    const dir = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0;
    if (!dir) return;
    e.preventDefault();
    const n = (i + dir + PRODUCTS.length) % PRODUCTS.length;
    setActive(n);
    tabs.current[n]?.focus();
  };

  return (
    <section id="products" className="relative overflow-hidden bg-ivory-200 py-24 md:py-32" aria-labelledby="products-title">
      <div className="mx-auto max-w-[1440px] px-5 md:px-10">
        <div className="grid gap-6 md:grid-cols-[1fr_auto] md:items-end">
          <div>
            <p className="label text-kraft-700">Products</p>
            <h2 id="products-title" className="mt-5 font-display text-[clamp(2.2rem,4.6vw,4.2rem)] font-[360] leading-[1.02] tracking-[-0.02em] text-charcoal">
              Board, built for the job.
            </h2>
          </div>
          <p className="max-w-[26rem] text-charcoal-700">Choose a product to inspect it. Drag to rotate, and open the construction view to see how the board is layered.</p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 md:mt-12 md:gap-8 lg:grid-cols-[15rem_minmax(0,1fr)_19rem] lg:gap-10">
          <div role="tablist" aria-label="Product types" aria-orientation="vertical" className="-mx-5 flex min-w-0 snap-x scroll-px-5 gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0">
            {PRODUCTS.map((x, i) => (
              <button
                key={x.id}
                ref={(b) => (tabs.current[i] = b)}
                role="tab"
                id={`tab-${x.id}`}
                aria-selected={i === active}
                aria-controls="product-panel"
                tabIndex={i === active ? 0 : -1}
                onClick={() => setActive(i)}
                onKeyDown={(e) => onKey(e, i)}
                className={`group flex min-h-[44px] shrink-0 snap-start items-center gap-3 whitespace-nowrap border-b py-3 text-left transition-colors lg:border-b lg:py-3.5 ${
                  i === active ? 'border-fern-700 text-fern-800 max-lg:bg-fern-800 max-lg:!text-ivory' : 'border-charcoal/10 text-charcoal-500 hover:text-charcoal'
                } max-lg:rounded-full max-lg:border max-lg:px-4 max-lg:py-2`}
              >
                <span className="font-mono text-[0.7rem] text-charcoal-500 max-lg:hidden">{String(i + 1).padStart(2, '0')}</span>
                <span className="font-display text-lg lg:text-xl">{x.short}</span>
              </button>
            ))}
          </div>

          <div className="relative aspect-[4/3] min-h-[340px] overflow-hidden rounded-[2px] bg-ivory-50 ring-1 ring-charcoal/[0.06] max-sm:aspect-square lg:aspect-auto lg:min-h-[560px]">
            <SceneCanvas fallback="products.webp" fallbackAlt={`${p.name} — 3D view`} camera={{ position: [3.4, 2.2, 5.4], fov: 34 }}>
              <ProductScene active={active} exploded={exploded} />
            </SceneCanvas>
            <button
              onClick={() => setExploded((e) => !e)}
              aria-pressed={exploded}
              className="absolute bottom-4 left-4 inline-flex min-h-[44px] items-center gap-2 rounded-full bg-ivory/90 px-4 text-sm text-charcoal shadow-sm backdrop-blur transition hover:bg-ivory"
            >
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
                <path d="M2 5l7-3 7 3-7 3-7-3zM2 9l7 3 7-3M2 13l7 3 7-3" />
              </svg>
              {exploded ? 'Hide construction' : 'Show construction'}
            </button>
            <span className="label absolute right-4 top-4 text-charcoal-500" aria-hidden="true">
              <span className="[@media(pointer:coarse)]:hidden">Drag to rotate</span>
              <span className="hidden [@media(pointer:coarse)]:inline">Swipe to rotate</span>
            </span>
          </div>

          <div id="product-panel" role="tabpanel" aria-labelledby={`tab-${p.id}`} aria-live="polite" className="lg:pt-2">
            <h3 className="font-display text-3xl font-[360] leading-tight text-charcoal">{p.name}</h3>
            <p className="mt-4 leading-relaxed text-charcoal-700">{p.description}</p>
            <dl className="mt-8 border-t border-charcoal/10">
              <div className="flex justify-between gap-4 border-b border-charcoal/10 py-3 text-sm">
                <dt className="text-charcoal-500">Construction</dt>
                <dd className="text-right text-charcoal">{p.construction.label}</dd>
              </div>
              <div className="flex justify-between gap-4 border-b border-charcoal/10 py-3 text-sm">
                <dt className="text-charcoal-500">Board</dt>
                <dd className="text-right text-charcoal">
                  {p.construction.board ?? `${p.construction.ply}-ply · ${p.construction.flutes.join(' + ')}-flute`}
                </dd>
              </div>
            </dl>
            <p className="label mt-8 text-kraft-700">Suited to</p>
            <ul className="mt-3 space-y-2 text-sm text-charcoal-700">
              {p.suited.map((s) => (
                <li key={s} className="flex gap-3">
                  <span className="mt-2 h-px w-4 shrink-0 bg-fern-600" />
                  {s}
                </li>
              ))}
            </ul>
            <p className="mt-8 text-xs text-charcoal-500">Dimensions, board grade, material and print are made to your specification.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
