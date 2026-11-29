import { useEffect, useRef, type RefObject } from 'react';
import { ScrollTrigger } from '../lib/scroll';

/**
 * Scroll progress (0..1) of a tall section as a ref — no React re-renders.
 * `target` is raw progress, `value` is damped toward it each frame by consumers
 * via `damp()`. Everything driven from it reverses when scrolling up.
 */
export function useScrollProgress(ref: RefObject<HTMLElement>, opts: { start?: string; end?: string; onUpdate?: (p: number) => void } = {}) {
  const progress = useRef({ target: 0, value: 0 });
  const cb = useRef(opts.onUpdate);
  cb.current = opts.onUpdate;
  useEffect(() => {
    if (!ref.current) return;
    const st = ScrollTrigger.create({
      trigger: ref.current,
      start: opts.start ?? 'top top',
      end: opts.end ?? 'bottom bottom',
      onUpdate: (self) => {
        progress.current.target = self.progress;
        cb.current?.(self.progress);
      },
      onRefresh: (self) => {
        progress.current.target = self.progress;
        cb.current?.(self.progress);
      },
    });
    return () => st.kill();
  }, [ref, opts.start, opts.end]);
  return progress;
}

const CAPTURE = typeof location !== 'undefined' && new URLSearchParams(location.search).has('capture');

/** Frame-rate independent exponential damping. `?capture` disables it for preview renders. */
export function damp(current: number, target: number, lambda: number, dt: number) {
  if (CAPTURE) return target;
  return current + (target - current) * (1 - Math.exp(-lambda * dt));
}
