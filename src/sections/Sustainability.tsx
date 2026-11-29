import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { SceneCanvas } from '../components/SceneCanvas';
import { useScrollProgress, damp } from '../hooks/useScrollProgress';
import { Fern } from '../components/Ferns';
import { quality } from '../lib/quality';
import { smooth } from '../three/geometry';

const STEPS = [
  { name: 'Fibre', text: 'Wood and recovered paper fibres, suspended as pulp.' },
  { name: 'Kraft paper', text: 'Fibres align and bond into strong, continuous kraft.' },
  { name: 'Corrugated board', text: 'Paper is fluted and layered into rigid board.' },
  { name: 'Box', text: 'Board is converted into packaging that protects.' },
  { name: 'Recycled', text: 'After use, the box returns as fibre for new paper.' },
];

type State = { pos: Float32Array; quat: Float32Array; col: THREE.Color };

/**
 * Fibres morph through five arrangements — pulp, sheet, fluted board, box,
 * recycling loop — interpolated by scroll. Each fibre is one instance.
 */
function FibreScene({ progress }: { progress: { current: { target: number; value: number } } }) {
  const q = quality();
  const N = q.tier === 'high' ? 1800 : q.tier === 'medium' ? 1100 : 600;
  const mesh = useRef<THREE.InstancedMesh>(null);
  const group = useRef<THREE.Group>(null);

  const states = useMemo<State[]>(() => {
    let seed = 9;
    const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const up = new THREE.Vector3(0, 1, 0);
    const mk = () => ({ pos: new Float32Array(N * 3), quat: new Float32Array(N * 4) });
    const setQ = (arr: Float32Array, i: number, dir: THREE.Vector3) => {
      const qq = new THREE.Quaternion().setFromUnitVectors(up, dir.normalize());
      arr.set([qq.x, qq.y, qq.z, qq.w], i * 4);
    };
    // 0 · pulp cloud
    const s0 = mk();
    for (let i = 0; i < N; i++) {
      const v = new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize().multiplyScalar(Math.cbrt(r()) * 2.1);
      v.y *= 0.8;
      s0.pos.set([v.x, v.y, v.z], i * 3);
      setQ(s0.quat, i, new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5));
    }
    // 1 · flat kraft sheet (fibres aligned in machine direction)
    const W = 3.4, D = 2.2;
    const grid: [number, number][] = [];
    for (let i = 0; i < N; i++) grid.push([(r() - 0.5) * W, (r() - 0.5) * D]);
    const s1 = mk();
    grid.forEach(([x, z], i) => {
      s1.pos.set([x, 0, z], i * 3);
      setQ(s1.quat, i, new THREE.Vector3(1, 0, (r() - 0.5) * 0.5));
    });
    // 2 · corrugated
    const s2 = mk();
    const k = (Math.PI * 2) / 0.42, amp = 0.16;
    grid.forEach(([x, z], i) => {
      const layer = i % 3; // liner / flute / liner
      const y = layer === 1 ? Math.sin(x * k) * amp : layer === 0 ? -amp - 0.03 : amp + 0.03;
      s2.pos.set([x, y, z], i * 3);
      const slope = layer === 1 ? Math.cos(x * k) * amp * k : 0;
      setQ(s2.quat, i, new THREE.Vector3(1, slope, (r() - 0.5) * 0.3));
    });
    // 3 · box surfaces
    const s3 = mk();
    const B = { x: 1.7, y: 1.2, z: 1.2 };
    const faces = [
      { n: [0, 1, 0], a: B.x * B.z },
      { n: [0, 0, 1], a: B.x * B.y },
      { n: [0, 0, -1], a: B.x * B.y },
      { n: [1, 0, 0], a: B.z * B.y },
      { n: [-1, 0, 0], a: B.z * B.y },
      { n: [0, -1, 0], a: B.x * B.z },
    ];
    const total = faces.reduce((s, f) => s + f.a, 0);
    for (let i = 0; i < N; i++) {
      let pick = r() * total, f = faces[0];
      for (const ff of faces) {
        if ((pick -= ff.a) <= 0) {
          f = ff;
          break;
        }
        f = ff;
      }
      const [nx, ny, nz] = f.n;
      const p = new THREE.Vector3((r() - 0.5) * B.x, (r() - 0.5) * B.y, (r() - 0.5) * B.z);
      if (nx) p.x = (nx * B.x) / 2;
      if (ny) p.y = (ny * B.y) / 2;
      if (nz) p.z = (nz * B.z) / 2;
      s3.pos.set([p.x, p.y, p.z], i * 3);
      const dir = nx ? new THREE.Vector3(0, r() - 0.5, 1) : new THREE.Vector3(1, ny ? 0 : r() - 0.5, ny ? r() - 0.5 : 0);
      setQ(s3.quat, i, dir);
    }
    // 4 · recycling loop (torus of fibres flowing back to pulp)
    const s4 = mk();
    for (let i = 0; i < N; i++) {
      const a = r() * Math.PI * 2, b = r() * Math.PI * 2;
      const R = 1.7, rr = 0.22 * Math.sqrt(r());
      const x = (R + rr * Math.cos(b)) * Math.cos(a), z = (R + rr * Math.cos(b)) * Math.sin(a), y = rr * Math.sin(b);
      s4.pos.set([x, y, z], i * 3);
      setQ(s4.quat, i, new THREE.Vector3(-Math.sin(a), (r() - 0.5) * 0.2, Math.cos(a)));
    }
    const cols = ['#EADFC9', '#C49460', '#B5864F', '#BE8F5A', '#8DB79A'].map((c) => new THREE.Color(c));
    return [s0, s1, s2, s3, s4].map((s, i) => ({ ...s, col: cols[i] }));
  }, [N]);

  const m4 = useMemo(() => new THREE.Matrix4(), []);
  const qa = useMemo(() => new THREE.Quaternion(), []);
  const qb = useMemo(() => new THREE.Quaternion(), []);
  const pv = useMemo(() => new THREE.Vector3(), []);
  const sv = useMemo(() => new THREE.Vector3(), []);
  // Per-fibre length/thickness variation so the mass reads as pulp, not matchsticks.
  const scales = useMemo(() => {
    let seed = 17;
    const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const a = new Float32Array(N * 2);
    for (let i = 0; i < N; i++) {
      a[i * 2] = 0.45 + r() * r() * 1.4; // length: mostly short, a few long
      a[i * 2 + 1] = 0.6 + r() * 0.7; // thickness
    }
    return a;
  }, [N]);
  const col = useMemo(() => new THREE.Color(), []);
  const tint = useMemo(() => new THREE.Color(), []);

  useLayoutEffect(() => {
    const im = mesh.current;
    if (!im) return;
    for (let i = 0; i < N; i++) im.setColorAt(i, states[0].col);
  }, [N, states]);

  useFrame((st, dt) => {
    const pr = progress.current;
    pr.value = damp(pr.value, pr.target, q.reducedMotion ? 30 : 4, dt);
    const f = Math.min(3.9999, Math.max(0, pr.value * 4.4 - 0.2));
    const i0 = Math.floor(f);
    const t = smooth(Math.min(1, (f - i0) * 1.25));
    const A = states[i0], B = states[i0 + 1];
    const im = mesh.current;
    if (!im) return;
    const time = q.reducedMotion ? 0 : st.clock.elapsedTime;
    col.copy(A.col).lerp(B.col, t);
    for (let i = 0; i < N; i++) {
      const j = i * 3, k = i * 4;
      // per-fibre stagger so the transformation sweeps rather than snaps
      const tt = smooth(Math.min(1, Math.max(0, t * 1.4 - ((i % 97) / 97) * 0.4)));
      pv.set(A.pos[j] + (B.pos[j] - A.pos[j]) * tt, A.pos[j + 1] + (B.pos[j + 1] - A.pos[j + 1]) * tt, A.pos[j + 2] + (B.pos[j + 2] - A.pos[j + 2]) * tt);
      if (i0 === 0 && tt < 1) pv.y += Math.sin(time * 0.8 + i) * 0.03 * (1 - tt);
      qa.set(A.quat[k], A.quat[k + 1], A.quat[k + 2], A.quat[k + 3]);
      qb.set(B.quat[k], B.quat[k + 1], B.quat[k + 2], B.quat[k + 3]);
      qa.slerp(qb, tt);
      const th = scales[i * 2 + 1];
      m4.compose(pv, qa, sv.set(th, scales[i * 2], th));
      im.setMatrixAt(i, m4);
      tint.copy(col).offsetHSL(0, 0, ((i % 13) / 13 - 0.5) * 0.12);
      im.setColorAt(i, tint);
    }
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    if (group.current) group.current.rotation.y = -0.5 + pr.value * 1.6 + (i0 === 3 ? 0 : time * 0.04);
  });

  return (
    <>
      <hemisphereLight args={['#FFF4E2', '#14291F', 0.7]} />
      <directionalLight position={[3, 6, 4]} intensity={1.8} color="#FFF1DD" />
      <directionalLight position={[-4, 2, -3]} intensity={0.8} color="#8DB79A" />
      <group ref={group} rotation={[0.42, 0, 0]}>
        <instancedMesh ref={mesh} args={[undefined, undefined, N]}>
          <cylinderGeometry args={[0.0055, 0.0035, 0.15, 5]} />
          <meshStandardMaterial roughness={0.9} />
        </instancedMesh>
      </group>
    </>
  );
}

export function Sustainability() {
  const section = useRef<HTMLElement>(null);
  const steps = useRef<(HTMLLIElement | null)[]>([]);
  const ferns = useRef<HTMLDivElement>(null);
  const progress = useScrollProgress(section, {
    onUpdate: (p) => {
      const f = Math.min(4, Math.max(0, p * 4.4 - 0.2));
      const active = Math.min(4, Math.round(f));
      steps.current.forEach((el, i) => el?.classList.toggle('is-active', i === active));
      ferns.current?.querySelectorAll<SVGPathElement>('.fern-stroke').forEach((path) => {
        const len = 1600;
        path.style.strokeDasharray = String(len);
        path.style.strokeDashoffset = String(len * (1 - Math.min(1, p * 1.6)));
      });
    },
  });

  return (
    <section id="sustainability" className="relative bg-fern-900 text-ivory" aria-labelledby="sus-title">
      <div data-track="sustainability-track" ref={section as React.RefObject<HTMLDivElement>} className="relative h-[280vh]">
        <div className="sticky top-0 h-[100svh] overflow-hidden">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_65%_50%,#24503A_0%,#14291F_60%,#0E1F17_100%)]" />
          <div ref={ferns} className="pointer-events-none absolute inset-0" aria-hidden="true">
            <Fern className="absolute -left-10 bottom-[-6vh] h-[60vh] w-[60vh] text-fern-300/25" rotate={12} />
            <Fern className="absolute right-[-8vh] top-[-4vh] h-[48vh] w-[48vh] text-fern-300/20" rotate={200} opts={{ curl: 0.6 }} />
            <Fern className="absolute bottom-[8vh] right-[22vw] h-[26vh] w-[26vh] text-kraft-300/15" rotate={-30} opts={{ pinnae: 12 }} />
          </div>
          <div className="absolute inset-x-0 bottom-[44%] top-14 md:inset-y-0 md:bottom-0 md:left-[38%] md:top-0">
            <SceneCanvas fallback="sustainability.webp" fallbackAlt="Paper fibres forming kraft paper, corrugated board, a box and a recycling loop" camera={{ position: [0, 2.2, 6.4], fov: 38 }} alwaysRender shadows={false}>
              <FibreScene progress={progress} />
            </SceneCanvas>
          </div>
          <div className="relative z-10 mx-auto flex h-full max-w-[1440px] flex-col justify-end px-5 pb-[max(1.5rem,4svh)] md:justify-center md:px-10 md:pb-0 lphone:pt-14">
            <div className="max-w-[30rem] rounded-sm max-md:bg-fern-950/70 max-md:p-5 max-md:backdrop-blur-sm">
              <p className="label text-fern-300">Sustainability</p>
              <h2 id="sus-title" className="mt-4 font-display text-[clamp(2rem,4.6vw,4.2rem)] short:text-[1.7rem] md:mt-5 lphone:mt-2 lphone:text-[1.8rem] font-[360] leading-[1.02] tracking-[-0.02em]">
                Rooted in Paper.
                <br />
                <em className="italic text-kraft-300">Designed for Tomorrow.</em>
              </h2>
              <p className="mt-6 text-ivory/75 max-md:hidden lphone:hidden">
                Corrugated packaging begins and ends as fibre. Made from paper and recyclable after use, it can return to the paper stream to become board again.
              </p>
              <ol className="mt-5 space-y-0 short:mt-3 md:mt-8 lphone:mt-3 border-l border-ivory/15">
                {STEPS.map((s, i) => (
                  <li key={s.name} ref={(el) => (steps.current[i] = el)} className="sus-step pl-5">
                    <span className="font-mono text-[0.7rem] text-ivory/60">{String(i + 1).padStart(2, '0')}</span>
                    <span className="ml-3 font-display text-lg">{s.name}</span>
                    <span className="sus-step-text block text-sm text-ivory/65">{s.text}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
