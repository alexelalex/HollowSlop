// Small drawing vocabulary for the hand-authored animated cels and set dressing.
export const TAU = Math.PI * 2;
export const { sin, cos, PI } = Math;
export const line = '#080e22';
export function surface(w, h, scale = 1) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(w * scale);
  canvas.height = Math.ceil(h * scale);
  const c = canvas.getContext('2d');
  c.scale(scale, scale);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  return c;
}
export function shape(c, path, fill, stroke = null, weight = 1) {
  const p = typeof path === 'string' ? new Path2D(path) : path;
  if (fill) {
    c.fillStyle = fill;
    c.fill(p);
  }
  if (stroke) {
    c.lineWidth = weight;
    c.strokeStyle = stroke;
    c.stroke(p);
  }
}
export function oval(c, x, y, rx, ry, fill, stroke = null, weight = 1, rot = 0) {
  const p = new Path2D();
  p.ellipse(x, y, rx, ry, rot, 0, TAU);
  shape(c, p, fill, stroke, weight);
}
function stops(g, colours) {
  colours.forEach((v, i) => g.addColorStop(i / (colours.length - 1), v));
  return g;
}
export function grad(c, y1, y2, ...colours) {
  return stops(c.createLinearGradient(0, y1, 0, y2), colours);
}
export function glow(c, x, y, r, colour, alpha = 1) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, colour);
  g.addColorStop(0.27, colour + '8c');
  g.addColorStop(1, colour + '00');
  c.save();
  c.globalAlpha *= alpha;
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
  c.restore();
}
export function sparkle(c, x, y, r, colour) {
  c.save();
  c.translate(x, y);
  c.scale(r * 0.65, r);
  shape(c, 'M0 -1 Q.08 -.06 1 0 Q.08 .06 0 1 Q-.08 .06 -1 0 Q-.08 -.06 0 -1Z', colour);
  c.restore();
}
export function seeded(n) {
  return () => {
    n = (Math.imul(1664525, n) + 1013904223) >>> 0;
    return n / 4294967296;
  };
}
