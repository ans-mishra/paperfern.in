import { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { ContactShadows } from '@react-three/drei';
import * as THREE from 'three';
import { SceneCanvas } from '../components/SceneCanvas';
import { StudioLights } from '../components/Lights';
import { FoldableBox } from '../three/FoldableBox';
import { useScrollProgress, damp } from '../hooks/useScrollProgress';
import { range, ease, lerp } from '../three/geometry';
import { quality } from '../lib/quality';
import { scrollToId } from '../lib/scroll';
import { Fern } from '../components/Ferns';

type P = { current: { target: number; value: number } };

function HeroScene({ progress }: { progress: P }) {
  const group = useRef<THREE.Group>(null);
  const fold = useRef(1);
  const mouse = useRef({ x: 0, y: 0 });
  const { camera, pointer, size } = useThree();
  const rm = quality().reducedMotion;
  const portrait = size.width < size.height;

  useFrame((state, dt) => {
    const pr = progress.current;
    pr.value = damp(pr.value, pr.target, rm ? 20 : 6, dt);
    const p = pr.value;
    mouse.current.x = damp(mouse.current.x, pointer.x, 3, dt);
    mouse.current.y = damp(mouse.current.y, pointer.y, 3, dt);

    // 0–0.12 hold closed · 0.12–0.72 unfold · 0.72–1 settle flat and push in
    const unfold = ease(range(p, 0.12, 0.72));
    fold.current = 1 - unfold;
    const lay = ease(range(p, 0.45, 0.85));
    const g = group.current;
    if (g) {
      // Slow turntable swing around a three-quarter view, so the printed brand panel stays readable.
      const idle = rm ? 0 : Math.sin(state.clock.elapsedTime * 0.22) * 0.38;
      const hold = 1 - ease(range(p, 0.02, 0.3));
      const spin = hold * (-0.5 + idle + mouse.current.x * 0.35);
      g.rotation.y = spin;
      g.rotation.x = lerp(mouse.current.y * -0.12, -Math.PI / 2, lay);
      const centreIn = ease(range(p, 0.04, 0.4));
      g.position.x = portrait ? 0 : lerp(1.7, 0, centreIn);
      g.position.y = lerp((rm ? 0 : Math.sin(state.clock.elapsedTime * 0.8) * 0.04) + (portrait ? 1.22 * (1 - centreIn) : 0), -0.4, lay);
      const s = lerp(portrait ? 0.46 : 1.22, portrait ? 0.42 : 0.66, unfold);
      g.scale.setScalar(s);
    }
    const push = ease(range(p, 0.72, 1));
    camera.position.set(lerp(0, 0.4, push), lerp(1.2, 7.5, lay) - push * 2.5, lerp(7.2, 2.4, lay) - push * 1.2);
    camera.lookAt(0, lerp(0.1, -0.4, lay), 0);
  });

  return (
    <>
      <StudioLights keyPos={[4, 7, 5]} shadowSize={5} />
      <group ref={group}>
        <FoldableBox fold={fold} print="brand" tape={false} />
      </group>
      <ContactShadows position={[0, -0.7, 0]} opacity={0.42} scale={14} blur={2.6} far={4} color="#3A2A1A" frames={Infinity} resolution={512} />
    </>
  );
}

export function Hero() {
  const section = useRef<HTMLElement>(null);
  const copy = useRef<HTMLDivElement>(null);
  const veil = useRef<HTMLDivElement>(null);
  const progress = useScrollProgress(section, {
    onUpdate: (p) => {
      if (copy.current) {
        const o = 1 - range(p, 0.02, 0.22);
        copy.current.style.opacity = String(o);
        copy.current.style.transform = `translate3d(0, ${-p * 120}px, 0)`;
        copy.current.style.visibility = o < 0.01 ? 'hidden' : 'visible';
      }
      if (veil.current) veil.current.style.opacity = String(range(p, 0.86, 1));
    },
  });

  return (
    <section id="top" ref={section} className="relative h-[240vh] bg-ivory" aria-labelledby="hero-title">
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_60%_45%,var(--hero-glow)_0%,rgb(var(--ivory))_45%,var(--hero-edge)_100%)]" />
        <Fern className="pointer-events-none absolute -right-16 top-10 h-[70vh] w-[70vh] text-fern-700/[0.08]" rotate={-18} />
        <SceneCanvas fallback="hero.webp" fallbackAlt="A PaperFern-branded corrugated box on a studio backdrop" camera={{ position: [0, 1.2, 7.2], fov: 32 }} alwaysRender>
          <HeroScene progress={progress} />
        </SceneCanvas>

        <div ref={copy} className="relative z-10 mx-auto flex h-full max-w-[1440px] flex-col justify-end px-5 pb-[max(2rem,6svh)] md:justify-center md:px-10 md:pb-0 lphone:pt-14">
          <div className="max-w-[34rem]">
            <h1 id="hero-title" className="font-display text-[clamp(2.4rem,6.2vw,5.6rem)] font-[340] short:text-[2.1rem] lphone:text-[2.3rem] leading-[0.98] tracking-[-0.02em] text-charcoal">
              {/* Eyebrow lives inside the h1 so the main heading carries the search terms. */}
              <span className="label mb-6 block leading-normal tracking-label text-kraft-700 short:mb-3 lphone:mb-3">Corrugated box manufacturer · Vapi, Gujarat</span>
              Engineered to Protect.
              <br />
              <em className="italic text-fern-700">Crafted from Paper.</em>
            </h1>
            <p className="mt-5 max-w-[28rem] text-[1rem] leading-relaxed short:hidden md:mt-6 md:text-[1.05rem] lphone:hidden text-charcoal-700 md:text-lg">
              PaperFern manufactures corrugated boxes, sheets and industrial packaging — built to your specification, printed to your brand, and made from recyclable paper.
            </p>
            <div className="mt-7 flex flex-wrap gap-3 short:mt-5 md:mt-9 lphone:mt-5">
              <a href="#manufacturing" className="btn-primary" onClick={(e) => (e.preventDefault(), scrollToId('manufacturing'))}>
                Explore Our Manufacturing
              </a>
              <a href="#contact" className="btn-ghost" onClick={(e) => (e.preventDefault(), scrollToId('contact'))}>
                Request a Quote
              </a>
            </div>
          </div>
        </div>
        <div className="pointer-events-none absolute bottom-8 left-1/2 z-10 hidden -translate-x-1/2 text-center md:block lphone:!hidden" aria-hidden="true">
          <span className="label text-charcoal-500">Scroll to unfold</span>
          <span className="mx-auto mt-3 block h-10 w-px animate-[scrollcue_2.4s_ease-in-out_infinite] bg-charcoal/40" />
        </div>
        <div ref={veil} className="pointer-events-none absolute inset-0 z-20 bg-ivory opacity-0" />
      </div>
    </section>
  );
}
