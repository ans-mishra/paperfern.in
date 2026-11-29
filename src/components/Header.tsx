import { useEffect, useState } from 'react';
import { Logo } from './Logo';
import { nav } from '../config/site';
import { scrollToId, gsap } from '../lib/scroll';

/** Sections with a dark background: the header switches to ivory-on-dark over them. */
const DARK = ['manufacturing', 'sustainability', 'site-footer'];

export function Header() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [dark, setDark] = useState(false);
  const [current, setCurrent] = useState<string | null>(null);

  useEffect(() => {
    let raf = 0;
    const measure = () => {
      raf = 0;
      setScrolled(scrollY > 40);
      // Section under the header bar decides the colour scheme.
      const probe = 40;
      setDark(
        DARK.some((id) => {
          const r = document.getElementById(id)?.getBoundingClientRect();
          return !!r && r.top <= probe && r.bottom > probe;
        }),
      );
      // Section crossing the middle of the viewport is the "current" nav item.
      const mid = innerHeight * 0.45;
      const hit = nav.find((n) => {
        const r = document.getElementById(n.id)?.getBoundingClientRect();
        return !!r && r.top <= mid && r.bottom > mid;
      });
      setCurrent(hit?.id ?? null);
    };
    const on = () => {
      if (!raf) raf = requestAnimationFrame(measure);
    };
    // Lenis-driven scrolls don't always emit native scroll events, so also poll
    // scroll position on the GSAP ticker (cheap: only measures when it changed).
    let lastY = -1;
    const tick = () => {
      if (scrollY !== lastY) {
        lastY = scrollY;
        on();
      }
    };
    measure();
    gsap.ticker.add(tick);
    addEventListener('resize', on);
    return () => {
      gsap.ticker.remove(tick);
      removeEventListener('resize', on);
      cancelAnimationFrame(raf);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [open]);

  const go = (id: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    setOpen(false);
    scrollToId(id);
  };

  const onDark = dark && !open;
  const bar = open
    ? 'bg-ivory shadow-[0_1px_0_rgba(29,30,28,0.08)]'
    : !scrolled
      ? 'bg-transparent'
      : onDark
        ? 'bg-charcoal/55 shadow-[0_1px_0_rgba(246,241,231,0.08)] backdrop-blur-md'
        : 'bg-ivory/85 shadow-[0_1px_0_rgba(29,30,28,0.08)] backdrop-blur-md';

  return (
    <header className={`fixed inset-x-0 top-0 z-50 pt-[env(safe-area-inset-top)] transition-[background,box-shadow] duration-500 ${bar}`}>
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-5 md:h-20 md:px-10">
        <a href="#top" onClick={go('top')} className={`transition-colors duration-500 ${onDark ? 'text-ivory' : 'text-fern-800'}`} aria-label="PaperFern home">
          <Logo />
        </a>
        <nav aria-label="Primary" className="hidden items-center gap-8 lg:flex">
          {nav.map((n) => {
            const isCur = current === n.id;
            return (
              <a
                key={n.id}
                href={`#${n.id}`}
                onClick={go(n.id)}
                aria-current={isCur ? 'location' : undefined}
                className={`relative py-1 text-[0.92rem] transition-colors duration-300 after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:origin-left after:transition-transform after:duration-500 ${
                  onDark ? 'text-ivory/75 after:bg-kraft-300 hover:text-ivory' : 'text-charcoal-700 after:bg-fern-700 hover:text-fern-700'
                } ${isCur ? `after:scale-x-100 ${onDark ? '!text-ivory' : '!text-fern-800'}` : 'after:scale-x-0'}`}
              >
                {n.label}
              </a>
            );
          })}
          <a href="#contact" onClick={go('contact')} className={`${onDark ? 'btn-kraft' : 'btn-primary'} !min-h-[42px] !py-2 !text-[0.9rem]`}>
            Request a Quote
          </a>
        </nav>
        <button
          className={`flex h-11 w-11 items-center justify-center rounded-full transition-colors lg:hidden ${onDark ? 'text-ivory' : 'text-charcoal'}`}
          aria-expanded={open}
          aria-controls="mobile-nav"
          aria-label={open ? 'Close menu' : 'Open menu'}
          onClick={() => setOpen((o) => !o)}
        >
          <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true" stroke="currentColor" strokeWidth="1.6" fill="none">
            {open ? <path d="M5 5l12 12M17 5L5 17" /> : <path d="M3 7h16M3 15h16" />}
          </svg>
        </button>
      </div>
      {open && (
        <nav id="mobile-nav" aria-label="Mobile" className="max-h-[calc(100svh-4rem)] overflow-y-auto border-t border-charcoal/10 bg-ivory px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-2 lg:hidden">
          {nav.map((n) => (
            <a
              key={n.id}
              href={`#${n.id}`}
              onClick={go(n.id)}
              aria-current={current === n.id ? 'location' : undefined}
              className={`flex items-center justify-between border-b border-charcoal/10 py-4 font-display text-2xl ${current === n.id ? 'text-fern-700' : 'text-charcoal'}`}
            >
              {n.label}
              {current === n.id && <span className="h-1.5 w-1.5 rounded-full bg-fern-700" aria-hidden="true" />}
            </a>
          ))}
          <a href="#contact" onClick={go('contact')} className="btn-primary mt-6 w-full justify-center">
            Request a Quote
          </a>
        </nav>
      )}
    </header>
  );
}
