import { gsap } from './scroll';
import { fontsReady } from './fonts';
import { quality } from './quality';

/**
 * Loads 3D scenes just ahead of the visitor instead of on arrival.
 *
 * Every SceneCanvas registers here. The queue mounts the scene in view first,
 * then warms up the next LOOKAHEAD scenes below it — one at a time, in idle
 * time, and only while the page isn't actively scrolling — so each scene has
 * built its textures, compiled shaders and drawn a frame before it is reached.
 * Scenes further down wait until the visitor gets closer.
 */

interface Entry {
  el: Element;
  mount: () => void;
  mounted: boolean;
  ready: boolean;
}

const entries: Entry[] = [];
let busy: Entry | null = null;
let busyTimer = 0;
let fontsOk = false;
let pending = 0;
let lastMove = 0;
let lastY = -1;

const LOOKAHEAD = () => (quality().tier === 'low' ? 1 : 2);

/** Dev-only timings, read by preview/perf scripts: name → { mount, ready } ms. */
const timings: Record<string, { mount?: number; ready?: number }> = {};
if (import.meta.env.DEV) (window as unknown as { __scenes: typeof timings }).__scenes = timings;

function order() {
  entries.sort((a, b) => (a.el.compareDocumentPosition(b.el) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
}

function inView(el: Element) {
  const r = el.getBoundingClientRect();
  return r.bottom > 0 && r.top < innerHeight;
}

/** Index of the deepest scene whose top has entered the viewport. */
function current() {
  let idx = 0;
  entries.forEach((e, i) => {
    if (e.el.getBoundingClientRect().top < innerHeight) idx = i;
  });
  return idx;
}

function scrolling() {
  return performance.now() - lastMove < 180;
}

function idle(cb: () => void) {
  if ('requestIdleCallback' in window) requestIdleCallback(cb, { timeout: 1500 });
  else setTimeout(cb, 120);
}

function start(e: Entry, key: string) {
  busy = e;
  e.mounted = true;
  timings[key] = { mount: performance.now() };
  e.mount();
  // Never let one slow scene block the queue.
  busyTimer = window.setTimeout(() => {
    if (busy === e) {
      busy = null;
      pump();
    }
  }, 5000);
}

function pump() {
  if (!fontsOk || !entries.length) return;
  // Scenes on screen never wait behind a warm-up (e.g. after a nav-link jump).
  for (const e of entries) {
    if (!e.mounted && inView(e.el)) {
      const key = (e.el as HTMLElement).dataset.scene ?? '';
      if (busy) {
        e.mounted = true;
        timings[key] = { mount: performance.now() };
        e.mount();
      } else start(e, key);
    }
  }
  if (busy) return;
  const cur = current();
  const limit = Math.min(entries.length - 1, cur + LOOKAHEAD());
  // Anything on screen first, then nearest-below, then anything above we skipped past.
  const candidates = entries
    .map((e, i) => ({ e, i }))
    .filter(({ e, i }) => !e.mounted && i <= limit)
    .sort((a, b) => Number(inView(b.e.el)) - Number(inView(a.e.el)) || Math.abs(a.i - cur) - Math.abs(b.i - cur));
  const next = candidates[0];
  if (!next) return;
  const key = (next.e.el as HTMLElement).dataset.scene ?? String(next.i);
  if (inView(next.e.el)) {
    start(next.e, key); // visible: no waiting
    return;
  }
  if (pending) return;
  pending = 1;
  const attempt = () => {
    pending = 0;
    if (busy || next.e.mounted) return pump();
    if (!inView(next.e.el) && scrolling()) {
      pending = 1;
      setTimeout(() => idle(attempt), 200); // wait for the scroll to settle
      return;
    }
    start(next.e, key);
  };
  idle(attempt);
}

/** Track scroll movement on the GSAP ticker (works with Lenis and native scroll). */
gsap.ticker.add(() => {
  if (scrollY !== lastY) {
    lastY = scrollY;
    lastMove = performance.now();
    pump();
  }
});

fontsReady.then(() => {
  fontsOk = true;
  pump();
});

export function registerScene(el: Element, mount: () => void) {
  const e: Entry = { el, mount, mounted: false, ready: false };
  entries.push(e);
  order();
  queueMicrotask(pump);
  return {
    /** Call once the scene has drawn its first frame. */
    ready() {
      e.ready = true;
      const key = (el as HTMLElement).dataset.scene;
      if (key && timings[key]) timings[key].ready = performance.now();
      if (busy === e) {
        busy = null;
        clearTimeout(busyTimer);
      }
      pump();
    },
    unregister() {
      const i = entries.indexOf(e);
      if (i >= 0) entries.splice(i, 1);
      if (busy === e) busy = null;
    },
  };
}
