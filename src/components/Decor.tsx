import { useMemo } from 'react';
import { leafPaths } from '../lib/leaf';

/** Decorative logo leaf (stalk, midrib, veins). Paths carry `fern-stroke` so sections can draw them in on scroll. */
export function Leaf({ className = '', rotate = 0, veins = 5 }: { className?: string; rotate?: number; veins?: number }) {
  const p = useMemo(() => leafPaths(300, veins), [veins]);
  return (
    <svg viewBox="0 0 300 300" className={className} aria-hidden="true" style={{ transform: `rotate(${rotate}deg)` }}>
      <path d={p.outline} fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" className="fern-stroke" />
      <path d={p.rib} fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" className="fern-stroke" />
      <path d={p.veins} fill="none" stroke="currentColor" strokeWidth="0.9" strokeLinecap="round" className="fern-stroke" />
    </svg>
  );
}

/** Seamless corrugated-wave rule used as a divider. */
export function FluteRule({ className = '', waves = 40 }: { className?: string; waves?: number }) {
  const d = useMemo(() => {
    let s = 'M0,10';
    for (let i = 0; i < waves; i++) s += ` q5,-9 10,0 q5,9 10,0`;
    return s;
  }, [waves]);
  return (
    <svg viewBox={`0 0 ${waves * 20} 20`} preserveAspectRatio="none" className={className} aria-hidden="true">
      <path d="M0,1 H9999 M0,19 H9999" stroke="currentColor" strokeWidth="1" vectorEffect="non-scaling-stroke" />
      <path d={d} fill="none" stroke="currentColor" strokeWidth="1" vectorEffect="non-scaling-stroke" className="flute-path" />
    </svg>
  );
}
