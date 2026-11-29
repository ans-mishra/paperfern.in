import { useEffect, useState, type RefObject } from 'react';

/**
 * `near` flips true once the element comes within `margin` of the viewport
 * (lazy mount). `active` is true only while it is within `activeMargin`
 * (render loop runs), so off-screen scenes stop drawing.
 */
export function useInView(ref: RefObject<Element>, margin = '60%', activeMargin = '15%') {
  const [state, set] = useState({ near: false, active: false });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ioNear = new IntersectionObserver(([e]) => e.isIntersecting && set((s) => (s.near ? s : { ...s, near: true })), { rootMargin: margin });
    const ioActive = new IntersectionObserver(([e]) => set((s) => (s.active === e.isIntersecting ? s : { ...s, active: e.isIntersecting })), { rootMargin: activeMargin });
    ioNear.observe(el);
    ioActive.observe(el);
    return () => {
      ioNear.disconnect();
      ioActive.disconnect();
    };
  }, [ref, margin, activeMargin]);
  return state;
}
