/**
 * Font sets. Choose with VITE_FONTS in .env (default: instrument):
 *   instrument : Instrument Serif (display) + Geist (text)   — current
 *   classic    : Fraunces (display) + Inter (text)           — previous set, set VITE_FONTS=classic to revert
 * Page CSS reads the same choice from <html data-fonts> (see FONT SETS in src/index.css).
 * IBM Plex Mono stays the label face in both sets.
 */
export type FontSet = 'instrument' | 'classic';

const SETS: Record<FontSet, { display: string; displayWeight: number; sans: string }> = {
  instrument: { display: '"Instrument Serif"', displayWeight: 400, sans: '"Geist Variable"' },
  classic: { display: '"Fraunces Variable"', displayWeight: 600, sans: '"Inter Variable"' },
};

export const FONT_SET: FontSet = document.documentElement.dataset.fonts === 'classic' ? 'classic' : 'instrument';
const F = SETS[FONT_SET];

/** CSS font shorthands for text drawn into canvas textures (3D box print, labels). */
export const canvasFont = {
  display: (px: number) => `${F.displayWeight} ${px}px ${F.display}, Georgia, serif`,
  sans: (weight: number, px: number) => `${weight} ${px}px ${F.sans}, system-ui, sans-serif`,
};

/**
 * Procedural 3D textures draw text with the web fonts, so canvases wait for
 * them (max 2.5s). Page HTML renders immediately and never waits.
 */
export const fontsReady: Promise<unknown> = Promise.race([
  Promise.all([
    document.fonts.load(canvasFont.display(44)),
    document.fonts.load(canvasFont.sans(500, 30)),
    document.fonts.load(canvasFont.sans(600, 34)),
    document.fonts.load('500 30px "IBM Plex Mono"'),
  ]),
  new Promise((r) => setTimeout(r, 2500)),
]);
