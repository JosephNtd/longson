
export const BAREFOOT_SOLE_D =
  'M 5.6 -8.6 ' +
  'C 3.0 -10.7, -2.7 -10.4, -6.4 -7.7 ' +
  'C -8.3 -5.7, -7.5 -0.4, -6.1 4.2 ' +
  'C -5.1 7.7, -4.7 11.1, -3.3 13.3 ' +
  'C -1.5 15.5, 2.3 15.5, 3.7 13.1 ' +
  'C 4.7 10.9, 3.5 7.3, 1.1 4.1 ' +
  'C -0.7 1.7, -0.5 -1.4, 2.5 -3.8 ' +
  'C 5.2 -5.9, 6.6 -7.1, 5.6 -8.6 Z';

export const BAREFOOT_PRESSURE_PADS = [
  { cx: -1.2, cy: -6.4, rx: 3.6, ry: 2.3, opacity: 0.26 },
  { cx: 0.2, cy: 11.4, rx: 2.4, ry: 2.6, opacity: 0.26 },
];

export const BAREFOOT_TOES = [
  { cx: 4.3, cy: -13.4, rx: 2.35, ry: 3.15, deg: -5 },
  { cx: 0.8, cy: -14.4, rx: 1.55, ry: 2.4, deg: 1 },
  { cx: -2.1, cy: -13.7, rx: 1.42, ry: 2.1, deg: 6 },
  { cx: -4.5, cy: -12.3, rx: 1.28, ry: 1.85, deg: 11 },
  { cx: -6.5, cy: -10.3, rx: 1.15, ry: 1.55, deg: 17 },
];

let cachedSolePath2D = null;

export function drawBarefootOnCanvas(ctx, { alpha, side, scale = 0.44, rgb = '104, 52, 34' }) {
  if (!cachedSolePath2D && typeof Path2D !== 'undefined') {
    cachedSolePath2D = new Path2D(BAREFOOT_SOLE_D);
  }

  ctx.rotate(Math.PI / 2 + side * 0.1);
  ctx.scale(-side * scale, scale);

  ctx.fillStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`;
  if (cachedSolePath2D) {
    ctx.fill(cachedSolePath2D);
  }

  for (let i = 0; i < BAREFOOT_PRESSURE_PADS.length; i++) {
    const p = BAREFOOT_PRESSURE_PADS[i];
    ctx.fillStyle = `rgba(${rgb}, ${(alpha * p.opacity).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(p.cx, p.cy, p.rx, p.ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`;
  for (let i = 0; i < BAREFOOT_TOES.length; i++) {
    const t = BAREFOOT_TOES[i];
    ctx.beginPath();
    ctx.ellipse(t.cx, t.cy, t.rx, t.ry, (t.deg * Math.PI) / 180, 0, Math.PI * 2);
    ctx.fill();
  }
}
