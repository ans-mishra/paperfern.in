import { useEffect, useRef } from 'react';
import { gsap, ScrollTrigger } from '../lib/scroll';
import { FluteRule } from '../components/Ferns';
import { site } from '../config/site';
import { quality } from '../lib/quality';

const POINTS = [
  { title: 'Manufacturing precision', body: 'Blanks cut, scored and slotted to the dimensions your product needs, so boxes fold square and close cleanly.' },
  { title: 'Quality-focused production', body: 'Board built and checked layer by layer — liner, flute and bond — before it is converted.' },
  { title: 'Customised packaging', body: 'Size, ply, flute, print and structure specified around your product, load and route.' },
  { title: 'Competitive pricing', body: 'Packaging designed to use the right board for the job — protective without over-specifying.' },
  { title: 'Reliable service', body: 'Clear communication from enquiry to dispatch, with supply planned around your production.' },
  { title: 'Recyclable materials', body: 'Paper-based board that can return to the recycling stream after use.' },
];

export function Why() {
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = root.current;
    if (!el || quality().reducedMotion) return;
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>('[data-why]').forEach((row) => {
        gsap.fromTo(
          row.querySelectorAll('[data-why-in]'),
          { opacity: 0, y: 26 },
          { opacity: 1, y: 0, stagger: 0.08, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: row, start: 'top 82%' } },
        );
        const path = row.querySelector<SVGPathElement>('.flute-path');
        if (path) {
          const len = path.getTotalLength();
          gsap.fromTo(path, { strokeDasharray: len, strokeDashoffset: len }, { strokeDashoffset: 0, ease: 'none', scrollTrigger: { trigger: row, start: 'top 90%', end: 'top 45%', scrub: true } });
        }
      });
    }, el);
    ScrollTrigger.refresh();
    return () => ctx.revert();
  }, []);

  return (
    <section ref={root} id="why" className="relative bg-ivory py-28 md:py-40" aria-labelledby="why-title">
      <div className="mx-auto grid max-w-[1440px] gap-14 px-5 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:px-10">
        <div className="md:sticky md:top-32 md:self-start">
          <p className="label text-kraft-700">Why PaperFern</p>
          <h2 id="why-title" className="mt-5 font-display text-[clamp(2.2rem,4.4vw,4rem)] font-[360] leading-[1.03] tracking-[-0.02em] text-charcoal">
            Packaging is a promise <em className="italic text-fern-700">kept in transit.</em>
          </h2>
          <p className="mt-6 max-w-[26rem] text-charcoal-700">Six commitments shape how we design and manufacture every order.</p>
          {site.verifiedFacts.length > 0 && (
            <dl className="mt-10 grid grid-cols-2 gap-6">
              {site.verifiedFacts.map((f) => (
                <div key={f.label}>
                  <dt className="text-sm text-charcoal-500">{f.label}</dt>
                  <dd className="font-display text-3xl text-fern-800">{f.value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
        <ol className="relative">
          {POINTS.map((p, i) => (
            <li key={p.title} data-why className="grid grid-cols-[3.5rem_1fr] gap-x-6 pb-10 pt-2 md:grid-cols-[5rem_1fr] md:pb-14">
              <FluteRule className="col-span-2 mb-8 h-4 w-full text-kraft-600/70" waves={36} />
              <span data-why-in className="font-display text-4xl font-[360] text-kraft-700 md:text-5xl">
                {String(i + 1).padStart(2, '0')}
              </span>
              <div>
                <h3 data-why-in className="font-display text-2xl font-normal text-charcoal md:text-[2rem]">
                  {p.title}
                </h3>
                <p data-why-in className="mt-3 max-w-[34rem] leading-relaxed text-charcoal-700">
                  {p.body}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
