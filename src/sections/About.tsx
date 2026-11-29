import { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { ContactShadows } from '@react-three/drei';
import * as THREE from 'three';
import { SceneCanvas } from '../components/SceneCanvas';
import { StudioLights } from '../components/Lights';
import { Board } from '../three/Board';
import { useScrollProgress, damp } from '../hooks/useScrollProgress';
import { range, ease, lerp } from '../three/geometry';
import { quality } from '../lib/quality';

type P = { current: { target: number; value: number } };

function AboutScene({ progress }: { progress: P }) {
  const g = useRef<THREE.Group>(null);
  const explode = useRef(0);
  const rm = quality().reducedMotion;
  const { size } = useThree();
  const portrait = size.width / size.height < 1.05;
  useFrame((state, dt) => {
    const pr = progress.current;
    pr.value = damp(pr.value, pr.target, rm ? 20 : 5, dt);
    const p = pr.value;
    explode.current = ease(range(p, 0.12, 0.6));
    if (g.current) {
      g.current.rotation.y = lerp(-0.2, -0.85, p) + (rm ? 0 : Math.sin(state.clock.elapsedTime * 0.3) * 0.04);
      g.current.rotation.x = lerp(0.05, 0.32, ease(range(p, 0, 0.5)));
      // Narrow canvases: shift left and shrink so the layer labels stay on screen.
      const narrow = size.width < 360;
      g.current.position.x = portrait ? (narrow ? -0.9 : -0.75) : 0;
      g.current.scale.setScalar(portrait ? (narrow ? 0.66 : 0.78) : 1);
    }
  });
  return (
    <>
      <StudioLights keyPos={[3, 6, 4]} shadowSize={4} />
      <group ref={g} position={[0, 0.1, 0]}>
        <Board
          width={2.6}
          depth={1.7}
          ply={5}
          flutes={['B', 'C']}
          explode={explode}
          gap={0.42}
          labelOffset={[1.65, 0, 0.85]}
          labels={['Inner liner', 'Fluting medium · B', 'Middle liner', 'Fluting medium · C', 'Outer liner']}
        />
      </group>
      <ContactShadows position={[0, -1.3, 0]} opacity={0.35} scale={10} blur={2.8} far={3} color="#3A2A1A" frames={Infinity} />
    </>
  );
}

export function About() {
  const section = useRef<HTMLElement>(null);
  const lines = useRef<HTMLDivElement>(null);
  const progress = useScrollProgress(section, {
    onUpdate: (p) => {
      lines.current?.querySelectorAll<HTMLElement>('[data-reveal]').forEach((el, i) => {
        const o = range(p, 0.05 + i * 0.08, 0.2 + i * 0.08);
        el.style.opacity = String(o);
        el.style.transform = `translate3d(0, ${(1 - o) * 24}px, 0)`;
      });
    },
  });

  return (
    <section id="about" ref={section} className="relative h-[200vh] bg-ivory" aria-labelledby="about-title">
      <div className="sticky top-0 grid h-[100svh] grid-rows-[auto_1fr] overflow-hidden md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:grid-rows-1">
        <div ref={lines} className="relative z-10 flex flex-col justify-center px-5 pt-24 md:px-10 md:pl-[max(2.5rem,calc((100vw-1440px)/2+2.5rem))] md:pt-0">
          <p data-reveal className="label text-kraft-700">About PaperFern</p>
          <h2 id="about-title" data-reveal className="mt-5 font-display text-[clamp(2rem,4vw,3.6rem)] font-[360] leading-[1.04] tracking-[-0.015em] text-charcoal">
            Strength is a structure,
            <br />
            not a thickness.
          </h2>
          <p data-reveal className="mt-6 max-w-[30rem] text-[1.02rem] leading-relaxed text-charcoal-700">
            PaperFern is a modern corrugated packaging manufacturer. We bond kraft liners to fluted mediums to build board that is light, rigid and
            cushioning — then convert it into boxes made precisely to your product, your load and your brand.
          </p>
          <dl data-reveal className="mt-10 hidden max-w-[30rem] grid-cols-2 gap-x-8 sm:grid gap-y-5 border-t border-charcoal/10 pt-6 text-sm">
            {[
              ['Precision', 'Cut, scored and slotted to specification'],
              ['Quality', 'Board built layer by layer'],
              ['Customisation', 'Sizes, ply, flute and print'],
              ['Reliability', 'Packaging for industrial supply'],
            ].map(([t, d]) => (
              <div key={t}>
                <dt className="font-medium text-fern-800">{t}</dt>
                <dd className="mt-1 text-charcoal-500">{d}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="relative min-h-0">
          <SceneCanvas fallback="about.webp" fallbackAlt="Exploded view of five-ply corrugated board showing liners and fluted mediums" camera={{ position: [0, 1.4, 6.6], fov: 34 }} alwaysRender>
            <AboutScene progress={progress} />
          </SceneCanvas>
        </div>
      </div>
    </section>
  );
}
