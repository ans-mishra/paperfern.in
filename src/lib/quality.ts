import { setTextureScale } from '../three/textures';

export type Tier = 'high' | 'medium' | 'low' | 'none';

export interface Quality {
  tier: Tier;
  dpr: [number, number];
  shadows: boolean;
  shadowMap: number;
  reducedMotion: boolean;
  mobile: boolean;
}

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

/**
 * Adaptive quality tier from coarse device signals. Override with
 * ?quality=high|medium|low|none for testing.
 */
export function detectQuality(): Quality {
  const params = new URLSearchParams(location.search);
  const forced = params.get('quality') as Tier | null;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mobile = matchMedia('(pointer: coarse)').matches || innerWidth < 768;
  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
  const cores = navigator.hardwareConcurrency ?? 4;
  const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
  let tier: Tier = 'high';
  if (!hasWebGL()) tier = 'none';
  else if (mem <= 2 || cores <= 2 || saveData) tier = 'low';
  else if (mobile || mem <= 4 || cores <= 4) tier = 'medium';
  if (forced && ['high', 'medium', 'low', 'none'].includes(forced)) tier = forced;
  const q: Quality = {
    tier,
    dpr: tier === 'high' ? [1, 2] : tier === 'medium' ? [1, 1.5] : [1, 1],
    shadows: tier === 'high' || tier === 'medium',
    shadowMap: tier === 'high' ? 2048 : 1024,
    reducedMotion,
    mobile,
  };
  setTextureScale(tier === 'high' ? 1 : tier === 'medium' ? 0.75 : 0.5);
  return q;
}

let _q: Quality | null = null;
export function quality() {
  if (!_q) _q = detectQuality();
  return _q;
}
