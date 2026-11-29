import { useRef } from 'react';
import { SceneCanvas } from '../components/SceneCanvas';
import { FactoryScene, STAGE_COUNT } from '../three/Factory';
import { STAGES } from '../config/journey';
import { useScrollProgress } from '../hooks/useScrollProgress';
import { scrollToId, scrollToY } from '../lib/scroll';
import { range } from '../three/geometry';

/**
 * The manufacturing journey: one pinned WebGL scene of a complete production
 * line. Scroll progress drives the camera path, every machine and every
 * material transformation, so the whole sequence plays backwards on scroll-up.
 */
export function Journey() {
  const section = useRef<HTMLElement>(null);
  const panels = useRef<(HTMLDivElement | null)[]>([]);
  const ticks = useRef<(HTMLLIElement | null)[]>([]);
  const bar = useRef<HTMLDivElement>(null);
  const counter = useRef<HTMLSpanElement>(null);
  const intro = useRef<HTMLDivElement>(null);

  const progress = useScrollProgress(section, {
    onUpdate: (p) => {
      const f = p * STAGE_COUNT;
      const active = Math.min(STAGE_COUNT - 1, Math.floor(f));
      panels.current.forEach((el, i) => {
        if (!el) return;
        const lp = f - i;
        // fade in over the first 12% of a stage, out over the last 12%
        const o = i === 0 ? Math.min(range(lp, 0.3, 0.45), 1 - range(lp, 0.88, 1)) : i === STAGE_COUNT - 1 ? range(lp, 0, 0.12) : Math.min(range(lp, 0, 0.12), 1 - range(lp, 0.88, 1));
        el.style.opacity = String(o);
        el.style.transform = `translate3d(0, ${(1 - o) * (lp < 0.5 ? 28 : -28)}px, 0)`;
        el.style.visibility = o < 0.01 ? 'hidden' : 'visible';
        el.setAttribute('aria-hidden', String(o < 0.5));
      });
      if (intro.current) {
        const io = 1 - range(f, 0.1, 0.28);
        intro.current.style.opacity = String(io);
        intro.current.style.transform = `translate3d(0, ${(1 - io) * -28}px, 0)`;
        intro.current.style.visibility = io < 0.01 ? 'hidden' : 'visible';
      }
      ticks.current.forEach((el, i) => el?.classList.toggle('is-active', i === active));
      if (bar.current) bar.current.style.transform = `scaleY(${p})`;
      if (counter.current) counter.current.textContent = String(active + 1).padStart(2, '0');
    },
  });

  return (
    <section id="manufacturing" className="relative bg-charcoal text-ivory" aria-labelledby="journey-title">
      <div data-track="manufacturing-track" ref={section as React.RefObject<HTMLDivElement>} className="relative" style={{ height: `${STAGE_COUNT * 95 + 100}vh` }}>
        <div className="sticky top-0 h-[100svh] overflow-hidden">
          <SceneCanvas
            fallback="journey.webp"
            fallbackAlt="A corrugated box production line from paper reels to palletised boxes"
            camera={{ position: [-5.6, 2.3, 6.2], fov: 38, far: 120 }}
            alwaysRender
            clipping
          >
            <FactoryScene progress={progress} />
          </SceneCanvas>
          <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgba(26,27,25,0.82)_0%,rgba(26,27,25,0.35)_38%,rgba(26,27,25,0)_60%)] max-md:bg-[linear-gradient(0deg,rgba(26,27,25,0.92)_0%,rgba(26,27,25,0.5)_40%,rgba(26,27,25,0)_62%)]" />

          {/* Intro, overlaid on the opening shot so the journey starts in the scene */}
          <div className="absolute inset-0 mx-auto max-w-[1440px] px-5 md:px-10">
            <div ref={intro} className="absolute bottom-[7vh] left-5 right-5 max-w-[34rem] md:bottom-auto md:left-10 md:top-1/2 md:-translate-y-1/2">
              <p className="label text-kraft-300">The manufacturing journey</p>
              <h2 id="journey-title" className="mt-5 font-display text-[clamp(2.3rem,5vw,4.6rem)] short:mt-3 short:text-[2rem] lphone:mt-2 lphone:text-[2rem] font-[360] leading-[1.02] tracking-[-0.02em]">
                From kraft reel to <em className="italic text-kraft-300">loaded pallet.</em>
              </h2>
              <p className="mt-5 max-w-[28rem] text-ivory/80 lphone:hidden">
                Eight stages, one continuous line. Keep scrolling — every machine moves with you, and runs in reverse when you scroll back.
              </p>
              <span className="label mt-8 inline-flex items-center gap-3 text-ivory/65 short:mt-4 lphone:mt-4" aria-hidden="true">
                <span className="block h-px w-10 animate-[scrollcue-x_2.4s_ease-in-out_infinite] bg-kraft-300" />
                Scroll to start the line
              </span>
            </div>
          </div>

          {/* Stage copy */}
          <div className="absolute inset-0 mx-auto max-w-[1440px] px-5 md:px-10">
            {STAGES.map((s, i) => (
              <div
                key={s.id}
                ref={(el) => (panels.current[i] = el)}
                className="absolute bottom-[7vh] left-5 right-5 max-w-[27rem] md:bottom-auto md:left-10 md:top-1/2 md:-translate-y-1/2"
                style={{ opacity: 0, visibility: 'hidden' }}
              >
                <p className="label flex items-center gap-3 text-kraft-300">
                  <span className="font-mono text-ivory/65">{String(i + 1).padStart(2, '0')}</span>
                  <span className="h-px w-8 bg-kraft-300/50" />
                  {s.kicker}
                </p>
                <h3 className="mt-4 font-display text-[clamp(1.9rem,3.4vw,3.1rem)] short:mt-2 short:text-[1.6rem] lphone:mt-2 lphone:text-[1.6rem] font-[360] leading-[1.05] tracking-[-0.015em]">{s.title}</h3>
                <p className="mt-4 text-[0.98rem] leading-relaxed text-ivory/75 short:mt-2 short:text-[0.9rem] md:text-[1.04rem] lphone:mt-2 lphone:text-[0.88rem]">{s.body}</p>
                <ul className="mt-6 hidden gap-2 md:grid lphone:!hidden">
                  {s.notes.map((n) => (
                    <li key={n} className="flex items-center gap-3 font-mono text-[0.78rem] uppercase tracking-[0.08em] text-ivory/60">
                      <span className="h-1.5 w-1.5 rounded-full bg-fern-300" />
                      {n}
                    </li>
                  ))}
                </ul>
                {i === STAGE_COUNT - 1 && (
                  <div className="mt-7 flex flex-wrap gap-3">
                    <a href="#contact" className="btn-kraft" onClick={(e) => (e.preventDefault(), scrollToId('contact'))}>
                      Request a Quote
                    </a>
                    <a href="#products" className="btn-ghost-dark max-md:hidden" onClick={(e) => (e.preventDefault(), scrollToId('products'))}>
                      See products
                    </a>
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="pointer-events-none absolute inset-y-0 right-0 hidden w-[28rem] bg-[linear-gradient(270deg,rgba(26,27,25,0.7)_0%,rgba(26,27,25,0.35)_45%,rgba(26,27,25,0)_100%)] md:block" />
          {/* Stage rail */}
          <nav aria-label="Manufacturing stages" className="absolute right-5 top-1/2 hidden -translate-y-1/2 md:right-10 md:block lphone:!hidden">
            <div className="relative rounded-sm bg-charcoal/45 py-4 pl-10 pr-5 backdrop-blur-md">
              <div className="absolute bottom-4 left-4 top-4 w-px bg-ivory/15" />
              <div ref={bar} className="absolute bottom-4 left-4 top-4 w-px origin-top scale-y-0 bg-kraft-300" />
              <ol className="space-y-4">
                {STAGES.map((s, i) => (
                  <li key={s.id} ref={(el) => (ticks.current[i] = el)} className="stage-tick">
                    <a
                      href={`#manufacturing`}
                      onClick={(e) => {
                        e.preventDefault();
                        const el = section.current;
                        if (!el) return;
                        const top = el.getBoundingClientRect().top + scrollY;
                        const span = el.offsetHeight - innerHeight;
                        scrollToY(top + span * ((i + 0.5) / STAGE_COUNT));
                      }}
                      className="pointer-events-auto font-mono text-[0.72rem] uppercase tracking-[0.12em] text-ivory/65 transition-colors hover:text-ivory"
                    >
                      {s.kicker}
                    </a>
                  </li>
                ))}
              </ol>
            </div>
          </nav>
          <div className="absolute left-5 top-[calc(5rem+env(safe-area-inset-top))] rounded-full bg-charcoal/60 px-3 py-1 font-mono text-xs text-ivory/80 backdrop-blur-sm md:hidden" aria-hidden="true">
            <span ref={counter}>01</span> / {String(STAGE_COUNT).padStart(2, '0')}
          </div>
          <a
            href="#products"
            onClick={(e) => (e.preventDefault(), scrollToId('products'))}
            className="absolute right-5 top-[calc(5rem+env(safe-area-inset-top))] inline-flex min-h-[32px] items-center gap-2 rounded-full bg-charcoal/60 px-3 font-mono text-[0.7rem] uppercase tracking-[0.12em] text-ivory/80 backdrop-blur-sm transition-colors hover:text-ivory md:bottom-8 md:right-10 md:top-auto md:min-h-[44px] md:px-4"
          >
            Skip to products
            <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M5 1v8M1.5 5.5 5 9l3.5-3.5" /></svg>
          </a>
        </div>
      </div>
    </section>
  );
}
