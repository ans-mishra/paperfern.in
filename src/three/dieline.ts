import { canvasTexture, paintKraft, drawLogo, drawHandlingSymbols, type KraftTone } from './textures';
import { dielineShape, type BoxDims } from './geometry';
import { canvasFont } from '../lib/fonts';

export type DielineStage = 'blank' | 'scored' | 'printed';

/**
 * Texture for a flat box blank that matches `dielineShape` UVs (0..1 over its
 * bounding box). `scored` adds crease lines; `printed` adds flexo artwork.
 */
export function dielineTexture(d: BoxDims, stage: DielineStage, tone: KraftTone = 'natural', glue = 0.14) {
  const { total, height, xs, y0, fd } = dielineShape(d, glue);
  const PX = 1600;
  const W = PX, H = Math.round((PX * height) / total);
  const x0 = xs[0];
  const toX = (x: number) => ((x - x0) / total) * W;
  const toY = (y: number) => ((y0 + height - y) / height) * H;
  return canvasTexture(
    W,
    H,
    (ctx) => {
      paintKraft(ctx, W, H, tone, 41);
      if (stage === 'blank') return;
      // crease lines
      ctx.strokeStyle = '#5A3D22aa';
      ctx.lineWidth = 2.2;
      ctx.setLineDash([]);
      const yB = toY(y0 + fd), yT = toY(y0 + fd + d.h);
      ctx.beginPath();
      ctx.moveTo(toX(xs[0]), yB);
      ctx.lineTo(toX(xs[4]), yB);
      ctx.moveTo(toX(xs[0]), yT);
      ctx.lineTo(toX(xs[4]), yT);
      for (let i = 1; i <= 4; i++) {
        ctx.moveTo(toX(xs[i]), yB);
        ctx.lineTo(toX(xs[i]), yT);
      }
      ctx.stroke();
      // soft crease shadow
      ctx.strokeStyle = '#ffffff22';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(toX(xs[0]), yB + 3);
      ctx.lineTo(toX(xs[4]), yB + 3);
      ctx.stroke();
      if (stage !== 'printed') return;
      const ink = '#1B3A2B';
      const panelW = (i: number) => toX(xs[i + 1]) - toX(xs[i]);
      for (const i of [0, 2]) {
        const cx = toX(xs[i]);
        const scale = (panelW(i) / 520) * 1.0;
        drawLogo(ctx, cx + panelW(i) * 0.16, (yB + yT) / 2 - 10 * scale, scale, ink);
        ctx.fillStyle = ink;
        ctx.font = canvasFont.sans(500, Math.round(15 * scale));
        ctx.globalAlpha = 0.85;
        ctx.fillText('ENGINEERED TO PROTECT · CRAFTED FROM PAPER', cx + panelW(i) * 0.12, (yB + yT) / 2 + 44 * scale);
        ctx.globalAlpha = 1;
      }
      for (const i of [1, 3]) {
        const cx = toX(xs[i]);
        ctx.fillStyle = ink;
        ctx.strokeStyle = ink;
        const sc = panelW(i) / 520;
        drawHandlingSymbols(ctx, cx + panelW(i) * 0.15, yT + (yB - yT) * 0.32, sc * 1.1, 92);
        ctx.font = `500 ${Math.round(16 * sc)}px "IBM Plex Mono", monospace`;
        ['BOARD ......... [GRADE]', 'SIZE (L×W×H) .. [mm]'].forEach((l, k) =>
          ctx.fillText(l, cx + panelW(i) * 0.14, yT + (yB - yT) * 0.62 + k * 26 * sc),
        );
      }
    },
    `dieline-${d.l}-${d.w}-${d.h}-${stage}-${tone}`,
  );
}
