import { useMemo } from 'react';
import { fernPath, type FernOptions } from '../lib/fern';

/** Decorative fern frond (inline SVG). Optionally draws itself via stroke-dash on scroll (class `fern-draw`). */
export function Fern({ className = '', opts, rotate = 0, filled = false }: { className?: string; opts?: FernOptions; rotate?: number; filled?: boolean }) {
  const p = useMemo(() => fernPath({ length: 260, curl: 0.45, pinnae: 18, width: 70, ...opts }, 150, 290), [opts]);
  return (
    <svg viewBox="0 0 300 300" className={className} aria-hidden="true" style={{ transform: `rotate(${rotate}deg)` }}>
      <path d={p.stem} fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" className="fern-stroke" />
      <path d={p.leaves} fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="0.9" className="fern-stroke" />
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
