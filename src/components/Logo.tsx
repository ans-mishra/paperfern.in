import { LEAF } from '../lib/brand';

/** Paperfern logo: leaf-P + "aperfern" lettering, drawn in currentColor. */
export function Logo({ className = '' }: { className?: string }) {
  const t = LEAF.wordTransform;
  return (
    <span className={`inline-flex items-center ${className}`}>
      <svg viewBox={`0 0 ${LEAF.width} ${LEAF.height}`} className="h-9 w-auto md:h-10" role="img" aria-label="Paperfern">
        <path d={LEAF.mark} fill="currentColor" fillRule="evenodd" />
        <path d={LEAF.word} fill="currentColor" transform={`translate(${t.x} ${t.y}) scale(${t.k})`} />
      </svg>
    </span>
  );
}
