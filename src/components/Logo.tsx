import { useMemo } from 'react';
import { fernPath } from '../lib/fern';

export function FernMark({ className = '', title }: { className?: string; title?: string }) {
  const p = useMemo(() => fernPath({ length: 62, curl: 0.5, pinnae: 10, width: 18 }, 46, 80), []);
  return (
    <svg viewBox="0 0 100 100" className={className} role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <circle cx="50" cy="50" r="38" fill="none" stroke="currentColor" strokeWidth="3" />
      <path d={p.stem} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      <path d={p.leaves} fill="currentColor" />
    </svg>
  );
}

export function Logo({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <FernMark className="h-8 w-8" />
      <span className="wordmark font-display text-[1.35rem] font-semibold tracking-tight">PaperFern</span>
    </span>
  );
}
